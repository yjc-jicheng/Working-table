'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const TYPES = {
  '.pdf': 'application/pdf', '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg'
};
const LIMIT = 50 * 1024 * 1024;
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;

function validFile(ext, data) {
  const prefix = data.subarray(0, 8).toString('hex');
  if (ext === '.pdf') return prefix.startsWith('255044462d');
  if (ext === '.ppt') return prefix === 'd0cf11e0a1b11ae1';
  if (ext === '.png') return prefix === '89504e470d0a1a0a';
  if (ext === '.jpg' || ext === '.jpeg') return prefix.startsWith('ffd8ff');
  if (ext === '.txt') return !data.includes(0);
  return prefix.startsWith('504b0304');
}

// Review applies to a specific revision of the complete submission, including its files.
module.exports = async function resources({
  db, user, req, res, method, parts, body, workspaceId, isPi, id, safeText,
  addAudit, persist, json, error, readBinaryBody, attachmentFilename,
  ATTACHMENT_DIR, sendAttachment, previewAttachment
}) {
  const fail = (status, message, code = 'invalid_resource') => error(res, status, message, code);
  const missing = () => fail(404, '资料不存在', 'not_found');
  const denied = () => fail(403, '没有操作权限', 'forbidden');
  const conflict = () => fail(409, '资料已变动，请刷新后重试', 'revision_conflict');
  const pi = isPi(user);
  const owner = item => item.created_by === user.id;
  const readable = item => item.workspace_id === workspaceId &&
    (owner(item) || item.status === 'published' || (pi && item.status !== 'draft'));
  const editable = item => item.kind === 'rules' ? pi : owner(item);
  const visibleFile = ({ storage_key, ...file }) => file;
  function visible(item) {
    const { favorites, history, attachments, ...fields } = item;
    return { ...fields, favorite: favorites.includes(user.id), can_edit: editable(item),
      can_delete: pi || owner(item), attachments: attachments.map(visibleFile),
      history_count: history.length };
  }
  function stateAfterEdit(kind) {
    return kind === 'knowledge' && !pi ? 'pending' : 'published';
  }
  function change(item, action, invalidate = false) {
    if (invalidate && item.status !== 'draft') {
      item.status = stateAfterEdit(item.kind);
      item.review_note = '';
    }
    item.updated_at = new Date().toISOString();
    item.revision += 1;
    if (item.kind === 'rules') {
      item.history.unshift({ action, date: item.updated_at, by: user.id, revision: item.revision,
        title: item.title, content: item.content, category: item.category,
        files: item.attachments.map(file => file.name) });
    }
    addAudit(user, action, 'resources', item.id, { kind: item.kind, revision: item.revision });
  }
  async function saved(item, status = 200) {
    await persist();
    return json(res, status, { item: visible(item) });
  }

  if (parts.length === 2 && method === 'GET') {
    return json(res, 200, { items: db.resources.filter(readable).map(visible) });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, '无效的请求');
  const row = db.resources.find(item => item.id === parts[2] && readable(item));
  if (parts.length > 2 && !row) return missing();
  const creating = parts.length === 2 && method === 'POST';
  if (creating || (parts.length === 3 && method === 'PATCH')) {
    if (!creating && !editable(row)) return denied();
    if (!creating && body.revision !== row.revision) return conflict();
    const kind = creating ? body.kind : row.kind;
    if (!['rules', 'knowledge', 'meeting'].includes(kind)) return fail(400, '请选择资料类型');
    if (kind === 'rules' && !pi) return denied();
    const fields = { title: 120, content: 20000, category: 40 };
    if (kind === 'meeting') Object.assign(fields, { date: 10, presenter: 64, topic: 120 });
    const values = {};
    for (const [key, limit] of Object.entries(fields)) {
      const raw = body[key] === undefined ? (row && row[key]) || '' : body[key];
      if (typeof raw !== 'string' || raw.length > limit) return fail(400, '资料格式不正确或字数超限');
      values[key] = safeText(raw, limit);
    }
    if (!values.title) return fail(400, '请填写标题');
    if (kind === 'meeting') {
      if (!isDate(values.date) || !values.presenter || !values.topic) return fail(400, '请填写有效日期、汇报人和课题');
    } else if (!values.content) return fail(400, '请填写正文');
    values.category = values.category || '未分类';
    const item = row || { id: id('resource'), workspace_id: workspaceId, kind, created_by: user.id,
      created_at: new Date().toISOString(), revision: 0, history: [], attachments: [], favorites: [],
      pinned: false, status: body.draft === true ? 'draft' : stateAfterEdit(kind) };
    Object.assign(item, values);
    change(item, creating ? 'create' : 'update', true);
    if (creating) db.resources.unshift(item);
    return saved(item, creating ? 201 : 200);
  }
  if (!row) return missing();
  if (parts.length === 3 && method === 'GET') return json(res, 200, { item: visible(row) });
  if (parts.length === 3 && method === 'DELETE') {
    if (!owner(row) && !pi) return denied();
    db.resources.splice(db.resources.indexOf(row), 1);
    addAudit(user, 'delete', 'resources', row.id, { kind: row.kind });
    await persist();
    await Promise.all(row.attachments.map(file => fs.unlink(path.join(ATTACHMENT_DIR, path.basename(file.storage_key))).catch(() => {})));
    return json(res, 200, { ok: true });
  }
  if (parts.length === 4 && method === 'GET' && parts[3] === 'history' && row.kind === 'rules') {
    return json(res, 200, { history: row.history });
  }
  if (parts.length === 4 && method === 'POST' && parts[3] !== 'attachments') {
    switch (parts[3]) {
      case 'favorite':
        if (typeof body.favorite !== 'boolean') return fail(400, '请选择收藏状态');
        row.favorites = row.favorites.filter(uid => uid !== user.id);
        if (body.favorite) row.favorites.push(user.id);
        break;
      case 'pin':
        if (!pi || row.kind !== 'rules' || row.status !== 'published') return denied();
        if (typeof body.pinned !== 'boolean') return fail(400, '请选择置顶状态');
        row.pinned = body.pinned;
        change(row, row.pinned ? 'pin' : 'unpin');
        break;
      case 'publish':
        if (!editable(row) || row.status !== 'draft') return denied();
        if (body.revision !== row.revision) return conflict();
        row.status = stateAfterEdit(row.kind);
        change(row, 'publish');
        break;
      case 'review':
        if (!pi || row.kind !== 'knowledge') return denied();
        if (row.status !== 'pending' || body.revision !== row.revision) return conflict();
        if (!['approve', 'return'].includes(body.decision)) return fail(400, '请选择审核结果');
        row.review_note = body.decision === 'return' ? safeText(body.note, 500) : '';
        row.status = body.decision === 'approve' ? 'published' : 'returned';
        change(row, body.decision);
        break;
      default: return missing();
    }
    return saved(row);
  }
  if (parts[3] !== 'attachments') return missing();
  if (parts.length === 4 && method === 'POST') {
    if (!editable(row)) return denied();
    const name = attachmentFilename(req);
    const ext = path.extname(name).toLowerCase();
    if (!Object.hasOwn(TYPES, ext)) return fail(400, '附件类型不支持');
    if (!/^application\/octet-stream(?:;|$)/i.test(req.headers['content-type'] || '')) return fail(400, '请上传文件');
    if (row.attachments.length >= 12) return fail(400, '一条资料最多保留 12 个附件');
    const revision = row.revision;
    const data = await readBinaryBody(req, LIMIT);
    if (!data.length || !validFile(ext, data)) return fail(400, '文件内容为空或格式不正确');
    const file = { id: id('att'), name, size: data.length, uploaded_by: user.id,
      storage_key: id('file') + ext, content_type: TYPES[ext], created_at: new Date().toISOString() };
    const destination = path.join(ATTACHMENT_DIR, file.storage_key);
    await fs.mkdir(ATTACHMENT_DIR, { recursive: true });
    await fs.writeFile(destination, data, { flag: 'wx', mode: 0o600 });
    if (!db.resources.includes(row) || row.revision !== revision) {
      await fs.unlink(destination).catch(() => {});
      return conflict();
    }
    row.attachments.push(file);
    change(row, 'upload', true);
    try {
      await persist();
    } catch (err) {
      row.attachments = row.attachments.filter(a => a !== file);
      await fs.unlink(destination).catch(() => {});
      throw err;
    }
    return json(res, 201, { attachment: visibleFile(file), item: visible(row) });
  }
  const file = row.attachments.find(a => a.id === parts[4]);
  if (!file) return missing();
  if (method === 'GET' && parts.length === 6 && parts[5] === 'preview') {
    if (!/\.(pdf|pptx?)$/i.test(file.name)) return fail(400, '请下载此附件后查看');
    return previewAttachment(req, res, row, file);
  }
  if (parts.length !== 5) return missing();
  if (method === 'GET') return sendAttachment(res, row, file);
  if (method === 'DELETE') {
    if (!editable(row)) return denied();
    row.attachments = row.attachments.filter(a => a !== file);
    change(row, 'remove_file', true);
    await persist();
    await fs.unlink(path.join(ATTACHMENT_DIR, path.basename(file.storage_key))).catch(() => {});
    return json(res, 200, { ok: true, item: visible(row) });
  }
  return missing();
};
