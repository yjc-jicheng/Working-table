/* Data/auth adapter.
 * file:// keeps the original demo mode; an HTTP(S) page uses the server API.
 */
window.LabStore = (function () {
  'use strict';
  const KEY = 'lab-workbench:v1';
  const ONLINE = window.location.protocol !== 'file:' && !/[?&]demo=1(?:&|$)/.test(window.location.search);
  const API_BASE = window.LabConfig && window.LabConfig.apiBase ? window.LabConfig.apiBase.replace(/\/$/, '') : '';
  const COLLECTIONS = ['members', 'projects', 'tasks', 'papers', 'events', 'analyses', 'experiments', 'logs', 'daily_logs', 'weekly_reports', 'reviews', 'protocols', 'nudges', 'wall_posts'];
  let state = null;
  let readyPromise = null;
  const errorListeners = [];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function emptyData() { return { members: [], projects: [], tasks: [], papers: [], events: [], analyses: [], experiments: [], logs: [], daily_logs: [], weekly_reports: [], reviews: [], protocols: [], protocol_catalog: [], protocol_access_requests: [], nudges: [], wall_posts: [] }; }
  /* 乐观写入失败时回滚本地状态，并通知界面给出提示。 */
  function onError(fn) { errorListeners.push(fn); }
  function reportError(err, context) {
    console.warn(err);
    errorListeners.forEach(function (fn) { try { fn(err, context || {}); } catch (_) { /* 监听器自身出错不影响数据层 */ } });
  }
  function newId(collection) { return collection.slice(0, 2) + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function freshDemo() {
    return {
      currentUserId: 'u2', authenticated: true, workspace: null, permissions: { isPI: false },
      aiMode: 'mock', aiConfig: { provider: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', chatPath: '/chat/completions', model: 'deepseek-chat', apiKey: '' },
      data: clone(window.LabSeed)
    };
  }
  function freshOnline() {
    return { currentUserId: null, currentUser: null, authenticated: false, workspace: null, permissions: { isPI: false }, aiMode: 'http', aiConfig: { provider: '国模', baseUrl: '', chatPath: '/chat/completions', model: '', apiKey: '', configured: false }, data: emptyData() };
  }
  function saveDemo() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* Private browsing can remain memory-only. */ }
  }
  function setData(data) {
    const source = data || {};
    state.data = Object.assign(emptyData(), source);
    // emptyData() 自带空的 daily_logs，必须看传入数据本身，否则只带 logs 的演示数据会被清空。
    if (!Array.isArray(source.daily_logs)) state.data.daily_logs = Array.isArray(source.logs) ? source.logs : [];
    state.data.logs = state.data.daily_logs;
    for (const c of COLLECTIONS) if (!Array.isArray(state.data[c])) state.data[c] = [];
    state.data.logs = state.data.daily_logs;
  }
  async function request(path, options) {
    const opts = Object.assign({ credentials: 'include', headers: {} }, options || {});
    if (opts.body && typeof opts.body !== 'string') {
      opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers);
      opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch(API_BASE + path, opts);
    const out = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      const err = new Error(out.message || ('请求失败（' + res.status + '）'));
      err.status = res.status; err.code = out.error;
      throw err;
    }
    return out;
  }
  async function loadOnline() {
    state = freshOnline();
    try {
      const me = await request('/api/auth/me');
      state.authenticated = true; state.currentUserId = me.user && me.user.id; state.workspace = me.workspace || null;
      state.currentUser = me.user || null;
      const boot = await request('/api/bootstrap');
      state.currentUserId = boot.currentUser && boot.currentUser.id;
      state.currentUser = boot.currentUser || state.currentUser;
      state.workspace = boot.workspace || state.workspace;
      state.permissions = boot.permissions || { isPI: false };
      state.aiConfig = Object.assign(state.aiConfig, boot.settings && boot.settings.ai || {});
      setData(boot.data);
    } catch (err) {
      state.authenticated = false; state.currentUserId = null; setData(emptyData());
      if (err.status && err.status !== 401) console.warn('工作台加载失败：', err.message);
    }
    return state;
  }
  function loadDemo() {
    let loaded = null;
    try { loaded = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { loaded = null; }
    state = loaded && loaded.data && Array.isArray(loaded.data.members) ? loaded : freshDemo();
    if (!state.aiConfig) state.aiConfig = freshDemo().aiConfig;
    setData(state.data);
    saveDemo();
    return Promise.resolve(state);
  }
  function init(force) {
    if (force) readyPromise = null;
    if (!readyPromise) readyPromise = ONLINE ? loadOnline() : loadDemo();
    return readyPromise;
  }
  function data() { return state.data; }
  function getState() { return state; }
  function adapter() { return ONLINE ? 'http' : 'demo'; }
  function isOnline() { return ONLINE; }
  function isAuthenticated() { return Boolean(state && state.authenticated); }
  function workspace() { return state && state.workspace; }
  function can(permission) {
    if (!ONLINE) return true;
    if (permission === 'manage') return Boolean(state.permissions && state.permissions.isPI);
    return isAuthenticated();
  }
  function members() { return state.data.members; }
  function currentUser() { return state.currentUser || state.data.members.find(m => m.id === state.currentUserId) || null; }
  function preferences() {
    const result = Object.assign({ skin: 'classic', pet: 'otter', petVisible: true, petWander: true, reducedMotion: false, petPosition: null }, currentUser() && currentUser().preferences || {});
    if (window.LabPet) result.petState = window.LabPet.advance(result.petState);
    return result;
  }
  function member(id) { return state.data.members.find(m => m.id === id) || null; }
  function switchUser(id) { if (!ONLINE) { state.currentUserId = id; saveDemo(); } }
  function collectionName(collection) { return collection === 'logs' ? 'daily_logs' : collection; }
  function list(collection) { return state.data[collection] || []; }
  function find(collection, id) { return (state.data[collection] || []).find(x => x.id === id) || null; }
  function create(collection, item) {
    const localCollection = collection === 'daily_logs' ? 'logs' : collection;
    const row = Object.assign({}, item, { id: item && item.id || newId(collection) });
    if (!ONLINE) { state.data[localCollection].unshift(row); saveDemo(); return row; }
    state.data[localCollection].unshift(row);
    request('/api/' + collectionName(collection), { method: 'POST', body: item }).then(function (out) {
      const remote = out.item;
      const index = state.data[localCollection].findIndex(x => x.id === row.id);
      if (index >= 0 && remote) state.data[localCollection][index] = remote;
    }).catch(function (err) {
      const index = state.data[localCollection].findIndex(x => x.id === row.id);
      if (index >= 0) state.data[localCollection].splice(index, 1);
      reportError(err, { op: 'create', collection: localCollection });
    });
    return row;
  }
  async function createAsync(collection, item) {
    const localCollection = collection === 'daily_logs' ? 'logs' : collection;
    if (!ONLINE) return create(collection, item);
    const out = await request('/api/' + collectionName(collection), { method: 'POST', body: item });
    if (out.item) state.data[localCollection].unshift(out.item);
    return out.item;
  }
  function update(collection, id, patch) {
    const localCollection = collection === 'daily_logs' ? 'logs' : collection;
    const row = find(localCollection, id);
    if (!row) return null;
    const previous = {};
    Object.keys(patch).forEach(function (key) { previous[key] = row[key]; });
    Object.assign(row, patch);
    if (!ONLINE) { saveDemo(); return row; }
    request('/api/' + collectionName(collection) + '/' + encodeURIComponent(id), { method: 'PATCH', body: patch }).then(function (out) { if (out.item) Object.assign(row, out.item); }).catch(function (err) {
      Object.keys(previous).forEach(function (key) { if (previous[key] === undefined) delete row[key]; else row[key] = previous[key]; });
      reportError(err, { op: 'update', collection: localCollection });
    });
    return row;
  }
  async function updateAsync(collection, id, patch) {
    const localCollection = collection === 'daily_logs' ? 'logs' : collection;
    const row = find(localCollection, id);
    if (!row) return null;
    if (!ONLINE) return update(collection, id, patch);
    const out = await request('/api/' + collectionName(collection) + '/' + encodeURIComponent(id), { method: 'PATCH', body: patch });
    if (out.item || out.member) Object.assign(row, out.item || out.member);
    return row;
  }
  function remove(collection, id) {
    const localCollection = collection === 'daily_logs' ? 'logs' : collection;
    const rows = state.data[localCollection];
    const index = rows.findIndex(x => x.id === id);
    if (index < 0) return false;
    const removed = rows.splice(index, 1)[0];
    if (!ONLINE) { saveDemo(); return true; }
    request('/api/' + collectionName(collection) + '/' + encodeURIComponent(id), { method: 'DELETE' }).catch(function (err) {
      rows.splice(Math.min(index, rows.length), 0, removed);
      reportError(err, { op: 'remove', collection: localCollection });
    });
    return true;
  }
  async function removeAsync(collection, id) {
    const localCollection = collection === 'daily_logs' ? 'logs' : collection;
    if (!ONLINE) return remove(collection, id);
    await request('/api/' + collectionName(collection) + '/' + encodeURIComponent(id), { method: 'DELETE' });
    const index = state.data[localCollection].findIndex(x => x.id === id);
    if (index >= 0) state.data[localCollection].splice(index, 1);
    return index >= 0;
  }
  function aiMode() { return state.aiMode; }
  function setAiMode(mode) { state.aiMode = ONLINE ? 'http' : mode; if (!ONLINE) saveDemo(); }
  function aiConfig() { return state.aiConfig; }
  function setAiConfig(patch) {
    const safe = Object.assign({}, patch); delete safe.apiKey;
    Object.assign(state.aiConfig, safe);
    if (!ONLINE) { saveDemo(); return Promise.resolve(state.aiConfig); }
    return request('/api/settings/ai', { method: 'PATCH', body: safe }).then(function (out) { if (out.ai) Object.assign(state.aiConfig, out.ai); return state.aiConfig; });
  }
  function save() { if (!ONLINE) saveDemo(); }
  async function setWorkspace(patch) {
    if (!ONLINE) { state.workspace = Object.assign({}, state.workspace, patch); saveDemo(); return state.workspace; }
    const out = await request('/api/workspace', { method: 'PATCH', body: patch });
    if (out.workspace) state.workspace = out.workspace;
    return state.workspace;
  }
  function setWorkspaceName(name) { return setWorkspace({ name: name }); }
  /* 备份：导出当前账号可见的全部业务数据；导入仅演示模式可用。 */
  function exportData() {
    const data = clone(state.data); delete data.logs;
    return { app: 'lab-workbench', version: 1, exported_at: new Date().toISOString(), workspace: state.workspace ? Object.assign({ name: state.workspace.name }, window.LabBranding.schoolFields(state.workspace)) : null, data: data };
  }
  function importData(payload) {
    if (ONLINE) throw new Error('联网工作台的数据由服务器管理，不支持在浏览器中导入');
    const data = payload && payload.data;
    if (!data || !Array.isArray(data.members) || !data.members.length) throw new Error('备份文件格式不正确');
    setData(clone(data));
    if (payload.workspace && payload.workspace.name) state.workspace = Object.assign({ name: String(payload.workspace.name) }, window.LabBranding.schoolFields(payload.workspace));
    if (!currentUser()) state.currentUserId = state.data.members[0].id;
    saveDemo();
    return state;
  }
  function reset() { if (!ONLINE) { state = freshDemo(); setData(state.data); saveDemo(); } }
  async function signIn(credentials) { if (!ONLINE) return state; await request('/api/auth/login', { method: 'POST', body: credentials }); return init(true); }
  async function register(credentials) { if (!ONLINE) return state; await request('/api/auth/register', { method: 'POST', body: credentials }); return init(true); }
  async function signOut() { if (ONLINE) await request('/api/auth/logout', { method: 'POST' }); state = freshOnline(); readyPromise = Promise.resolve(state); return state; }
  async function applyDailySummary(payload, result) {
    if (!ONLINE) return null;
    const out = await request('/api/ai/daily-summary/apply', { method: 'POST', body: { payload: payload, result: result, idempotencyKey: 'daily-' + payload.date + '-' + payload.member.id + '-' + String(payload.content).slice(0, 32) } });
    await loadOnline();
    return out;
  }
  async function weeklySummary(payload) { return request('/api/ai/weekly-summary', { method: 'POST', body: payload || {} }); }
  async function refresh() { if (ONLINE) await loadOnline(); return state; }
  async function uploadAttachment(experimentId, file) {
    if (!ONLINE) throw new Error('附件上传需要联网工作台');
    const res = await fetch(API_BASE + '/api/experiments/' + encodeURIComponent(experimentId) + '/attachments', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name) },
      body: file
    });
    const out = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(out.message || ('上传失败（' + res.status + '）'));
    return out.attachment;
  }
  async function downloadAttachment(experimentId, attachmentId) {
    const res = await fetch(API_BASE + '/api/experiments/' + encodeURIComponent(experimentId) + '/attachments/' + encodeURIComponent(attachmentId), { credentials: 'include' });
    if (!res.ok) {
      const out = await res.json().catch(function () { return {}; });
      throw new Error(out.message || ('下载失败（' + res.status + '）'));
    }
    return res.blob();
  }
  async function removeAttachment(experimentId, attachmentId) {
    return request('/api/experiments/' + encodeURIComponent(experimentId) + '/attachments/' + encodeURIComponent(attachmentId), { method: 'DELETE' });
  }
  async function saveNotificationSubscription(subscription) { return request('/api/notifications/subscriptions', { method: 'POST', body: { subscription: subscription } }); }
  async function notificationPreferences() { return request('/api/notifications/preferences'); }
  async function setNotificationPreferences(preferences) { return request('/api/notifications/preferences', { method: 'PATCH', body: preferences }); }
  async function setPreferences(patch) {
    if (!ONLINE) {
      const user = currentUser();
      if (user) user.preferences = Object.assign(preferences(), patch);
      saveDemo(); return preferences();
    }
    const out = await request('/api/me/preferences', { method: 'PATCH', body: patch });
    if (out.user) state.currentUser = out.user;
    else if (out.preferences && state.currentUser) state.currentUser.preferences = out.preferences;
    return preferences();
  }
  async function petAction(action, food) {
    if (!ONLINE) {
      const user = currentUser();
      if (!user) throw new Error('请先选择一个演示成员');
      const current = preferences();
      const next = window.LabPet.apply(current.petState, action, food);
      user.preferences = Object.assign({}, current, { petState: next });
      saveDemo();
      return { preferences: user.preferences, user: user };
    }
    const out = await request('/api/me/pet/action', { method: 'POST', body: { action: action, food: food || '' } });
    if (out.user) state.currentUser = out.user;
    else if (out.preferences && state.currentUser) state.currentUser.preferences = out.preferences;
    return out;
  }
  async function uploadLibraryAttachment(kind, recordId, file, attachmentKind) {
    if (!ONLINE) throw new Error('附件上传需要联网工作台');
    const res = await fetch(API_BASE + '/api/' + kind + '/' + encodeURIComponent(recordId) + '/attachments', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name), 'X-Attachment-Kind': attachmentKind || 'other' },
      body: file
    });
    const out = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(out.message || ('上传失败（' + res.status + '）'));
    return out.attachment;
  }
  async function downloadLibraryAttachment(kind, recordId, attachmentId) {
    if (!ONLINE) {
      const collection = kind === 'papers' ? 'papers' : 'protocols';
      const record = find(collection, recordId), attachment = record && (record.attachments || []).find(function (item) { return item.id === attachmentId; });
      if (!attachment) throw new Error('附件不存在');
      if (attachment.data) return new Blob([attachment.data], { type: attachment.content_type || 'application/octet-stream' });
      throw new Error('演示模式没有保存此附件的文件内容');
    }
    const res = await fetch(API_BASE + '/api/' + kind + '/' + encodeURIComponent(recordId) + '/attachments/' + encodeURIComponent(attachmentId), { credentials: 'include' });
    if (!res.ok) { const out = await res.json().catch(function () { return {}; }); throw new Error(out.message || ('下载失败（' + res.status + '）')); }
    return res.blob();
  }
  async function removeLibraryAttachment(kind, recordId, attachmentId) {
    if (!ONLINE) {
      const collection = kind === 'papers' ? 'papers' : 'protocols';
      const record = find(collection, recordId);
      if (!record) throw new Error('记录不存在');
      record.attachments = (record.attachments || []).filter(function (item) { return item.id !== attachmentId; });
      saveDemo(); return { ok: true };
    }
    return request('/api/' + kind + '/' + encodeURIComponent(recordId) + '/attachments/' + encodeURIComponent(attachmentId), { method: 'DELETE' });
  }
  async function sharePaper(paperId, recipientId) {
    if (!ONLINE) {
      const paper = find('papers', paperId), target = member(recipientId);
      if (!paper || !target) throw new Error('请选择有效成员');
      paper.shared_with = Array.from(new Set((paper.shared_with || []).concat(recipientId))); saveDemo(); return { ok: true };
    }
    const out = await request('/api/papers/' + encodeURIComponent(paperId) + '/shares', { method: 'POST', body: { recipient_id: recipientId } });
    await refresh(); return out;
  }
  async function requestProtocolAccess(protocolId) {
    if (!ONLINE) {
      const protocol = (state.data.protocol_catalog || []).find(function (item) { return item.id === protocolId; });
      if (!protocol) throw new Error('Protocol 不存在');
      const requestRow = { id: newId('request'), protocol_id: protocolId, owner_id: protocol.owner_id, requester_id: state.currentUserId, status: 'pending', created_at: new Date().toISOString() };
      state.data.protocol_access_requests.unshift(requestRow); saveDemo(); return { request: requestRow };
    }
    const out = await request('/api/protocols/' + encodeURIComponent(protocolId) + '/access-requests', { method: 'POST', body: {} });
    await refresh(); return out;
  }
  async function decideProtocolAccess(requestId, decision) {
    if (!ONLINE) {
      const row = (state.data.protocol_access_requests || []).find(function (item) { return item.id === requestId; });
      if (!row) throw new Error('申请不存在');
      if (decision === 'deny') row.status = 'denied';
      else if (state.permissions.isPI) row.pi_approved_at = new Date().toISOString();
      else row.owner_approved_at = new Date().toISOString();
      if (row.owner_approved_at && row.pi_approved_at) row.status = 'approved';
      saveDemo(); return { request: row };
    }
    const out = await request('/api/protocol-access-requests/' + encodeURIComponent(requestId), { method: 'PATCH', body: { decision: decision } });
    await refresh(); return out;
  }
  async function downloadProtocol(protocolId) {
    if (!ONLINE) {
      const row = find('protocols', protocolId);
      if (!row) throw new Error('当前演示数据中没有该 Protocol');
      return new Blob([row.content || ''], { type: 'text/plain;charset=utf-8' });
    }
    const res = await fetch(API_BASE + '/api/protocols/' + encodeURIComponent(protocolId) + '/download', { credentials: 'include' });
    if (!res.ok) { const out = await res.json().catch(function () { return {}; }); throw new Error(out.message || ('下载失败（' + res.status + '）')); }
    return res.blob();
  }
  async function reactWallPost(postId, emoji) {
    if (!ONLINE) {
      const post = find('wall_posts', postId);
      if (!post) throw new Error('纸条不存在');
      if (!Array.isArray(post.reactions)) {
        const legacy = post.reactions && typeof post.reactions === 'object' ? post.reactions : {};
        post.reactions = Object.keys(legacy).map(function (key) { return { emoji: key, count: Array.isArray(legacy[key]) ? legacy[key].length : Number(legacy[key] || 0), reacted: false }; });
      }
      const current = post.reactions.find(function (row) { return row.emoji === emoji; });
      if (current) { current.count = Number(current.count || 0) + (current.reacted ? -1 : 1); current.reacted = !current.reacted; }
      else post.reactions.push({ emoji: emoji, count: 1, reacted: true });
      saveDemo(); return { post: post };
    }
    const out = await request('/api/wall_posts/' + encodeURIComponent(postId) + '/reactions', { method: 'POST', body: { emoji: emoji } });
    const remote = out.post || out.item;
    if (remote) {
      const index = state.data.wall_posts.findIndex(function (post) { return post.id === postId; });
      if (index >= 0) state.data.wall_posts[index] = remote;
    }
    return out;
  }

  return {
    init, data, getState, adapter, isOnline, isAuthenticated, workspace, can, members, member, currentUser, preferences, setPreferences, petAction, switchUser,
    list, find, create, update, updateAsync, remove, removeAsync, aiMode, setAiMode, aiConfig, setAiConfig, reset, save,
    signIn, register, signOut, applyDailySummary, weeklySummary, createAsync, refresh, uploadAttachment, downloadAttachment, removeAttachment, saveNotificationSubscription, notificationPreferences, setNotificationPreferences,
    uploadPaperAttachment: function (id, file, kind) { return uploadLibraryAttachment('papers', id, file, kind); },
    downloadPaperAttachment: function (id, attachmentId) { return downloadLibraryAttachment('papers', id, attachmentId); },
    removePaperAttachment: function (id, attachmentId) { return removeLibraryAttachment('papers', id, attachmentId); },
    sharePaper, requestProtocolAccess, decideProtocolAccess, downloadProtocol,
    uploadProtocolAttachment: function (id, file, kind) { return uploadLibraryAttachment('protocols', id, file, kind); },
    downloadProtocolAttachment: function (id, attachmentId) { return downloadLibraryAttachment('protocols', id, attachmentId); },
    removeProtocolAttachment: function (id, attachmentId) { return removeLibraryAttachment('protocols', id, attachmentId); },
    reactWallPost,
    request, onError, setWorkspace, setWorkspaceName, exportData, importData
  };
})();
