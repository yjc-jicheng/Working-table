/* 课题组资料中心：三个分类共用一套收藏、检索和附件操作。 */
window.LabResources = (function () {
  'use strict';
  const api = '/api/resources';
  const tabs = {
    rules: { name: '规章制度', icon: 'shield', add: '发布制度', help: 'PI 发布和维护，成员可查阅、下载和收藏。' },
    knowledge: { name: '公共知识库', icon: 'book', add: '投稿', help: '分享学习资料、工具和方法。成员投稿由 PI 审核后全组可见。' },
    meeting: { name: '组会资料', icon: 'folder', add: '归档组会', help: '按日期、汇报人和课题整理组会记录，上传 PPT 或 PDF 供全组查阅。' }
  };
  const status = { pending: '待审核', returned: '退回修改', draft: '草稿', published: '已发布' };
  const blank = () => ({ q: '', category: '', scope: '', date: '', presenter: '', topic: '' });
  const fileTypes = '.pdf,.ppt,.pptx,.docx,.xlsx,.txt,.png,.jpg,.jpeg';
  const fileLimit = 50;
  const daily = value => new Date(value).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
  function create({ S, esc, toast, render, confirmDialog, showModal, closeModal, icon }) {
    let tab = 'rules', filters = blank(), data = [], account, loading = false, failure = '', generation = 0;
    const pi = () => S.isOnline() ? S.can('manage') : /^PI\b/i.test(S.currentUser().role);
    const by = id => esc((S.member(id) || {}).name || '课题组成员');
    const active = () => document.getElementById('res-hub');
    const link = (row, file) => api + '/' + encodeURIComponent(row.id) + '/attachments/' + encodeURIComponent(file.id);
    const button = (action, label, id = '', cls = '', attrs = '') =>
      `<button type="button" class="btn btn-sm ${cls}" data-action="res-${action}" data-id="${esc(id)}" ${attrs}>${label}</button>`;
    const modalHead = title => `<div class="modal-head"><h3>${esc(title)}</h3><button type="button" class="icon-btn sm" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button></div>`;

    // The demo stores text only, together with the rest of the local demo data.
    function demoRows() {
      const rows = S.data().resources || (S.data().resources = []);
      const uid = S.currentUser().id;
      return rows.filter(r => r.status === 'published' || pi() || r.created_by === uid).map(r => ({
        ...r, favorite: r.favorites.includes(uid), history_count: r.history.length,
        can_edit: r.kind === 'rules' ? pi() : r.created_by === uid, can_delete: pi() || r.created_by === uid
      }));
    }
    function demoSave(path, method, body) {
      const rows = S.data().resources;
      const [, record, action] = path.split('/');
      const uid = S.currentUser().id;
      let row = rows.find(r => r.id === record);
      if (method === 'DELETE') rows.splice(rows.indexOf(row), 1);
      else if (action === 'favorite') {
        row.favorites = row.favorites.filter(user => user !== uid);
        if (body.favorite) row.favorites.push(uid);
      } else {
        if (!row) {
          row = { id: 'demo-' + Date.now(), created_by: uid, kind: tab, history: [], favorites: [], attachments: [], revision: 0 };
          rows.unshift(row);
        }
        if (action === 'review') {
          row.status = body.decision === 'approve' ? 'published' : 'returned';
          row.review_note = body.note;
        } else if (action === 'pin') row.pinned = body.pinned;
        else {
          Object.assign(row, body);
          row.status = row.kind === 'knowledge' && !pi() ? 'pending' : 'published';
          row.review_note = '';
        }
        row.updated_at = new Date().toISOString();
        row.revision++;
        if (row.kind === 'rules') row.history.unshift({ by: uid, title: row.title, content: row.content, date: row.updated_at, revision: row.revision, files: [], action });
      }
      S.save();
      return { item: row };
    }
    function save(path, method, body = {}) {
      return S.isOnline() ? S.request(api + path, { method, body }) : demoSave(path, method, body);
    }
    async function load() {
      const token = ++generation;
      loading = true;
      failure = '';
      try {
        const items = (await S.request(api)).items;
        if (token === generation) data = items;
      } catch (err) {
        if (token === generation) failure = err.message;
      } finally {
        if (token === generation) {
          loading = false;
          if (active()) render();
        }
      }
    }
    function refresh() {
      if (S.isOnline()) return load();
      if (active()) render();
    }
    function select(key, label, values) {
      return `<select aria-label="${label}" id="res-${key}" data-action="res-filter" name="${key}"><option value="">${label}</option>${values.map(([value, name]) =>
        `<option value="${esc(value)}" ${filters[key] === value ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select>`;
    }
    function fileLink(row, file) {
      const tag = `data-file="${esc(file.id)}"`;
      return `<div class="res-file">${icon('file', 16)}<a download href="${link(row, file)}" title="下载 ${esc(file.name)}">${esc(file.name)}</a>
        <small>${file.size >= 1048576 ? (file.size / 1048576).toFixed(1) + ' MB' : Math.ceil(file.size / 1024) + ' KB'}</small>
        ${/\.(pdf|pptx?)$/i.test(file.name) ? button('preview', '预览', row.id, '', tag) : ''}
        ${row.can_edit ? button('remove-file', '移除', row.id, 'btn-ghost btn-danger', tag) : ''}</div>`;
    }
    function card(row) {
      const { id, kind, pinned, favorite, review_note } = row;
      const meta = kind === 'meeting' ? `${esc(row.date)} · ${esc(row.presenter)} · ${esc(row.topic)}` : `${by(row.created_by)} · ${daily(row.updated_at)}`;
      const badges = (pinned ? '<span class="badge b-green">置顶</span>' : '') +
        (row.status !== 'published' ? `<span class="badge b-amber">${status[row.status]}</span>` : '') +
        (kind !== 'meeting' ? `<span class="badge b-gray">${esc(row.category)}</span>` : '');
      const review = row.status === 'pending' && pi();
      const actions = [
        review ? button('approve', '通过并发布', id, 'btn-primary') + button('return', '退回修改', id) : '',
        kind === 'rules' && pi() ? button('pin', pinned ? '取消置顶' : '置顶', id) : '',
        kind === 'rules' ? button('history', '更新记录 · ' + row.history_count, id, 'btn-ghost') : '',
        row.can_edit ? button('edit', row.status === 'draft' ? '继续发布' : '编辑', id) : '',
        row.can_edit && S.isOnline() ? button('attach', icon('upload', 14) + '补充附件', id) : '',
        row.can_delete ? button('delete', '删除', id, 'btn-ghost btn-danger') : ''
      ].join('');
      const content = `<div class="res-text">${esc(row.content)}</div>`;
      return `<article class="card res-card" data-row-id="${esc(id)}">
        <div class="res-bar"><div class="badge-row">${badges}</div>${button('favorite', favorite ? '★ 已收藏' : '☆ 收藏', id, 'btn-ghost res-star', 'aria-pressed="' + favorite + '"')}</div>
        <h3>${esc(row.title)}</h3><div class="res-meta">${meta}</div>
        ${review_note ? `<p class="res-note">修改意见：${esc(review_note)}</p>` : ''}
        ${row.content.length > 420 || row.content.split('\n').length > 6 ? `<details><summary>展开正文</summary>${content}</details>` : content}
        ${row.attachments.map(file => fileLink(row, file)).join('')}
        ${actions ? `<div class="res-actions">${actions}</div>` : ''}</article>`;
    }
    function view() {
      const identity = S.currentUser().id;
      if (account !== identity) {
        account = identity; filters = blank(); data = []; loading = false; generation++;
      }
      if (!S.isOnline()) data = demoRows();
      else if (!active() && !loading) load();
      const list = data.filter(r => r.kind === tab);
      const meeting = tab === 'meeting';
      const options = key => [...new Set(list.map(r => r[key]).filter(Boolean))].sort().map(value => [value, value]);
      const scopes = [['mine', '我发布的'], ['favorite', '我的收藏']];
      if (tab === 'knowledge') scopes.push(['pending', '待审核'], ['returned', '退回修改']);
      const matching = list.filter(row => {
        if (filters.scope === 'favorite' && !row.favorite) return false;
        if (filters.scope === 'mine' && row.created_by !== identity) return false;
        if (['pending', 'returned'].includes(filters.scope) && filters.scope !== row.status) return false;
        if (['category', 'presenter', 'date', 'topic'].some(key => filters[key] && filters[key] !== row[key])) return false;
        const text = [row.title, row.category, row.content, row.presenter, row.topic, row.date, ...row.attachments.map(f => f.name)];
        return text.join(' ').toLowerCase().includes(filters.q.toLowerCase());
      }).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || (b.date || b.updated_at).localeCompare(a.date || a.updated_at));
      const pending = data.filter(r => r.status === 'pending').length;
      const empty = loading ? '正在加载资料…' : failure ? esc(failure) : list.length ? '没有匹配的资料' : '暂无' + tabs[tab].name;
      return `<section id="res-hub">
        <div class="res-bar"><nav class="res-tabs" aria-label="资料分类">${Object.keys(tabs).map(key =>
          button('tab', icon(tabs[key].icon, 16) + tabs[key].name + (key === 'knowledge' && pending ? `<b>${pending}</b>` : ''), key, 'btn-ghost', 'aria-pressed="' + (tab === key) + '"')).join('')}</nav>
        ${tab !== 'rules' || pi() ? button('new', icon('plus', 16) + tabs[tab].add, '', 'btn-primary') : ''}</div>
        <p class="res-help">${tabs[tab].help}${S.isOnline() ? '' : ' 演示模式只保存文字，附件需登录后上传。'}</p>
        <form id="res-search" class="res-filter">
          <input aria-label="搜索资料" name="q" type="search" value="${esc(filters.q)}" placeholder="搜索标题、正文、附件">
          ${meeting ? `<input id="res-date" type="date" aria-label="组会日期" name="date" value="${esc(filters.date)}">` +
            select('presenter', '全部汇报人', options('presenter')) + select('topic', '全部课题', options('topic')) : select('category', '全部分类', options('category'))}
          ${select('scope', '全部资料', scopes)}<button class="btn btn-sm" type="submit">搜索</button>
          ${button('refresh', '重置并刷新', '', 'btn-ghost')}</form>
        ${failure || !matching.length ? `<div class="card res-empty" role="status">${icon(tabs[tab].icon, 30)}${empty}</div>` :
          `<div class="res-list">${matching.map(card).join('')}</div>`}
        </section>`;
    }

    function formDialog(action, title, body, submitLabel, row = {}) {
      showModal(`<form id="res-${action}" class="modal-form" data-id="${esc(row.id)}" data-revision="${esc(row.revision)}" data-kind="${tab}">
        ${modalHead(title)}<div class="modal-body"><div class="form-grid">${body}</div></div>
        <div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button>
        <button type="submit" class="btn btn-primary">${submitLabel}</button></div></form>`);
    }
    function fileField() {
      return `<label class="field full"><span>附件</span><input type="file" name="attachments" multiple accept="${fileTypes}">
        <small class="field-hint">支持 PPT、PPTX、PDF、DOCX、XLSX、图片和 TXT，最多 12 份，每份不超过 ${fileLimit} MB。</small></label>`;
    }
    function editor(row) {
      const field = (name, label, length, fallback = '', type = 'text') => `<label class="field ${name === 'title' || name === 'topic' ? 'full' : ''}">
        <span>${label}</span><input type="${type}" name="${name}" maxlength="${length}" value="${esc(row ? row[name] : fallback)}" ${name !== 'category' ? 'required' : ''}></label>`;
      const meeting = tab === 'meeting';
      const review = tab === 'knowledge' && !pi();
      formDialog('edit', row ? '编辑' + tabs[tab].name : tabs[tab].add,
        field('title', '标题', 120) +
        (meeting ? field('date', '组会日期', 10, daily(Date.now()), 'date') + field('presenter', '汇报人', 64, S.currentUser().name) +
          field('topic', '公开课题名称', 120) : field('category', '分类', 40)) +
        `<label class="field full"><span>${meeting ? '汇报摘要（选填）' : '正文'}</span><textarea name="content" rows="7" maxlength="20000" ${meeting ? '' : 'required'}>${esc(row && row.content)}</textarea></label>` +
        (!row && S.isOnline() ? fileField() : '') +
        `<p class="field-hint full">${review ? '提交后仅你和 PI 可见，通过审核后全组可见；修改后需重新审核。' :
          '发布后本课题组所有成员可查看正文及附件。'}</p>`, review ? '提交审核' : '发布', row);
    }
    async function upload(row, file) {
      const response = await fetch(api + '/' + row.id + '/attachments', { method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name) }, body: file });
      const out = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(file.name + '：' + (out.message || '上传失败'));
      return out.item;
    }
    async function click(el) {
      const { action, id } = el.dataset;
      const row = data.find(item => item.id === id);
      const file = row && row.attachments.find(item => item.id === el.dataset.file);
      const path = '/' + id;
      if (action === 'res-tab') { tab = id; filters = blank(); render(); return; }
      if (action === 'res-new') return editor();
      if (action === 'res-refresh') { filters = blank(); return refresh(); }
      if (!row) return;
      if (action === 'res-edit') return editor(row);
      if (action === 'res-return') return formDialog('return', '退回修改', '<label class="field full"><span>修改意见</span><textarea name="note" rows="4" maxlength="500" required></textarea></label>', '退回修改', row);
      if (action === 'res-attach') return formDialog('attach', '补充附件', fileField() +
        (tab === 'knowledge' && !pi() ? '<p class="field-hint full">上传后将由 PI 重新审核。</p>' : ''), '上传', row);
      if (action === 'res-preview' && file) {
        const src = link(row, file);
        return showModal(`${modalHead(file.name)}<iframe class="res-preview" title="${esc(file.name)}" src="${src}/preview"></iframe>
          <div class="modal-foot"><a class="btn" href="${src}/preview" target="_blank" rel="noopener">在新页打开</a>
          <a class="btn btn-primary" href="${src}" download>下载原文件</a></div>`, { cls: 'res-preview-dialog' });
      }
      el.disabled = true;
      try {
        if (action === 'res-history') {
          const { history } = S.isOnline() ? await S.request(api + path + '/history') : row;
          const labels = { create: '新建', update: '修订', upload: '新增附件', remove_file: '移除附件', pin: '置顶', unpin: '取消置顶', publish: '发布' };
          showModal(modalHead('更新记录') + '<div class="modal-body">' + history.map((h, i) =>
            `<details class="res-revision" ${i ? '' : 'open'}><summary>第 ${h.revision} 版 · ${labels[h.action] || '更新'} · ${by(h.by)} · ${daily(h.date)}</summary>
              <strong>${esc(h.title)}</strong><div class="res-text">${esc(h.content)}</div><small>${esc(h.files.join('、'))}</small></details>`).join('') + '</div>');
          return;
        }
        if (action === 'res-favorite') await save(path + '/favorite', 'POST', { favorite: !row.favorite });
        else if (action === 'res-pin') await save(path + '/pin', 'POST', { pinned: !row.pinned });
        else if (action === 'res-approve') {
          if (!await confirmDialog({ title: '通过审核并向全组发布？', body: row.title, okText: '通过并发布' })) return;
          await save(path + '/review', 'POST', { decision: 'approve', revision: row.revision });
          toast('已发布到公共知识库', 'success');
        } else if (action === 'res-delete' || (action === 'res-remove-file' && file)) {
          const remove = action === 'res-remove-file';
          const recheck = remove && tab === 'knowledge' && !pi();
          if (!await confirmDialog({ title: remove ? '移除此附件？' : '删除资料及全部附件？',
            body: (remove ? file.name : row.title) + (recheck ? ' · 移除后需要重新审核。' : ''), okText: '删除', danger: true })) return;
          await save(path + (remove ? '/attachments/' + file.id : ''), 'DELETE');
          toast(recheck ? '已移除附件，待 PI 审核' : '已删除', 'success');
        }
        await refresh();
      } catch (err) {
        toast(err.message, 'error');
        if (err.status === 409 || err.status === 404) await refresh();
      } finally { el.disabled = false; }
    }
    function filter(form) {
      for (const [name, value] of new FormData(form)) filters[name] = value.trim();
      render();
    }
    async function submit(form, e) {
      e.preventDefault();
      if (form.id === 'res-search') return filter(form);
      const btn = form.querySelector('button[type="submit"]');
      if (btn.disabled) return;
      const { id, revision, kind } = form.dataset;
      const files = Array.from(form.elements.attachments ? form.elements.attachments.files : []);
      const fields = new FormData(form);
      fields.delete('attachments');
      const values = Object.fromEntries(fields);
      const label = btn.textContent;
      btn.disabled = true;
      let item;
      try {
        if (form.id === 'res-return') {
          await save('/' + id + '/review', 'POST', { decision: 'return', note: values.note, revision: Number(revision) });
        } else {
          if (form.id === 'res-attach' && !files.length) throw new Error('请先选择附件');
          if (files.length > 12) throw new Error('每条资料最多上传 12 个附件');
          if (files.some(file => !file.size || file.size > fileLimit * 1048576)) throw new Error('附件不能为空或超过 ' + fileLimit + ' MB');
          if (files.some(file => !fileTypes.split(',').includes(file.name.slice(file.name.lastIndexOf('.')).toLowerCase()))) throw new Error('附件格式不支持');
          if (form.id === 'res-edit') {
            const saved = id ? await save('/' + id, 'PATCH', { ...values, revision: Number(revision) }) :
              await save('', 'POST', { ...values, kind, draft: Boolean(files.length) });
            item = saved.item;
          } else item = data.find(r => r.id === id);
          for (const [index, file] of files.entries()) {
            btn.textContent = `上传中 ${index + 1}/${files.length}`;
            item = await upload(item, file);
          }
          if (item.status === 'draft' && form.id === 'res-edit') {
            item = (await save('/' + item.id + '/publish', 'POST', { revision: item.revision })).item;
          }
        }
        if (form.isConnected) closeModal();
        filters = blank();
        await refresh();
        toast(!item ? '已退回修改' : item.status === 'pending' ? '已提交 PI 审核' : '资料已保存', 'success');
      } catch (err) {
        if (item) {
          if (form.isConnected) closeModal();
          filters = blank();
          toast(err.message + (item.status === 'draft' ? '。已保留草稿，可补充附件后继续发布。' : '。请检查附件列表。'), 'error');
          await refresh();
        } else {
          toast(err.message, 'error');
          if (err.status === 409) await refresh();
        }
      } finally { btn.disabled = false; btn.textContent = label; }
    }
    function change(target) {
      if (target.form && target.form.id === 'res-search' && target.name !== 'q') filter(target.form);
    }
    return { view, click, submit, change };
  }
  return { create };
})();
