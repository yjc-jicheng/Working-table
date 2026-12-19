'use strict';

// Exercise the authenticated routes against an isolated copy of the application.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function main() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'workbench-hub-'));
  let child;
  async function request(cookie, route, method = 'GET', body, expected = 200, file) {
    const headers = { Cookie: cookie };
    if (file) Object.assign(headers, { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file) });
    else if (body) headers['Content-Type'] = 'application/json';
    const response = await fetch('http://127.0.0.1:' + port + '/api/' + route, {
      method, headers, body: file ? body : JSON.stringify(body), signal: AbortSignal.timeout(8000)
    });
    const data = response.headers.get('content-type').includes('application/json') ? await response.json() : await response.text();
    assert.equal(response.status, expected, method + ' ' + route + ': ' + (data.message || response.status));
    return { data, cookie: (response.headers.get('set-cookie') || '').split(';')[0], headers: response.headers };
  }
  async function register(phone, name, join_code) {
    return request('', 'auth/register', 'POST', { phone, name, password: 'Group-resources-test!', workspace_mode: join_code ? 'join' : 'create',
      workspace_name: name + '的课题组', join_code }, 201);
  }
  try {
    const root = path.resolve(__dirname, '..');
    await fs.cp(root, dir, { recursive: true, filter: file => !['.git', '.env', 'server/data'].includes(path.relative(root, file).split(path.sep).join('/')) });
    child = spawn(process.execPath, ['server/server.js'], { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'],
      env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), COOKIE_SECURE: 'false', RESEND_API_KEY: '', AI_API_KEY: '' } });
    for (let retry = 0; ; retry++) {
      try { await request('', 'health'); break; }
      catch (err) { if (retry >= 60 || child.exitCode !== null) throw err; await delay(100); }
    }
    const leader = await register('13800000101', '测试导师');
    const code = leader.data.workspace.join_code;
    const pi = leader.cookie;
    const a = (await register('13800000102', '投稿成员', code)).cookie;
    const b = (await register('13800000103', '同组成员', code)).cookie;
    const outsider = (await register('13800000104', '另一导师')).cookie;
    const call = async (cookie, url = '', ...args) => (await request(cookie, 'resources' + url, ...args)).data;
    await call('', '', 'GET', undefined, 401);
    const rule = { title: '仪器使用', kind: 'rules', content: '提前一天预约' };
    await call(a, '', 'POST', rule, 403);
    const r = (await call(pi, '', 'POST', rule, 201)).item;
    const rp = '/' + r.id;
    await call(b, rp + '/pin', 'POST', { pinned: true }, 403);
    await call(pi, rp + '/pin', 'POST', { pinned: true });
    const revision = (await call(pi, rp)).item.revision;
    const changed = (await call(pi, rp, 'PATCH', { content: '提前两天预约', revision })).item;
    assert.equal(changed.pinned, true);
    const history = (await call(b, rp + '/history')).history;
    assert.equal(history[0].content, changed.content);
    assert.equal(history.at(-1).content, rule.content);
    await call(outsider, rp + '/history', 'GET', undefined, 404);
    const entry = (await call(a, '', 'POST', { kind: 'knowledge', title: '工具入门', content: '待审资料', status: 'published' }, 201)).item;
    assert.equal(entry.status, 'pending');
    const p = '/' + entry.id;
    const review = (actor, revision, decision, expected = 200) => call(actor, p + '/review', 'POST', { decision, revision, note: '请增加引用' }, expected);
    await review(a, entry.revision, 'approve', 403);
    assert.equal((await call(b)).items.some(row => row.id === entry.id), false);
    await call(b, p, 'GET', undefined, 404);
    await review(outsider, entry.revision, 'approve', 404);
    const returned = (await review(pi, entry.revision, 'return')).item;
    assert.equal(returned.status, 'returned');
    assert.equal((await call(a, p)).item.review_note, '请增加引用');
    const resubmitted = (await call(a, p, 'PATCH', { revision: returned.revision, content: '已补充来源' })).item;
    assert.equal(resubmitted.status, 'pending');
    const pdf = Buffer.from('%PDF-1.4\n%%EOF');
    const upload = (await call(a, p + '/attachments', 'POST', pdf, 201, '学习资料.pdf'));
    const link = p + '/attachments/' + upload.attachment.id;
    assert(!JSON.stringify(upload).includes('storage_key'));
    await call(b, link, 'GET', undefined, 404);
    await call(b, link + '/preview', 'GET', undefined, 404);
    await review(pi, resubmitted.revision, 'approve', 409);
    await review(pi, upload.item.revision, 'approve');
    assert.equal(await call(b, link), pdf.toString());
    assert.equal(await call(b, link + '/preview'), pdf.toString());
    await call(outsider, link + '/preview', 'GET', undefined, 404);
    await call(b, p + '/favorite', 'POST', { favorite: true });
    assert.equal((await call(b, p)).item.favorite, true);
    assert.equal((await call(a, p)).item.favorite, false);
    await call(b, link, 'DELETE', undefined, 403);
    await call(a, link, 'DELETE');
    await call(b, p, 'GET', undefined, 404);
    const meeting = { kind: 'meeting', title: '周会', date: '2026-02-30', topic: '公开汇报主题', presenter: '汇报人甲', draft: true };
    await call(a, '', 'POST', meeting, 400);
    meeting.date = '2026-02-28';
    const m = (await call(a, '', 'POST', meeting, 201)).item;
    const mp = '/' + m.id;
    await call(b, mp, 'GET', undefined, 404);
    await call(a, mp + '/attachments', 'POST', pdf, 400, '格式错误.pptx');
    const ppt = Buffer.from('504b030400000000', 'hex');
    const result = await call(a, mp + '/attachments', 'POST', ppt, 201, '组会.pptx');
    await call(a, mp + '/publish', 'POST', { revision: result.item.revision });
    const visible = (await call(b, mp)).item;
    assert.equal(visible.presenter, meeting.presenter);
    assert.equal(visible.topic, meeting.topic);
    assert.equal(visible.date, meeting.date);
    assert.equal(visible.attachments[0].name, '组会.pptx');
    await call(outsider, mp, 'GET', undefined, 404);
    await call(a, mp, 'DELETE');
    await call(b, mp, 'GET', undefined, 404);
    console.log('Passed group resource checks: PI policy history, review revisions, file privacy, personal favorites and meeting archives.');
  } finally {
    if (child && child.exitCode === null) await new Promise(resolve => { child.once('exit', resolve); child.kill('SIGTERM'); });
    await fs.rm(dir, { recursive: true, force: true });
  }
}
main().catch(err => { console.error(err); process.exitCode = 1; });
