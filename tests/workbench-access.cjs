'use strict';

// Isolated HTTP checks for project ACLs, library sharing, protocols, the wall, and preferences.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const net = require('node:net');
const { spawn } = require('node:child_process');
const LabPet = require('../js/pet.js');

const sourceRoot = path.resolve(__dirname, '..');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
let tempRoot, appRoot, child, baseUrl, output = '', checks = 0;

async function check(name, fn) { await fn(); checks++; console.log('ok ' + checks + ' - ' + name); }
async function availablePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
  return port;
}
async function request(route, options = {}) {
  const headers = Object.assign({}, options.headers || {});
  if (options.cookie) headers.Cookie = options.cookie;
  let body = options.body;
  if (body !== undefined && !Buffer.isBuffer(body) && typeof body !== 'string') {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
    body = JSON.stringify(body);
  }
  const response = await fetch(baseUrl + route, { method: options.method || 'GET', headers, body, redirect: 'manual', signal: AbortSignal.timeout(5000) });
  const bytes = Buffer.from(await response.arrayBuffer());
  const contentType = response.headers.get('content-type') || '';
  return { status: response.status, headers: response.headers, bytes, data: contentType.includes('application/json') && bytes.length ? JSON.parse(bytes.toString('utf8')) : null, cookie: (response.headers.get('set-cookie') || '').split(';')[0] };
}
function status(response, expected) { assert.equal(response.status, expected, response.data && response.data.message); return response; }
async function start() {
  const port = await availablePort(); baseUrl = 'http://127.0.0.1:' + port; output = '';
  child = spawn(process.execPath, ['server/server.js'], { cwd: appRoot, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', COOKIE_SECURE: 'false', AI_API_KEY: '', AI_BASE_URL: '', AI_MODEL: '' } });
  const collect = data => { output = (output + data).slice(-4000); };
  child.stdout.on('data', collect); child.stderr.on('data', collect);
  for (let i = 0; i < 80; i++) { if (child.exitCode !== null) throw new Error('server exited: ' + output); try { if ((await request('/api/health')).status === 200) return; } catch (_) {} await delay(100); }
  throw new Error('server failed to start: ' + output);
}
async function stop() {
  if (!child || !child.pid || child.exitCode !== null) { child = null; return; }
  const running = child, exited = new Promise(resolve => running.once('exit', resolve));
  running.kill('SIGTERM'); await Promise.race([exited, delay(3000)]);
  if (running.exitCode === null) { running.kill('SIGKILL'); await exited; }
  child = null;
}
async function register(name, phone, mode, extra = {}) {
  return request('/api/auth/register', { method: 'POST', body: { name, phone, password: 'Isolated-test-password-123', workspace_mode: mode, ...extra } });
}
async function main() {
  tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lab-workbench-access-'));
  appRoot = path.join(tempRoot, 'app');
  await fs.cp(sourceRoot, appRoot, { recursive: true, filter: file => {
    const relative = path.relative(sourceRoot, file).split(path.sep).join('/');
    return relative !== '.env' && !relative.split('/').includes('.git') && relative !== 'server/data' && !relative.startsWith('server/data/');
  } });
  await start();

  const pi = status(await register('测试 PI', '13800000001', 'create', { workspace_name: 'ACL 回归课题组' }), 201);
  const piCookie = pi.cookie;
  const workspace = pi.data.workspace;
  const memberOne = status(await register('成员甲', '13800000002', 'join', { join_code: workspace.join_code }), 201);
  const memberTwo = status(await register('成员乙', '13800000003', 'join', { join_code: workspace.join_code }), 201);
  const memberThree = status(await register('成员丙', '13800000004', 'join', { join_code: workspace.join_code }), 201);
  const m1 = memberOne.cookie, m2 = memberTwo.cookie, m3 = memberThree.cookie;
  const user1 = memberOne.data.user, user2 = memberTwo.data.user;
  let projectOne, projectTwo, taskTwo, eventTwo, analysisTwo, experimentTwo, paper, paperPdf, protocol, protocolPdf, wallPost;

  await check('students only receive their own project and related task rows; PI sees both', async () => {
    projectOne = status(await request('/api/projects', { method: 'POST', cookie: m1, body: { title: '成员甲课题', lead_id: user1.id } }), 201).data.item;
    projectTwo = status(await request('/api/projects', { method: 'POST', cookie: m2, body: { title: '成员乙课题', lead_id: user2.id } }), 201).data.item;
    taskTwo = status(await request('/api/tasks', { method: 'POST', cookie: m2, body: { title: '成员乙任务', project_id: projectTwo.id } }), 201).data.item;
    eventTwo = status(await request('/api/events', { method: 'POST', cookie: m2, body: { title: '成员乙日程', date: '2026-12-20', project_id: projectTwo.id } }), 201).data.item;
    analysisTwo = status(await request('/api/analyses', { method: 'POST', cookie: m2, body: { title: '成员乙分析', project_id: projectTwo.id } }), 201).data.item;
    experimentTwo = status(await request('/api/experiments', { method: 'POST', cookie: m2, body: { title: '成员乙实验', project_id: projectTwo.id } }), 201).data.item;
    status(await request('/api/daily_logs', { method: 'POST', cookie: m2, body: { date: '2026-12-18', project_id: projectTwo.id, content: '成员乙日报' } }), 201);
    const oneBoot = status(await request('/api/bootstrap', { cookie: m1 }), 200).data;
    const piBoot = status(await request('/api/bootstrap', { cookie: piCookie }), 200).data;
    assert.deepEqual(oneBoot.data.projects.map(row => row.id), [projectOne.id]);
    assert.equal(oneBoot.data.tasks.some(row => row.id === taskTwo.id), false);
    assert.equal(oneBoot.data.events.some(row => row.id === eventTwo.id), false);
    assert.equal(oneBoot.data.analyses.some(row => row.id === analysisTwo.id), false);
    assert.equal(oneBoot.data.experiments.some(row => row.id === experimentTwo.id), false);
    assert.equal(oneBoot.data.daily_logs.some(row => row.project_id === projectTwo.id), false);
    assert.equal(piBoot.data.projects.some(row => row.id === projectOne.id), true);
    assert.equal(piBoot.data.projects.some(row => row.id === projectTwo.id), true);
    assert.equal(piBoot.data.experiments.some(row => row.id === experimentTwo.id), true);
    assert.equal(status(await request('/api/projects?lead_id=' + encodeURIComponent(user2.id), { cookie: m1 }), 200).data.items.length, 0);
    assert.equal(status(await request('/api/tasks?project_id=' + encodeURIComponent(projectTwo.id), { cookie: m1 }), 200).data.items.length, 0);
  });

  await check('members cannot claim another owner or attach records to another student project', async () => {
    status(await request('/api/projects', { method: 'POST', cookie: m1, body: { title: '抢占课题', lead_id: user2.id } }), 403);
    status(await request('/api/projects/' + projectOne.id, { method: 'PATCH', cookie: m1, body: { lead_id: user2.id } }), 403);
    status(await request('/api/tasks', { method: 'POST', cookie: m1, body: { title: '跨课题任务', project_id: projectTwo.id } }), 400);
    status(await request('/api/papers', { method: 'POST', cookie: m1, body: { title: '跨课题论文', project_id: projectTwo.id } }), 400);
    status(await request('/api/events', { method: 'POST', cookie: m1, body: { title: '跨课题日程', project_id: projectTwo.id } }), 400);
    status(await request('/api/analyses', { method: 'POST', cookie: m1, body: { title: '跨课题分析', project_id: projectTwo.id } }), 400);
    status(await request('/api/experiments', { method: 'POST', cookie: m1, body: { title: '跨课题实验', project_id: projectTwo.id } }), 400);
    status(await request('/api/daily_logs', { method: 'POST', cookie: m1, body: { date: '2026-12-18', content: '测试越权引用', project_id: projectTwo.id } }), 400);
    status(await request('/api/projects/' + projectTwo.id, { method: 'PATCH', cookie: m1, body: { title: '越权修改' } }), 403);
  });

  await check('PI can reassign project ownership and the new owner controls visibility', async () => {
    status(await request('/api/projects/' + projectOne.id, { method: 'PATCH', cookie: piCookie, body: { lead_id: user2.id } }), 200);
    assert.equal(status(await request('/api/projects', { cookie: m1 }), 200).data.items.some(row => row.id === projectOne.id), false);
    assert.equal(status(await request('/api/projects', { cookie: m2 }), 200).data.items.some(row => row.id === projectOne.id), true);
    status(await request('/api/projects/' + projectOne.id, { method: 'PATCH', cookie: piCookie, body: { lead_id: user1.id } }), 200);
  });

  await check('daily AI endpoints cannot reveal or update another member project', async () => {
    const summary = status(await request('/api/ai/daily-summary', { method: 'POST', cookie: m1, body: { date: '2026-12-18', projectId: projectTwo.id, content: '跨项目提示词' } }), 200).data;
    assert(!JSON.stringify(summary).includes(projectTwo.title));
    const applied = status(await request('/api/ai/daily-summary/apply', { method: 'POST', cookie: m1, body: { payload: { date: '2026-12-18', content: '不应修改他人项目', projectId: projectTwo.id }, result: { progress: [{ projectId: projectTwo.id, delta: 90 }], taskUpdates: [{ taskId: taskTwo.id, to: 'done' }] } } }), 201).data;
    assert.equal(applied.log.project_id, '');
    assert.equal(status(await request('/api/projects', { cookie: piCookie }), 200).data.items.find(row => row.id === projectTwo.id).progress || 0, 0);
    assert.equal(status(await request('/api/tasks', { cookie: piCookie }), 200).data.items.find(row => row.id === taskTwo.id).status, 'todo');
  });

  await check('paper attachments stay private until a member explicitly shares the full paper', async () => {
    paper = status(await request('/api/papers', { method: 'POST', cookie: m1, body: { title: '共享测试文献', authors: '甲等', category: '方法学', note: '详细阅读笔记', tags: ['方法'] } }), 201).data.item;
    const pdf = Buffer.from('%PDF-1.4\nprivate paper pdf\n%%EOF\n');
    const upload = status(await request('/api/papers/' + paper.id + '/attachments', { method: 'POST', cookie: m1, headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent('paper.pdf'), 'X-Attachment-Kind': 'pdf' }, body: pdf }), 201);
    paperPdf = upload.data.attachment.id;
    const privateList = status(await request('/api/papers', { cookie: m2 }), 200).data.items;
    assert.equal(privateList.some(row => row.id === paper.id), false);
    status(await request('/api/papers/' + paper.id + '/attachments/' + paperPdf, { cookie: m2 }), 403);
    const report = Buffer.from('Reading report\n', 'utf8');
    status(await request('/api/papers/' + paper.id + '/attachments', { method: 'POST', cookie: m1, headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent('report.txt'), 'X-Attachment-Kind': 'report' }, body: report }), 201);
    status(await request('/api/papers/' + paper.id + '/shares', { method: 'POST', cookie: m1, body: { recipient_id: user2.id } }), 201);
    const received = status(await request('/api/papers', { cookie: m2 }), 200).data.items.find(row => row.id === paper.id);
    assert.equal(received.note, '详细阅读笔记');
    assert.equal(received.category, '方法学');
    assert.equal(received.shared_by, '成员甲');
    assert.equal(received.attachments.length, 2);
    assert(received.attachments.every(row => !Object.hasOwn(row, 'storage_key')));
    status(await request('/api/papers/' + paper.id, { cookie: m2 }), 200);
    const downloaded = status(await request('/api/papers/' + paper.id + '/attachments/' + paperPdf, { cookie: m2 }), 200);
    assert.deepEqual(downloaded.bytes, pdf);
    status(await request('/api/papers/' + paper.id, { method: 'PATCH', cookie: m2, body: { note: '覆盖作者笔记' } }), 403);
    status(await request('/api/papers/' + paper.id + '/shares', { method: 'POST', cookie: m1, body: { recipient_id: pi.data.user.id } }), 201);
  });

  await check('protocol text and files require both uploader and PI approvals for another member', async () => {
    protocol = status(await request('/api/protocols', { method: 'POST', cookie: m1, body: { title: '成员甲 Protocol', purpose: '下载审批测试', content: '仅批准后可下载的步骤。', owner_id: user2.id } }), 201).data.item;
    assert.equal(protocol.owner_id, user1.id);
    protocolPdf = status(await request('/api/protocols/' + protocol.id + '/attachments', { method: 'POST', cookie: m1, headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent('protocol.pdf') }, body: Buffer.from('%PDF-1.4\nprotocol\n%%EOF\n') }), 201).data.attachment.id;
    assert.equal(status(await request('/api/protocols', { cookie: m2 }), 200).data.items.some(row => row.id === protocol.id), false);
    const catalog = status(await request('/api/protocols/catalog', { cookie: m2 }), 200).data.items.find(row => row.id === protocol.id);
    assert.equal(catalog.title, protocol.title);
    assert.equal(Object.hasOwn(catalog, 'content'), false);
    assert.equal(Object.hasOwn(catalog, 'attachments'), false);
    const legacyRequest = await request('/api/protocols/' + protocol.id + '/request', { method: 'POST', cookie: m2, body: {} });
    assert([404, 405].includes(legacyRequest.status), 'legacy single-approval request route must be disabled');
    const legacyApproval = await request('/api/protocol-requests/obsolete/approve', { method: 'POST', cookie: m1, body: {} });
    assert([404, 405].includes(legacyApproval.status), 'legacy single-approval route must be disabled');
    status(await request('/api/protocols/' + protocol.id + '/download', { cookie: m2 }), 403);
    status(await request('/api/protocols/' + protocol.id + '/attachments/' + protocolPdf, { cookie: m2 }), 403);
    const accessRequest = status(await request('/api/protocols/' + protocol.id + '/access-requests', { method: 'POST', cookie: m2, body: {} }), 201).data.request;
    status(await request('/api/protocol-access-requests/' + accessRequest.id, { method: 'PATCH', cookie: m1, body: { decision: 'approve' } }), 200);
    status(await request('/api/protocols/' + protocol.id + '/download', { cookie: m2 }), 403);
    const partialCatalog = status(await request('/api/protocols/catalog', { cookie: m2 }), 200).data.items.find(row => row.id === protocol.id);
    assert.equal(Object.hasOwn(partialCatalog, 'attachments'), false);
    status(await request('/api/protocol-access-requests/' + accessRequest.id, { method: 'PATCH', cookie: piCookie, body: { decision: 'approve' } }), 200);
    const approvedCatalog = status(await request('/api/protocols/catalog', { cookie: m2 }), 200).data.items.find(row => row.id === protocol.id);
    assert.equal(approvedCatalog.attachments[0].id, protocolPdf);
    assert.equal(Object.hasOwn(approvedCatalog.attachments[0], 'storage_key'), false);
    const textDownload = status(await request('/api/protocols/' + protocol.id + '/download', { cookie: m2 }), 200);
    assert(textDownload.bytes.toString('utf8').includes('仅批准后可下载的步骤。'));
    assert.equal(status(await request('/api/protocols/' + protocol.id + '/attachments/' + protocolPdf, { cookie: m2 }), 200).bytes.subarray(0, 5).toString(), '%PDF-');
    assert.equal(status(await request('/api/protocols', { cookie: piCookie }), 200).data.items.some(row => row.id === protocol.id), true);
    status(await request('/api/protocols/' + protocol.id, { method: 'PATCH', cookie: m2, body: { content: '偷改' } }), 403);
    status(await request('/api/protocols/' + protocol.id + '/access-requests', { method: 'POST', cookie: m3, body: {} }), 201);
  });

  await check('members can post on the private wall with per-post anonymity and safe reactions', async () => {
    wallPost = status(await request('/api/wall_posts', { method: 'POST', cookie: m1, body: { content: '匿名吐槽：PCR 又失败了', category: '实验翻车', color: 'rose', anonymous: true } }), 201).data.item;
    const visible = status(await request('/api/wall_posts', { cookie: m2 }), 200).data.items.find(row => row.id === wallPost.id);
    assert.equal(visible.display_author, '匿名成员');
    assert.equal(Object.hasOwn(visible, 'created_by'), false);
    assert.equal(Object.hasOwn(visible, 'author_id'), false);
    assert.equal(visible.is_mine, false);
    status(await request('/api/wall_posts/' + wallPost.id + '/reactions', { method: 'POST', cookie: m2, body: { emoji: '🧪' } }), 200);
    const reacted = status(await request('/api/wall_posts', { cookie: m1 }), 200).data.items.find(row => row.id === wallPost.id);
    assert.deepEqual(reacted.reactions.find(row => row.emoji === '🧪'), { emoji: '🧪', count: 1, reacted: false });
    status(await request('/api/wall_posts/' + wallPost.id + '/reactions', { method: 'POST', cookie: m2, body: { emoji: '🧪' } }), 200);
    assert.equal(status(await request('/api/wall_posts', { cookie: m1 }), 200).data.items.find(row => row.id === wallPost.id).reactions.length, 0);
    const named = status(await request('/api/wall_posts', { method: 'POST', cookie: m1, body: { content: '实名：今天很顺利', category: '今日进度', anonymous: false } }), 201).data.item;
    assert.equal(status(await request('/api/wall_posts', { cookie: m2 }), 200).data.items.find(row => row.id === named.id).display_author, '成员甲');
    status(await request('/api/wall_posts', { method: 'POST', body: { content: '未登录不应发表' } }), 401);
    status(await request('/api/wall_posts/' + wallPost.id, { method: 'PATCH', cookie: m2, body: { content: '他人改帖' } }), 403);
  });

  await check('wall edits preserve anonymity, replies and reactions; PI moderates but cannot edit another author', async () => {
    const path = '/api/wall_posts/' + wallPost.id;
    const thread = '/api/wall/' + wallPost.id;
    status(await request(path + '/reactions', { method: 'POST', cookie: m2, body: { emoji: '💡' } }), 200);
    const reply = status(await request(thread + '/comment', { method: 'POST', cookie: m2, body: { content: '建议一', anonymous: true } }), 201).data.comment;
    status(await request(thread + '/comment', { method: 'POST', cookie: m1, body: { content: '试试看', reply_to: reply.id } }), 201);
    status(await request(thread + '/comment', { method: 'POST', cookie: m1, body: { content: '试试看', reply_to: 'missing' } }), 400);
    status(await request(path, { method: 'PUT', cookie: piCookie, body: { content: '管理员不能代改' } }), 403);
    status(await request(path, { method: 'PATCH', cookie: m1, body: { content: ' ', anonymous: true } }), 400);
    status(await request(path, { method: 'PATCH', cookie: m1, body: { content: '更新', anonymous: false } }), 400);
    const updated = status(await request(path, { method: 'PATCH', cookie: m1, body: { content: '更新' } }), 200).data.item;
    assert(updated.edited_at && updated.is_mine && updated.anonymous);
    assert.equal(updated.reactions[0].count, 1);
    const other = status(await request('/api/bootstrap', { cookie: m3 }), 200).data.data.wall_posts.find(p => p.id === wallPost.id);
    assert.equal(other.content, '更新');
    assert.equal(other.comments[1].reply_to, reply.id);
    assert(!other.comments[0].can_delete);
    for (const value of [user1.id, user2.id, user1.name, user2.name]) assert(!JSON.stringify(other).includes(value));
    assert.deepEqual(status(await request('/api/wall_posts?created_by=' + user1.id, { cookie: m3 }), 200).data.items, []);
    status(await request(thread + '/comments/' + reply.id, { method: 'DELETE', cookie: m1 }), 403);
    status(await request(thread + '/comments/' + reply.id, { method: 'DELETE', cookie: m2 }), 200);
    const old = status(await request('/api/wall', { method: 'POST', cookie: m2, body: { content: '旧纸条', mood: 'idea' } }), 201).data.post;
    assert.equal(status(await request('/api/wall_posts/' + old.id, { method: 'PATCH', cookie: m2, body: { content: '新点子' } }), 200).data.item.category, '科研脑洞');
  });
  await check('personal navigation and colors are ordered, restorable, and isolated', async () => {
    const edit = (body, code) => request('/api/me/preferences', { method: 'PATCH', cookie: m2, body }).then(r => status(r, code).data.preferences);
    const pins = ['wall', 'resources', 'papers'];
    await edit({ pinnedViews: pins, accentColor: '#ee2200' }, 200);
    for (const pinnedViews of [['projects', 'projects'], ['overview'], ['settings'], ['unknown'], false]) await edit({ pinnedViews }, 400);
    await edit({ accentColor: 'not-a-color' }, 400);
    const mine = status(await request('/api/auth/me', { cookie: m2 }), 200).data.user.preferences;
    assert.deepEqual(mine.pinnedViews, pins);
    assert.equal(mine.accentColor, '#ee2200');
    assert.equal(status(await request('/api/auth/me', { cookie: m1 }), 200).data.user.preferences.pinnedViews, null);
    assert.deepEqual((await edit({ pinnedViews: [] }, 200)).pinnedViews, []);
    assert.equal((await edit({ pinnedViews: null, accentColor: null }, 200)).accentColor, null);
  });

  await check('personal skin and pet settings validate and persist per account', async () => {
    const defaults = status(await request('/api/auth/me', { cookie: m1 }), 200).data.user.preferences;
    assert.equal(defaults.skin, 'classic'); assert.equal(defaults.pet, 'otter');
    assert.equal(defaults.petVisible, true); assert.equal(defaults.petWander, true); assert.equal(defaults.reducedMotion, false); assert.equal(defaults.petPosition, null);
    assert.equal(defaults.petState.hunger, LabPet.initial.hunger);
    assert.deepEqual(defaults.petState.inventory, LabPet.initial.inventory);
    status(await request('/api/me/preferences', { method: 'PATCH', cookie: m1, body: { skin: 'cosmic', pet: 'axolotl', petVisible: false, petWander: false, reducedMotion: true } }), 200);
    const me = status(await request('/api/auth/me', { cookie: m1 }), 200).data.user;
    assert.equal(me.preferences.skin, 'cosmic'); assert.equal(me.preferences.pet, 'axolotl');
    assert.equal(me.preferences.petVisible, false); assert.equal(me.preferences.petWander, false); assert.equal(me.preferences.reducedMotion, true);
    const memberTwoPreferences = status(await request('/api/auth/me', { cookie: m2 }), 200).data.user.preferences;
    assert.equal(memberTwoPreferences.skin, 'classic'); assert.equal(memberTwoPreferences.pet, 'otter');
    assert.equal(memberTwoPreferences.petVisible, true); assert.equal(memberTwoPreferences.petWander, true); assert.equal(memberTwoPreferences.petPosition, null);
    for (const id of Object.keys(LabPet.characters)) {
      status(await request('/api/me/preferences', { method: 'PATCH', cookie: m2, body: { pet: id } }), 200);
      assert.equal(status(await request('/api/auth/me', { cookie: m2 }), 200).data.user.preferences.pet, id);
    }
    status(await request('/api/me/preferences', { method: 'PATCH', cookie: m1, body: { pet: 'unknown' } }), 400);
    status(await request('/api/me/preferences', { method: 'PATCH', cookie: m1, body: { petWander: 'yes' } }), 400);
    status(await request('/api/me/preferences', { method: 'PATCH', cookie: m1, body: { skin: 'unknown' } }), 400);
    status(await request('/api/me/preferences', { method: 'PATCH', cookie: m1, body: { petVisible: 'false' } }), 400);
    status(await request('/api/me/preferences', { method: 'PATCH', cookie: m1, body: { petPosition: { x: 101, y: 20 } } }), 400);
    status(await request('/api/me/preferences', { method: 'PATCH', cookie: m1, body: { petState: { hunger: 100 } } }), 400);
    status(await request('/api/me/preferences', { method: 'PATCH', cookie: m1, body: { petPosition: { x: 24, y: 68 } } }), 200);
    assert.deepEqual(status(await request('/api/me/preferences', { cookie: m1 }), 200).data.preferences.petPosition, { x: 24, y: 68 });
    assert.equal(status(await request('/api/me/preferences'), 401).status, 401);
  });

  await check('pet care, food inventory, daily reward, and position persist only for the current member', async () => {
    const before = status(await request('/api/me/preferences', { cookie: m1 }), 200).data.preferences.petState;
    const otherBefore = status(await request('/api/me/preferences', { cookie: m2 }), 200).data.preferences.petState;
    status(await request('/api/me/pet/action', { method: 'POST', cookie: m1, body: { action: 'feed', food: 'unknown' } }), 400);
    status(await request('/api/me/pet/action', { method: 'POST', cookie: m1, body: { action: 'invent-a-game' } }), 400);
    const fed = status(await request('/api/me/pet/action', { method: 'POST', cookie: m1, body: { action: 'feed', food: 'fish' } }), 200).data.preferences.petState;
    assert.equal(fed.inventory.fish, before.inventory.fish - 1);
    assert.equal(fed.hunger, Math.min(100, before.hunger + LabPet.foods.fish.hunger));
    assert.equal(status(await request('/api/me/preferences', { cookie: m1 }), 200).data.preferences.petState.inventory.fish, fed.inventory.fish);
    const rewarded = status(await request('/api/me/pet/action', { method: 'POST', cookie: m1, body: { action: 'daily' } }), 200).data.preferences.petState;
    assert.equal(rewarded.coins, fed.coins + 10);
    assert.equal(rewarded.inventory.fish, fed.inventory.fish + 1);
    status(await request('/api/me/pet/action', { method: 'POST', cookie: m1, body: { action: 'daily' } }), 409);
    const bought = status(await request('/api/me/pet/action', { method: 'POST', cookie: m1, body: { action: 'buy', food: 'carrot' } }), 200).data.preferences.petState;
    assert.equal(bought.coins, rewarded.coins - LabPet.foods.carrot.price);
    assert.equal(bought.inventory.carrot, rewarded.inventory.carrot + 1);
    const otherAfter = status(await request('/api/me/preferences', { cookie: m2 }), 200).data.preferences.petState;
    assert.equal(otherAfter.hunger, otherBefore.hunger);
    assert.deepEqual(otherAfter.inventory, otherBefore.inventory);
    assert.equal(otherAfter.coins, otherBefore.coins);
    assert.equal(status(await request('/api/me/pet/action', { method: 'POST', body: { action: 'pet' } }), 401).status, 401);
  });

  console.log('Passed ' + checks + ' workbench feature regression checks.');
}
main().catch(err => { console.error(err.stack || err.message); process.exitCode = 1; }).finally(async () => {
  await stop();
  if (tempRoot) await fs.rm(tempRoot, { recursive: true, force: true });
});
