/*
 * Lab Workbench MVP server.
 *
 * The MVP intentionally uses a JSON document store so it can run on bdyy
 * without a database service. Every record carries workspace_id and the
 * route layer enforces membership permissions; the storage module can later
 * be replaced with PostgreSQL without changing the HTTP contract.
 */
const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');
const schools = require('../js/schools.js');
const LabPet = require('../js/pet.js');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'lab-workbench.json');
const SLIDES_DIR = path.join(DATA_DIR, 'meeting-slides');
const MAX_SLIDE_BYTES = 95 * 1024 * 1024;
const SLIDE_TYPES = {
  '.pdf': 'application/pdf',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.key': 'application/vnd.apple.keynote',
  '.odp': 'application/vnd.oasis.opendocument.presentation',
  '.zip': 'application/zip'
};
const ATTACHMENT_DIR = path.join(DATA_DIR, 'attachments');
const SCHOOL_ICON_KEY_FILE = path.join(DATA_DIR, 'school-icon-key');
const PORT = Number(process.env.PORT || 9013);
const sidebar = require('../js/sidebar.js');
const resourcesApi = require('./resources.js');
const previewAttachment = require('./preview.js')({ ATTACHMENT_DIR, error });
const HOST = process.env.HOST || '0.0.0.0';
const SESSION_DAYS = Number(process.env.SESSION_DAYS || 30);
const MAX_BODY = 1024 * 1024 * 2;
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const MAX_SCHOOL_LOGO_BYTES = 200 * 1024;
const SCHOOL_LOGO_PATHS = new Set(schools.list.map(school => school.logo).filter(logo => /^\/assets\/schools\/[a-z0-9_-]+\.png$/.test(logo)));
const SCHOOL_ICO_PATHS = new Set([...SCHOOL_LOGO_PATHS].map(logo => logo.replace(/\.png$/, '.ico')));
const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';
const ENV_AI_BASE_URL = String(process.env.AI_BASE_URL || '').replace(/\/$/, '');
const ENV_AI_API_KEY = String(process.env.AI_API_KEY || '');
const ENV_AI_MODEL = process.env.AI_MODEL || '';
const ENV_AI_PROVIDER = process.env.AI_PROVIDER || '国模';
const ENV_AI_CHAT_PATH = process.env.AI_CHAT_PATH || '/chat/completions';
const AI_TIMEOUT_MS = Math.max(90000, Math.min(300000, Number(process.env.AI_TIMEOUT_MS || 120000)));
const ENV_AI_REASONING = process.env.AI_REASONING_EFFORT || '';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const MAIL_FROM = process.env.MAIL_FROM || 'Peifeng Ji Lab <noreply@pfjilab.org>';
const MAIL_INBOUND_SECRET = process.env.MAIL_INBOUND_SECRET || '';
const LAB_DOMAIN = 'pfjilab.org';
let pinyinPro = null;
try { pinyinPro = require('pinyin-pro'); } catch (_) {}

const COLLECTIONS = new Set([
  'projects', 'tasks', 'papers', 'events', 'analyses', 'experiments', 'reviews',
  'daily_logs', 'weekly_reports', 'protocols', 'nudges', 'wall_posts'
]);
const COLLECTION_ALIASES = { logs: 'daily_logs' };
const ROLES = new Set(['pi', 'member']);
const COLORS = ['#6366F1', '#3B82F6', '#F59E0B', '#10B981', '#8B5CF6', '#EC4899', '#14B8A6'];
const ATTACHMENT_TYPES = {
  '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.csv': 'text/csv; charset=utf-8', '.tsv': 'text/tab-separated-values; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
};
const PAPER_CATEGORIES = ['待整理', '方法学', '综述', '课题相关', '必读文献', '其他'];
const WALL_CATEGORIES = ['科研脑洞', '实验翻车', '今日进度', '生活碎碎念'];
const WALL_COLORS = ['rose', 'mint', 'lavender', 'butter', 'sky'];
const SKINS = ['classic', 'cosmic', 'sakura'];
const PETS = Object.keys(LabPet.characters);
const ACCENT_THEMES = ['terracotta', 'sage', 'indigo', 'amber', 'graphite'];
const DEFAULT_USER_PREFERENCES = { skin: 'classic', accent: 'terracotta', hiddenViews: [], accentColor: null, pinnedViews: null, pet: 'otter', petVisible: true, petWander: true, reducedMotion: false, petPosition: null };

let db = null;
let writeChain = Promise.resolve();
let schoolIconKey = null;

function now() { return new Date().toISOString(); }
function id(prefix) { return prefix + '_' + crypto.randomBytes(9).toString('hex'); }
function clone(value) { return JSON.parse(JSON.stringify(value)); }
function email(value) { return String(value || '').trim().toLowerCase(); }
function safeText(value, max = 10000) { return String(value == null ? '' : value).trim().slice(0, max); }
function bool(value) { return value === true || value === 'true' || value === 1 || value === '1'; }
function roleIsPI(user) { return user && user.role === 'pi'; }
function effectiveAIConfig() {
  const stored = db && db.settings && db.settings.ai || {};
  return {
    provider: safeText(stored.provider || ENV_AI_PROVIDER, 80) || ENV_AI_PROVIDER,
    baseUrl: String(stored.baseUrl || ENV_AI_BASE_URL || '').trim().replace(/\/$/, ''),
    model: safeText(stored.model || ENV_AI_MODEL, 200),
    chatPath: safeText(stored.chatPath || ENV_AI_CHAT_PATH, 300) || '/chat/completions',
    reasoningEffort: ['low', 'medium', 'high', 'xhigh'].includes(stored.reasoningEffort || ENV_AI_REASONING) ? (stored.reasoningEffort || ENV_AI_REASONING) : '',
    apiKey: ENV_AI_API_KEY
  };
}
function publicAIConfig() {
  const config = effectiveAIConfig();
  return {
    provider: config.provider,
    baseUrl: config.baseUrl,
    model: config.model,
    chatPath: config.chatPath,
    reasoningEffort: config.reasoningEffort,
    configured: Boolean(config.baseUrl && config.apiKey && config.model)
  };
}
function slug(value) {
  const text = safeText(value, 80).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return text || 'workspace';
}
function joinCode() { return crypto.randomBytes(5).toString('hex').toUpperCase(); }
function newWorkspace(name, ownerId) {
  return {
    id: id('ws'), name: safeText(name, 80) || '我的课题组', slug: slug(name),
    join_code: joinCode(), owner_id: ownerId || null,
    timezone: process.env.TIMEZONE || 'Asia/Shanghai', plan: 'free',
    school_id: '', school_name: '', school_logo: '',
    subscription_status: 'active', created_at: now()
  };
}
function workspaceForUser(user) {
  if (!user) return null;
  return (db.workspaces || []).find(w => w.id === user.workspace_id) || null;
}
function workspaceByJoinCode(code) {
  const normalized = safeText(code, 40).replace(/\s+/g, '').toUpperCase();
  return (db.workspaces || []).find(w => String(w.join_code || '').toUpperCase() === normalized) || null;
}
function activeWorkspace(user) { return workspaceForUser(user) || (db.workspaces || [])[0] || null; }
function decodeSchoolLogo(value) {
  if (typeof value !== 'string' || value.length > Math.ceil(MAX_SCHOOL_LOGO_BYTES / 3) * 4 + 40) return null;
  const match = value.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match || match[2].length % 4 !== 0) return null;
  const data = Buffer.from(match[2], 'base64');
  if (!data.length || data.length > MAX_SCHOOL_LOGO_BYTES || data.toString('base64') !== match[2]) return null;
  const valid = match[1] === 'png' ? data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) :
    match[1] === 'jpeg' ? data.subarray(0, 3).equals(Buffer.from([255, 216, 255])) :
      data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP';
  return valid ? { data, type: 'image/' + match[1] } : null;
}
function pngIco(data) {
  if (data.length < 33 || !data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
      data.readUInt32BE(8) !== 13 || data.toString('ascii', 12, 16) !== 'IHDR') return null;
  const width = data.readUInt32BE(16), height = data.readUInt32BE(20);
  if (!width || !height || width > 256 || height > 256) return null;
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
  header[6] = width === 256 ? 0 : width; header[7] = height === 256 ? 0 : height;
  header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12);
  header.writeUInt32LE(data.length, 14); header.writeUInt32LE(22, 18);
  return Buffer.concat([header, data]);
}
async function ensureSchoolIconKey() {
  try {
    const handle = await fsp.open(SCHOOL_ICON_KEY_FILE, 'wx', 0o600);
    try { await handle.writeFile(crypto.randomBytes(32)); } finally { await handle.close(); }
  } catch (err) { if (err.code !== 'EEXIST') throw err; }
  schoolIconKey = await fsp.readFile(SCHOOL_ICON_KEY_FILE);
  if (schoolIconKey.length !== 32) throw new Error('校徽访问密钥文件格式不正确');
  await fsp.chmod(SCHOOL_ICON_KEY_FILE, 0o600);
}
function schoolIconToken(workspace) {
  return crypto.createHmac('sha256', schoolIconKey).update('school-icon-v2\0').update(String(workspace.id)).update('\0').update(workspace.school_logo).digest('hex');
}
function schoolIcons(workspace) {
  const fallback = { raster: '/favicon.png?v=2', ico: '/favicon.ico?v=2', type: 'image/png' };
  if (!workspace) return fallback;
  const school = schools.find(workspace.school_id);
  if (school && SCHOOL_LOGO_PATHS.has(school.logo)) return { raster: school.logo + '?v=2', ico: school.logo.replace(/\.png$/, '.ico') + '?v=2', type: 'image/png' };
  if (workspace.school_id !== 'custom') return fallback;
  const image = decodeSchoolLogo(workspace.school_logo);
  if (!image) return fallback;
  const base = '/school-icons/' + schoolIconToken(workspace);
  return {
    raster: base + '.' + (image.type === 'image/jpeg' ? 'jpg' : image.type.slice(6)) + '?v=2',
    ico: image.type === 'image/png' && pngIco(image.data) ? base + '.ico?v=2' : '', type: image.type
  };
}
function schoolPage(workspace) {
  const icons = schoolIcons(workspace);
  const revision = crypto.createHmac('sha256', schoolIconKey).update('school-page-v3\0').update(icons.raster).update('\0').update(icons.ico).digest('hex');
  return '/index.html?school=v3-' + revision;
}
function publicWorkspace(workspace) {
  if (!workspace) return null;
  const icons = schoolIcons(workspace);
  return Object.assign({}, workspace, { school_favicon: icons.raster, school_favicon_ico: icons.ico, school_page: schoolPage(workspace) });
}
function schoolSettings(body, current = {}) {
  if (!['school_id', 'school_name', 'school_logo'].some(key => Object.prototype.hasOwnProperty.call(body, key))) return { fields: null };
  if (body.school_id !== undefined && typeof body.school_id !== 'string') return { error: '请选择有效的学校' };
  const schoolId = String(body.school_id === undefined ? current.school_id || '' : body.school_id).trim();
  if (!schoolId) return { fields: { school_id: '', school_name: '', school_logo: '' } };
  if (schoolId !== 'custom') {
    const school = schools.find(schoolId);
    return school && SCHOOL_LOGO_PATHS.has(school.logo) ? { fields: { school_id: school.id, school_name: school.name, school_logo: school.logo } } : { error: '请选择有效的学校' };
  }
  if (body.school_name !== undefined && typeof body.school_name !== 'string') return { error: '请填写学校名称' };
  const name = String(body.school_name === undefined ? current.school_name || '' : body.school_name).trim();
  if (name.length < 2 || name.length > 80) return { error: '学校名称需为 2–80 个字符' };
  const logo = body.school_logo === undefined ? (current.school_id === 'custom' ? current.school_logo || '' : '') : body.school_logo;
  if (logo !== '' && !decodeSchoolLogo(logo)) return { error: '校徽需为 200 KB 以内的 PNG、JPG 或 WebP 图片' };
  return { fields: { school_id: 'custom', school_name: name, school_logo: logo } };
}
function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id, name: user.name, email: user.email, phone: user.phone || '',
    role: user.role, academic_role: user.academic_role || '', color: user.color,
    status: user.status, created_at: user.created_at
  };
}
function publicSelf(user) {
  const out = publicUser(user); if (!out) return out;
  out.lab_email = user.lab_email || ''; out.personal_email = user.personal_email || '';
  out.preferences = selfPreferences(user);
  out.email_notify_enabled = user.email_notify_enabled !== false;
  out.welcome_notice_pending = !user.welcome_notice_seen_at;
  out.unread_notifications = (db.mail_items || []).filter(m => m.user_id === user.id && !m.read_at).length;
  return out;
}
function selfPreferences(user) {
  const preferences = Object.assign({}, DEFAULT_USER_PREFERENCES, user && user.preferences || {});
  preferences.petState = LabPet.advance(preferences.petState);
  return preferences;
}
function publicMember(user) { const out = publicUser(user); if (out) out.lab_email = user.lab_email || ''; return out; }
function asciiSlug(value) {
  return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}
function nameToLocal(name) {
  const text = String(name || '').trim();
  let out = '';
  if (/[\u4e00-\u9fff]/.test(text) && pinyinPro) {
    out = asciiSlug(pinyinPro.pinyin(text.replace(/[^\u4e00-\u9fffA-Za-z\s]/g, ''), { toneType: 'none', type: 'array', v: true }).join('').replace(/ü/g, 'v'));
  } else out = asciiSlug(text);
  return (out || 'member').slice(0, 40);
}
function makeLabEmail(name, phone, selfId) {
  const base = nameToLocal(name) + String(phone || '').replace(/\D/g, '');
  let addr = base + '@' + LAB_DOMAIN, n = 2;
  while ((db.users || []).some(u => u.id !== selfId && u.lab_email === addr)) addr = base + n++ + '@' + LAB_DOMAIN;
  return addr;
}
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function userMailTargets(u) {
  if (!u || u.email_notify_enabled === false) return [];
  if (u.lab_email === 'jipeifeng@pfjilab.org' && u.personal_email === 'jipeifeng@pku.edu.cn') return [u.lab_email];
  return [u.lab_email, u.personal_email].filter(Boolean);
}
async function sendMail(to, subject, text, html, headers) {
  const list = Array.from(new Set((Array.isArray(to) ? to : [to]).filter(Boolean)));
  if (!list.length) return { status: 'off' };
  if (!RESEND_API_KEY) return { status: 'queued', error: 'mail_not_configured' };
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json', 'User-Agent': 'pfjilab-work/1.0' },
      body: JSON.stringify({ from: MAIL_FROM, to: list, subject, text, html, headers: headers || undefined })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return { status: 'error', error: safeText(data.message || ('http_' + r.status), 200) };
    return { status: 'sent', id: data.id };
  } catch (err) { return { status: 'error', error: safeText(err && err.message, 200) }; }
}
function addMailItem(user, fields) {
  const item = Object.assign({ id: id('ntf'), user_id: user.id, workspace_id: user.workspace_id, type: 'nudge', title: '', body: '', from: '', created_at: now(), read_at: null, delivery_status: null }, fields);
  db.mail_items.unshift(item); if (db.mail_items.length > 20000) db.mail_items.length = 20000;
  return item;
}
async function notifyProtocolUser(target, fields, subject, text, html) {
  const item = addMailItem(target, fields);
  const targets = userMailTargets(target);
  if (targets.length) {
    const result = await sendMail(targets, subject, text, html);
    item.delivery_status = result.status;
    if (result.error) item.delivery_error = result.error;
  }
  return item;
}
function welcomeBody(user) {
  return `你好 ${user.name}，课题组已为你开通专属邮箱：${user.lab_email}。今后任务催办（催办）和课题组提醒将直接发送到该邮箱，你也可以在设置中绑定常用个人邮箱接收转发。`;
}
function ensureWelcome(user) {
  if (!db.mail_items.some(m => m.user_id === user.id && m.type === 'welcome')) {
    addMailItem(user, { type: 'welcome', title: '你的课题组邮箱已开通', body: welcomeBody(user), from: 'Peifeng Ji Lab' });
  }
}
function backfillMail() {
  let changed = false;
  for (const u of db.users) {
    if (!u.lab_email) {
      if (u.email && u.email.endsWith('@' + LAB_DOMAIN)) u.lab_email = u.email;
      else {
        if (u.email && !u.personal_email) u.personal_email = u.email;
        u.lab_email = makeLabEmail(u.name, u.phone, u.id);
      }
      changed = true;
    }
    if (u.welcome_notice_seen_at === undefined) { u.welcome_notice_seen_at = null; changed = true; }
    if (u.email_notify_enabled === undefined) { u.email_notify_enabled = true; changed = true; }
    if (!u.welcome_notice_seen_at && !db.mail_items.some(m => m.user_id === u.id && m.type === 'welcome')) { ensureWelcome(u); changed = true; }
  }
  return changed;
}
function defaultDb() {
  const workspace = newWorkspace(process.env.WORKSPACE_NAME || '我的课题组');
  workspace.id = 'ws_default';
  workspace.slug = 'default';
  return {
    version: 2,
    workspaces: [workspace],
    // Kept as a compatibility alias for older exports. New code uses workspaces.
    workspace,
    users: [],
    projects: [], tasks: [], papers: [], paper_shares: [], events: [], analyses: [], experiments: [],
    daily_logs: [], weekly_reports: [], reviews: [], protocols: [], nudges: [],
    protocol_access_requests: [],
    sessions: {}, notification_subscriptions: [], notification_preferences: [],
    protocol_requests: [], meeting_requests: [], resources: [], wall_posts: [], rules: [], knowledge_posts: [], meeting_slides: [], ideas: [],
    audit_logs: [], settings: { ai: { provider: ENV_AI_PROVIDER, baseUrl: ENV_AI_BASE_URL, model: ENV_AI_MODEL, chatPath: ENV_AI_CHAT_PATH, reasoningEffort: ENV_AI_REASONING } },
    mail_items: []
  };
}

async function ensureDb() {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  if (!db) {
    try { db = JSON.parse(await fsp.readFile(DATA_FILE, 'utf8')); }
    catch (_) { db = defaultDb(); await persist(); }
    normalizeDb();
    if (backfillMail()) await persist();
  }
  return db;
}
function normalizeDb() {
  const blank = defaultDb();
  for (const key of Object.keys(blank)) {
    if (key === 'workspace') db[key] = Object.assign(blank[key], db[key] || {});
    else if (key === 'settings') {
      db.settings = Object.assign({}, blank.settings, db.settings || {});
      db.settings.ai = Object.assign({}, blank.settings.ai, db.settings.ai || {});
    }
    else if (db[key] == null) db[key] = blank[key];
  }
  if (!Array.isArray(db.workspaces) || !db.workspaces.length) {
    const legacy = db.workspace && db.workspace.id ? db.workspace : blank.workspaces[0];
    db.workspaces = [Object.assign({}, blank.workspaces[0], legacy, { join_code: (legacy && legacy.join_code) || joinCode() })];
  }
  db.workspaces = db.workspaces.map(w => Object.assign({}, blank.workspaces[0], w, { join_code: w.join_code || joinCode() }));
  db.workspace = db.workspaces[0];
  const fallbackWorkspaceId = db.workspaces[0].id;
  for (const c of ['projects', 'tasks', 'papers', 'paper_shares', 'events', 'analyses', 'experiments', 'daily_logs', 'weekly_reports', 'reviews', 'protocols', 'nudges', 'protocol_access_requests', 'wall_posts']) {
    db[c] = Array.isArray(db[c]) ? db[c] : [];
    db[c].forEach(row => { row.workspace_id = row.workspace_id || fallbackWorkspaceId; });
  }
  if (!Array.isArray(db.mail_items)) db.mail_items = [];
  if (!Array.isArray(db.protocol_requests)) db.protocol_requests = [];
  if (!Array.isArray(db.resources)) db.resources = [];
  if (!Array.isArray(db.wall_posts)) db.wall_posts = [];
  if (!Array.isArray(db.rules)) db.rules = [];
  if (!Array.isArray(db.knowledge_posts)) db.knowledge_posts = [];
  if (!Array.isArray(db.meeting_slides)) db.meeting_slides = [];
  if (!Array.isArray(db.meeting_requests)) db.meeting_requests = [];
  db.meeting_slides.forEach(m => { if (!Array.isArray(m.approved_user_ids)) m.approved_user_ids = []; });
  if (!Array.isArray(db.ideas)) db.ideas = [];
  const piUser = (db.users || []).find(u => u.role === 'pi');
  db.projects.forEach(p => {
    if (!p.owner_id && (p.created_by || p.lead_id)) p.owner_id = p.created_by || p.lead_id;
    if (!p.created_by && (p.owner_id || p.lead_id)) p.created_by = p.owner_id || p.lead_id;
  });
  db.daily_logs.forEach(l => {
    if (!l.created_by && l.author_id) l.created_by = l.author_id;
  });
  db.protocols.forEach(pr => {
    if (!pr.created_by) pr.created_by = pr.owner_id || (piUser && piUser.id) || '';
    if (!pr.owner_id) pr.owner_id = pr.created_by;
    if (!Array.isArray(pr.approved_user_ids)) pr.approved_user_ids = [];
  });
  if (db.settings.ai.model === 'gpt-5.6-sol' && ENV_AI_MODEL && ENV_AI_MODEL !== 'gpt-5.6-sol') db.settings.ai.model = ENV_AI_MODEL;
  if (!db.settings.ai.reasoningEffort && ENV_AI_REASONING) db.settings.ai.reasoningEffort = ENV_AI_REASONING;
  if (Array.isArray(db.audit_logs)) db.audit_logs.forEach(row => { row.workspace_id = row.workspace_id || fallbackWorkspaceId; });
  if (Array.isArray(db.users)) db.users.forEach(user => { user.workspace_id = user.workspace_id || fallbackWorkspaceId; });
}
function persist() {
  const snapshot = JSON.stringify(db, null, 2);
  writeChain = writeChain.then(async () => {
    const tmp = DATA_FILE + '.tmp';
    await fsp.writeFile(tmp, snapshot, 'utf8');
    await fsp.rename(tmp, DATA_FILE);
  });
  return writeChain;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}
function verifyPassword(password, encoded) {
  const parts = String(encoded || '').split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const actual = crypto.scryptSync(password, parts[1], 64);
  const expected = Buffer.from(parts[2], 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}
function cookieToken(req) {
  const header = String(req.headers.cookie || '');
  const match = header.match(/(?:^|;\s*)lab_session=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}
function sessionCookie(token, maxAge) {
  const attrs = [`lab_session=${encodeURIComponent(token)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`];
  if (COOKIE_SECURE) attrs.push('Secure');
  return attrs.join('; ');
}
function createSession(userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  db.sessions[token] = { user_id: userId, expires_at: Date.now() + SESSION_DAYS * 86400000 };
  return token;
}
function userFromRequest(req) {
  const token = cookieToken(req);
  const session = token && db.sessions[token];
  if (!session || session.expires_at < Date.now()) {
    if (token) delete db.sessions[token];
    return null;
  }
  return db.users.find(u => u.id === session.user_id && u.status !== 'disabled') || null;
}

function json(res, status, body, extraHeaders) {
  const payload = JSON.stringify(body);
  res.writeHead(status, Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  }, extraHeaders || {}));
  res.end(payload);
}
function error(res, status, message, code) { json(res, status, { error: code || 'request_error', message }); }
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > MAX_BODY) { reject(Object.assign(new Error('请求内容过大'), { status: 413 })); req.destroy(); }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      const ct = String(req.headers['content-type'] || '');
      if (/^application\/x-www-form-urlencoded(?:;|$)/i.test(ct)) {
        try { return resolve(Object.fromEntries(new URLSearchParams(raw))); } catch (_) { return reject(Object.assign(new Error('表单格式不正确'), { status: 400 })); }
      }
      try { resolve(JSON.parse(raw)); } catch (_) { reject(Object.assign(new Error('请求 JSON 格式不正确'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}
function readBinaryBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0, exceeded = false;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) { exceeded = true; chunks.length = 0; }
      else if (!exceeded) chunks.push(chunk);
    });
    req.on('end', () => exceeded ? reject(Object.assign(new Error('附件不能超过 ' + (limit / 1048576) + ' MB'), { status: 413 })) : resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
function normalizeCNPhone(value) {
  return safeText(value, 20).replace(/[\s-]+/g, '');
}
function isValidCNPhone(value) {
  return /^1[3-9]\d{9}$/.test(value);
}
function validateRegistration(body) {
  const name = safeText(body.name, 80);
  const mail = email(body.email);
  const phone = normalizeCNPhone(body.phone);
  const password = String(body.password || '');
  const academicRole = safeText(body.academic_role || body.role, 80);
  if (name.length < 2) return { error: '姓名至少需要 2 个字符' };
  if (!isValidCNPhone(phone)) return { error: '请填写有效的 11 位中国大陆手机号' };
  if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return { error: '请输入有效邮箱' };
  if (password.length < 8) return { error: '密码至少需要 8 位' };
  return { name, email: mail, phone, academicRole, password };
}
function addAudit(user, action, entity, entityId, details) {
  const workspace = activeWorkspace(user);
  db.audit_logs.push({ id: id('audit'), workspace_id: workspace && workspace.id, actor_id: user && user.id, action, entity, entity_id: entityId || '', details: details || {}, created_at: now() });
}
function isPi(user) { return roleIsPI(user); }
function canManageLab(user) { return Boolean(user && (user.role === 'pi' || user.role === 'admin')); }
function streamSlideUpload(req, filePath, limit) {
  return new Promise((resolve, reject) => {
    let size = 0, settled = false;
    const ws = fs.createWriteStream(filePath, { flags: 'wx', mode: 0o600 });
    const fail = (err) => {
      if (settled) return; settled = true;
      req.unpipe(ws);
      ws.destroy();
      fsp.unlink(filePath).catch(() => {});
      reject(err);
    };
    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) fail(Object.assign(new Error('文件不能超过 95 MB'), { status: 413 }));
    });
    req.on('error', fail);
    ws.on('error', fail);
    ws.on('finish', () => {
      if (settled) return; settled = true;
      resolve(size);
    });
    req.pipe(ws);
  });
}
function publicRule(r, user) {
  const totalMembers = (db.users || []).filter(u => u.workspace_id === r.workspace_id && u.status !== 'disabled').length;
  const ackIds = Array.isArray(r.ack_user_ids) ? r.ack_user_ids : [];
  return Object.assign(clone(r), {
    acked_by_me: Boolean(user && ackIds.includes(user.id)),
    ack_count: ackIds.length,
    total_members: totalMembers,
    can_manage: canManageLab(user)
  });
}
function publicKnowledge(k, user) {
  const likes = Array.isArray(k.liked_user_ids) ? k.liked_user_ids : [];
  const comments = (Array.isArray(k.comments) ? k.comments : []).map(c => ({
    id: c.id, user_id: c.user_id, author_name: c.author_name, content: c.content, created_at: c.created_at,
    can_delete: Boolean(user && (canManageLab(user) || c.user_id === user.id))
  }));
  return {
    id: k.id, workspace_id: k.workspace_id, title: k.title || '', category: k.category || '',
    tags: Array.isArray(k.tags) ? clone(k.tags) : [], summary: k.summary || '', content: k.content || '',
    links: Array.isArray(k.links) ? clone(k.links) : [], status: k.status || 'pending',
    author_id: k.author_id || '', author_name: k.author_name || '',
    review_note: k.review_note || '', reviewed_by: k.reviewed_by || '', reviewed_at: k.reviewed_at || null,
    like_count: likes.length, liked_by_me: Boolean(user && likes.includes(user.id)),
    comment_count: comments.length, comments,
    can_edit: Boolean(user && (canManageLab(user) || k.author_id === user.id)),
    can_delete: Boolean(user && (canManageLab(user) || k.author_id === user.id)),
    created_at: k.created_at, updated_at: k.updated_at || k.created_at
  };
}
function canDownloadMeeting(user, m) {
  if (!user || !m) return false;
  if (isPi(user) || m.uploaded_by === user.id) return true;
  return Array.isArray(m.approved_user_ids) && m.approved_user_ids.includes(user.id);
}
function canManageMeeting(user, m) {
  return Boolean(user && m && (isPi(user) || m.uploaded_by === user.id));
}
function publicMeeting(m, user) {
  const canDownload = canDownloadMeeting(user, m);
  const canManage = canManageMeeting(user, m);
  const reqs = (db.meeting_requests || []).filter(r => r.meeting_id === m.id && user && r.requester_id === user.id);
  const latest = reqs[0] || null;
  const access_status = canDownload ? 'approved' : (latest ? (latest.status === 'pending' ? 'pending' : (latest.status === 'rejected' ? 'rejected' : 'none')) : 'none');
  const approved_users = canManage
    ? (Array.isArray(m.approved_user_ids) ? m.approved_user_ids : []).map(uid => (db.users || []).find(u => u.id === uid)).filter(Boolean).map(u => ({ id: u.id, name: u.name }))
    : [];
  const out = clone(m);
  delete out.approved_user_ids;
  return Object.assign(out, {
    can_download: canDownload,
    locked: !canDownload,
    can_manage: canManage,
    can_edit: canManage,
    file_url: canDownload ? '/api/meetings/' + m.id + '/file' : '',
    access_status,
    request_id: latest ? latest.id : null,
    last_reminded_at: latest ? (latest.last_reminded_at || null) : null,
    approved_users
  });
}
function sanitizeMeetingRequest(r) {
  const out = clone(r);
  delete out.approver_tokens;
  return out;
}
function userMeetingRequests(user) {
  const wsId = activeWorkspace(user).id;
  return (db.meeting_requests || [])
    .filter(r => r.workspace_id === wsId && (isPi(user) || r.owner_id === user.id || r.requester_id === user.id))
    .map(sanitizeMeetingRequest);
}
function pendingMeetingApprovalsCount(user) {
  const wsId = activeWorkspace(user).id;
  return (db.meeting_requests || []).filter(r => r.workspace_id === wsId && r.status === 'pending' && (isPi(user) || r.owner_id === user.id)).length;
}
function buildApprovalEmailParts(token, label, title, requesterName, reason) {
  const base = 'https://work.pfjilab.org/api/approvals/email?token=' + encodeURIComponent(token);
  const approveUrl = base + '&action=approve';
  const rejectUrl = base + '&action=reject';
  const html = '<div style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:560px;padding:20px;background:#F6F4EF;border:1px solid #E7E2D8;border-radius:12px;color:#1B1917;">' +
    '<div style="font-size:12px;color:#9E3324;font-weight:600;letter-spacing:0.06em;margin-bottom:8px;">PEIFENG JI LAB · 权限审批</div>' +
    '<h2 style="margin:0 0 12px;font-size:18px;">' + esc(label) + '</h2>' +
    '<p style="margin:6px 0;"><b>资源：</b>' + esc(title) + '</p>' +
    '<p style="margin:6px 0;"><b>申请人：</b>' + esc(requesterName) + '</p>' +
    (reason ? '<p style="margin:6px 0;"><b>申请说明：</b>' + esc(reason) + '</p>' : '') +
    '<div style="margin-top:18px;">' +
      '<a href="' + approveUrl + '" style="display:inline-block;padding:10px 18px;background:#2A7B5F;color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:600;margin-right:10px;">✅ 一键批准</a>' +
      '<a href="' + rejectUrl + '" style="display:inline-block;padding:10px 18px;background:#FFFFFF;color:#C23B3B;border:1px solid #C23B3B;text-decoration:none;border-radius:8px;font-weight:600;">拒绝申请</a>' +
    '</div>' +
    '<p style="margin-top:16px;font-size:12px;color:#8C867B;">或登录工作台审批：<a href="https://work.pfjilab.org" style="color:#9E3324;">https://work.pfjilab.org</a></p>' +
  '</div>';
  const text = label + '\n资源：' + title + '\n申请人：' + requesterName + (reason ? ('\n说明：' + reason) : '') +
    '\n\n一键批准：' + approveUrl + '\n拒绝申请：' + rejectUrl + '\n工作台：https://work.pfjilab.org';
  return { html, text, approveUrl, rejectUrl };
}
function safeTokenEq(a, b) {
  const ba = Buffer.from(String(a || '')), bb = Buffer.from(String(b || ''));
  return ba.length > 0 && ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}
function findApprovalByToken(token) {
  if (!token || typeof token !== 'string' || token.length < 16) return null;
  for (const r of (db.meeting_requests || [])) {
    if (!r.approver_tokens) continue;
    for (const [uid, t] of Object.entries(r.approver_tokens)) {
      if (safeTokenEq(token, t)) return { kind: 'meeting', req: r, approverId: uid };
    }
  }
  for (const r of (db.protocol_access_requests || [])) {
    if (!r.approver_tokens) continue;
    for (const [uid, t] of Object.entries(r.approver_tokens)) {
      if (safeTokenEq(token, t)) return { kind: 'protocol', req: r, approverId: uid };
    }
  }
  return null;
}
function htmlPage(res, status, title, bodyHtml) {
  const page = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title) + '</title>' +
    '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F6F4EF;color:#1B1917;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;padding:20px;}' +
    '.card{max-width:480px;width:100%;background:#FFFFFF;border:1px solid #E7E2D8;border-radius:16px;padding:28px;box-shadow:0 8px 24px rgba(24,22,18,.06);}' +
    '.eyebrow{font-size:12px;font-weight:600;color:#9E3324;letter-spacing:.06em;margin-bottom:8px;}h1{font-size:20px;margin:0 0 14px;}.meta{font-size:14px;color:#5C5850;line-height:1.7;margin-bottom:18px;}' +
    '.actions{display:flex;gap:10px;flex-wrap:wrap;}.btn{border:0;border-radius:10px;padding:10px 18px;font-size:14px;font-weight:600;cursor:pointer;text-decoration:none;display:inline-block;}' +
    '.btn-ok{background:#2A7B5F;color:#fff;}.btn-no{background:#fff;color:#C23B3B;border:1px solid #C23B3B;}.btn-home{background:#1B1917;color:#fff;}</style></head>' +
    '<body><div class="card"><div class="eyebrow">PEIFENG JI LAB · 课题组工作台</div>' + bodyHtml + '</div></body></html>';
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(page);
}
function publicIdea(idea, user) {
  const upvotes = Array.isArray(idea.upvoted_user_ids) ? idea.upvoted_user_ids : [];
  const comments = (Array.isArray(idea.comments) ? idea.comments : []).map(c => ({
    id: c.id, user_id: c.user_id, author_name: c.author_name, content: c.content, created_at: c.created_at,
    can_delete: Boolean(user && (canManageLab(user) || c.user_id === user.id))
  }));
  return {
    id: idea.id, workspace_id: idea.workspace_id, title: idea.title || '', content: idea.content || '',
    domain: idea.domain || '', tags: Array.isArray(idea.tags) ? clone(idea.tags) : [],
    status: idea.status || 'seed', author_id: idea.author_id || '', author_name: idea.author_name || '',
    upvote_count: upvotes.length, upvoted_by_me: Boolean(user && upvotes.includes(user.id)),
    comment_count: comments.length, comments,
    can_manage: Boolean(user && (canManageLab(user) || idea.author_id === user.id)),
    created_at: idea.created_at, updated_at: idea.updated_at || idea.created_at
  };
}
function workspaceRows(collection, user) {
  const workspace = activeWorkspace(user);
  if (!workspace) return [];
  const rows = db[collection].filter(row => row.workspace_id === workspace.id);
  return rows.filter(row => canReadRow(user, collection, row));
}
function projectOwnerId(project) { return project && (project.lead_id || project.created_by) || ''; }
function accessibleProject(user, projectId) {
  if (!projectId) return null;
  const workspace = activeWorkspace(user);
  const project = db.projects.find(row => row.id === projectId && workspace && row.workspace_id === workspace.id);
  return project && (roleIsPI(user) || projectOwnerId(project) === user.id) ? project : null;
}
function paperSharedWith(paperId, userId, workspaceId) {
  return (db.paper_shares || []).some(row => row.paper_id === paperId && row.recipient_id === userId && row.workspace_id === workspaceId);
}
function canReadRow(user, collection, row) {
  if (roleIsPI(user)) return true;
  if (collection === 'daily_logs') {
    const projectIds = (Array.isArray(row.project_ids) ? row.project_ids : []).concat(row.project_id ? [row.project_id] : []);
    return row.author_id === user.id && projectIds.every(projectId => Boolean(accessibleProject(user, projectId)));
  }
  if (collection === 'projects') return projectOwnerId(row) === user.id;
  if (collection === 'tasks') return row.project_id ? Boolean(accessibleProject(user, row.project_id)) : row.assignee_id === user.id || row.created_by === user.id;
  if (collection === 'papers') {
    if (paperSharedWith(row.id, user.id, row.workspace_id)) return true;
    if (row.project_id) return Boolean(accessibleProject(user, row.project_id));
    return row.created_by === user.id || row.owner_id === user.id;
  }
  if (collection === 'protocols') return (row.owner_id || row.created_by) === user.id;
  if (collection === 'nudges') return row.created_by === user.id || row.recipient_id === user.id;
  if (collection === 'wall_posts') return true;
  if (collection === 'experiments') {
    if (row.project_id) return Boolean(accessibleProject(user, row.project_id));
    if (row.task_id) {
      const task = db.tasks.find(item => item.id === row.task_id && item.workspace_id === row.workspace_id);
      if (task) return canReadRow(user, 'tasks', task);
    }
    return row.created_by === user.id;
  }
  if (['events', 'analyses'].includes(collection)) return row.project_id ? Boolean(accessibleProject(user, row.project_id)) : row.created_by === user.id;
  if (['weekly_reports', 'reviews'].includes(collection)) return row.created_by === user.id || row.author_id === user.id;
  return row.created_by === user.id;
}
function canWriteRow(user, collection, row) {
  if (roleIsPI(user)) return true;
  if (!row) return true;
  if (!canReadRow(user, collection, row)) return false;
  if (collection === 'daily_logs') return row.author_id === user.id;
  if (collection === 'tasks') return row.assignee_id === user.id || row.created_by === user.id;
  if (collection === 'projects') return projectOwnerId(row) === user.id;
  if (collection === 'papers') return row.created_by === user.id || row.owner_id === user.id;
  if (collection === 'protocols') return (row.owner_id || row.created_by) === user.id;
  if (collection === 'wall_posts') return (row.created_by || row.author_id) === user.id;
  if (collection === 'nudges') return row.created_by === user.id || row.recipient_id === user.id;
  return row.created_by === user.id || row.author_id === user.id;
}
// partial=true 用于 PATCH：只规范化请求里实际带上的字段，避免把未提交的字段重置为默认值。
function cleanItem(collection, body, user, partial) {
  const out = {};
  const given = key => !partial || out[key] !== undefined;
  const allowed = {
    projects: ['title', 'kind', 'goal', 'start_date', 'deadline', 'progress', 'lead_id', 'member_ids', 'milestones', 'notes'],
    tasks: ['title', 'project_id', 'assignee_id', 'priority', 'status', 'due_date', 'tags', 'completed_at'],
    papers: ['title', 'authors', 'year', 'venue', 'category', 'tags', 'project_id', 'read_state', 'rating', 'note', 'url'],
    events: ['title', 'date', 'type', 'project_id', 'reminder', 'done'],
    analyses: ['title', 'tool', 'dataset', 'script', 'result', 'project_id'],
    experiments: ['title', 'date', 'project_id', 'task_id', 'category', 'hypothesis', 'materials', 'procedure', 'observations', 'results', 'conclusion', 'next_steps'],
    reviews: ['period', 'content'],
    daily_logs: ['date', 'project_id', 'project_ids', 'content', 'hours', 'summary', 'applied'],
    weekly_reports: ['period', 'content', 'summary'],
    protocols: ['title', 'purpose', 'content', 'owner_id', 'status', 'version'],
    nudges: ['recipient_id', 'task_id', 'project_id', 'message', 'due_date', 'priority', 'status', 'channels'],
    wall_posts: ['content', 'category', 'color', 'anonymous']
  }[collection] || [];
  for (const key of allowed) if (body[key] !== undefined) out[key] = body[key];
  if (collection === 'experiments') {
    const limits = { title: 200, date: 10, project_id: 100, task_id: 100, category: 80, hypothesis: 10000, materials: 10000, procedure: 20000, observations: 20000, results: 20000, conclusion: 10000, next_steps: 10000 };
    for (const key of allowed) if (out[key] !== undefined) out[key] = safeText(out[key], limits[key] || 10000);
  }
  if (collection === 'projects') {
    if (given('progress')) out.progress = Math.max(0, Math.min(100, Number(out.progress || 0)));
    if (given('member_ids')) out.member_ids = (Array.isArray(out.member_ids) ? out.member_ids : []).map(x => safeText(x, 100)).filter(Boolean).slice(0, 50);
    if (out.milestones !== undefined) {
      out.milestones = (Array.isArray(out.milestones) ? out.milestones : []).slice(0, 100)
        .map(m => ({ title: safeText(m && m.title, 200), due: safeText(m && m.due, 10), done: bool(m && m.done) }))
        .filter(m => m.title);
    }
  }
  if (collection === 'tasks') {
    if (given('status')) out.status = ['todo', 'doing', 'done', 'delayed'].includes(out.status) ? out.status : 'todo';
    if (given('priority')) out.priority = ['高', '中', '低'].includes(out.priority) ? out.priority : '中';
  }
  if (collection === 'papers') {
    if (given('title')) out.title = safeText(out.title, 300);
    if (given('category')) out.category = PAPER_CATEGORIES.includes(out.category) ? out.category : '其他';
    if (given('note')) out.note = safeText(out.note, 20000);
    if (given('tags')) out.tags = (Array.isArray(out.tags) ? out.tags : []).map(x => safeText(x, 80)).filter(Boolean).slice(0, 30);
  }
  if (collection === 'daily_logs') {
    if (!partial) out.author_id = user.id;
    if (given('project_id')) out.project_id = out.project_id === 'auto' ? '' : safeText(out.project_id, 100);
    if (given('project_ids')) {
      out.project_ids = Array.from(new Set((Array.isArray(out.project_ids) ? out.project_ids : []).map(x => safeText(x, 100)).filter(x => x && x !== 'auto'))).slice(0, 20);
    }
    if (given('hours')) out.hours = Math.max(0, Math.min(24, Number(out.hours || 0)));
    if (given('content')) out.content = safeText(out.content, 20000);
  }
  if (collection === 'protocols') {
    if (given('title')) out.title = safeText(out.title, 160);
    if (given('category')) out.category = safeText(out.category, 80);
    if (given('tags')) out.tags = (Array.isArray(out.tags) ? out.tags : []).map(t => safeText(t, 40)).filter(Boolean).slice(0, 12);
    if (given('summary')) out.summary = safeText(out.summary, 1000);
    if (given('purpose')) out.purpose = safeText(out.purpose, 1000);
    if (given('steps')) out.steps = Array.isArray(out.steps) ? out.steps.slice(0, 100) : safeText(out.steps, 30000);
    if (given('materials')) out.materials = Array.isArray(out.materials) ? out.materials.slice(0, 100) : safeText(out.materials, 10000);
    if (given('notes')) out.notes = safeText(out.notes, 10000);
    if (given('body')) out.body = safeText(out.body, 30000);
    if (given('content')) out.content = safeText(out.content, 30000);
    if (given('owner_id')) out.owner_id = safeText(out.owner_id, 100);
    if (given('status')) out.status = ['active', 'archived'].includes(out.status) ? out.status : 'active';
    if (given('version')) out.version = Math.max(1, Math.min(999, Number(out.version || 1)));
  }
  if (collection === 'wall_posts') {
    if (given('content')) out.content = safeText(out.content, 2000);
    if (given('category')) out.category = WALL_CATEGORIES.includes(out.category) ? out.category : '生活碎碎念';
    if (given('color')) out.color = WALL_COLORS.includes(out.color) ? out.color : 'butter';
    if (given('anonymous')) out.anonymous = bool(out.anonymous);
  }
  if (collection === 'nudges') {
    if (given('recipient_id')) out.recipient_id = safeText(out.recipient_id, 100);
    if (given('task_id')) out.task_id = safeText(out.task_id, 100);
    if (given('project_id')) out.project_id = safeText(out.project_id, 100);
    if (given('message')) out.message = safeText(out.message, 2000);
    if (given('due_date')) out.due_date = safeText(out.due_date, 10);
    if (given('priority')) out.priority = ['高', '中', '低'].includes(out.priority) ? out.priority : '中';
    if (given('status')) out.status = ['open', 'acknowledged', 'done', 'dismissed'].includes(out.status) ? out.status : 'open';
    if (given('channels')) out.channels = (Array.isArray(out.channels) ? out.channels : []).filter(x => ['in_app', 'email', 'sms'].includes(x)).slice(0, 3);
  }
  return out;
}

function referenceError(collection, item, user, allowImplicitOwner = false) {
  if (item.project_id && !accessibleProject(user, item.project_id)) return '关联项目不存在或无权访问';
  const projectIds = Array.isArray(item.project_ids) ? item.project_ids : [];
  for (const projectId of projectIds) {
    if (!accessibleProject(user, projectId)) return '关联项目不存在或无权访问';
  }
  if (item.project_id && projectIds.length && !projectIds.includes(item.project_id)) return '日报关联课题不一致';
  if (collection === 'tasks' && !roleIsPI(user) && item.project_id) {
    const assignee = item.assignee_id || (allowImplicitOwner ? user.id : '');
    if (assignee && assignee !== user.id) return '成员不能为其他人创建项目任务';
  }
  if (item.task_id) {
    const task = db.tasks.find(row => row.id === item.task_id && row.workspace_id === activeWorkspace(user).id);
    if (!task || !canReadRow(user, 'tasks', task)) return '关联任务不存在或无权访问';
    if (item.project_id && task.project_id && task.project_id !== item.project_id) return '关联任务不属于所选项目';
  }
  return '';
}
function experimentReferenceError(item, user) { return referenceError('experiments', item, user); }

function attachmentFilename(req) {
  let filename = String(req.headers['x-file-name'] || '');
  try { filename = decodeURIComponent(filename); } catch (_) { return ''; }
  return safeText(path.basename(filename.replace(/\\/g, '/')).replace(/[\u0000-\u001f\u007f]/g, ''), 180);
}

async function sendAttachment(res, experiment, attachment) {
  const file = path.join(ATTACHMENT_DIR, path.basename(attachment.storage_key || ''));
  try {
    const stat = await fsp.stat(file);
    res.writeHead(200, {
      'Content-Type': attachment.content_type || 'application/octet-stream',
      'Content-Length': stat.size,
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(attachment.name).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())}`,
      'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'
    });
    fs.createReadStream(file).pipe(res);
  } catch (_) { error(res, 404, '附件不存在', 'not_found'); }
}
function publicRow(collection, row, user) {
  const out = clone(row);
  if (['experiments', 'papers', 'protocols'].includes(collection)) out.attachments = (out.attachments || []).map(({ storage_key, ...attachment }) => attachment);
  if (collection === 'papers' && user && out.created_by !== user.id) {
    const share = (db.paper_shares || []).filter(row => row.paper_id === out.id && row.recipient_id === user.id && row.workspace_id === out.workspace_id).sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))[0];
    const sender = share && db.users.find(row => row.id === share.sender_id && row.workspace_id === out.workspace_id);
    if (sender) {
      out.shared_by = sender.name; out.shared_at = share.created_at;
      delete out.created_by; delete out.owner_id;
      if (out.project_id && !accessibleProject(user, out.project_id)) delete out.project_id;
    }
  }
  if (collection === 'wall_posts') {
    const reactions = [];
    const storedReactions = out.reactions && typeof out.reactions === 'object' ? out.reactions : {};
    for (const [emoji, users] of Object.entries(storedReactions)) {
      reactions.push({ emoji, count: Array.isArray(users) ? users.length : 0, reacted: Array.isArray(users) && Boolean(user && users.includes(user.id)) });
    }
    out.reactions = reactions;
    const authorId = out.created_by || out.author_id;
    out.is_mine = Boolean(user && authorId === user.id);
    out.display_author = out.anonymous
      ? (out.alias || '匿名成员')
      : (db.users.find(row => row.id === authorId && row.workspace_id === out.workspace_id) || {}).name || out.author_name || '成员';
    delete out.author_id;
    delete out.created_by;
    delete out.author_name;
    delete out.reaction_users;
    out.comments = publicComments(row, user);
    if (!out.category && row.mood === 'idea') out.category = '科研脑洞';
  }
  return out;
}
const WALL_EMOJIS = ['fire', 'hug', 'cry', 'coffee', 'clap'];
const WALL_MOOD_MAP = {
  rant: 'rant', '实验破防': 'rant', '实验玄学': 'rant',
  daily: 'daily', '科研日常': 'daily', '约饭信号': 'daily', '续命中': 'daily',
  wish: 'wish', '仪器许愿': 'wish', '许愿发刊': 'wish',
  idea: 'idea', '灵感碎片': 'idea',
  joy: 'joy', '快乐分享': 'joy', 'Bunny认证': 'joy'
};
const WALL_ALIASES = ['匿名移液枪', '凌晨电泳侠', '安静离心机', '高压灭菌锅', '冰盒守护者', '无气泡PDMS', '文献收割机'];
function normalizeWallMood(m) {
  const s = safeText(m, 40);
  if (WALL_MOOD_MAP[s]) return WALL_MOOD_MAP[s];
  for (const [k, v] of Object.entries(WALL_MOOD_MAP)) if (s.includes(k)) return v;
  return 'daily';
}
function publicComments(post, user) {
  return (Array.isArray(post.comments) ? post.comments : []).map(c => ({
    id: c.id,
    content: c.content, reply_to: c.reply_to || null,
    anonymous: Boolean(c.anonymous),
    display_name: c.anonymous ? (c.alias || '匿名研究员') : (c.author_name || '课题组成员'),
    created_at: c.created_at,
    can_delete: Boolean(user && (isPi(user) || c.author_id === user.id))
  }));
}
function publicWallPost(post, user) {
  const reactions = {};
  const my_reactions = [];
  const legacy = post.legacy_reactions || {};
  const rUsers = post.reaction_users || {};
  for (const k of WALL_EMOJIS) {
    const uids = Array.isArray(rUsers[k]) ? rUsers[k] : [];
    reactions[k] = Number(legacy[k] || 0) + uids.length;
    if (user && uids.includes(user.id)) my_reactions.push(k);
  }
  const comments = publicComments(post, user);
  return {
    id: post.id,
    content: post.content,
    mood: post.mood || 'daily',
    anonymous: Boolean(post.anonymous),
    display_name: post.anonymous ? (post.alias || '匿名研究员') : (post.author_name || '课题组成员'),
    can_edit: Boolean(user && (isPi(user) || post.author_id === user.id)),
    can_delete: Boolean(user && (isPi(user) || post.author_id === user.id)),
    edited_at: post.edited_at || null,
    reactions,
    my_reactions,
    comments,
    created_at: post.created_at
  };
}
function pendingProtocolApprovalsCount(user) {
  const wsId = activeWorkspace(user).id;
  return db.protocol_access_requests.filter(request => {
    if (request.workspace_id !== wsId || request.status !== 'pending') return false;
    const protocol = db.protocols.find(row => row.id === request.protocol_id && row.workspace_id === wsId);
    return roleIsPI(user) || protocol && (protocol.owner_id || protocol.created_by) === user.id;
  }).length;
}

function protocolCatalog(user) {
  const ws = activeWorkspace(user);
  return db.protocols.filter(row => row.workspace_id === ws.id).map(row => {
    const item = {
      id: row.id, title: safeText(row.title, 160), purpose: safeText(row.purpose, 1000),
      owner_id: row.owner_id || row.created_by || '',
      owner_name: (db.users.find(member => member.id === (row.owner_id || row.created_by) && member.workspace_id === ws.id) || {}).name || '成员',
      version: row.version || 1, created_at: row.created_at || '', updated_at: row.updated_at || ''
    };
    if (protocolDownloadAllowed(row, user)) item.attachments = (row.attachments || []).map(({ storage_key, ...attachment }) => attachment);
    return item;
  });
}
function visibleProtocolRequests(user) {
  const ws = activeWorkspace(user);
  return db.protocol_access_requests.filter(request => {
    const protocol = db.protocols.find(row => row.id === request.protocol_id && row.workspace_id === ws.id);
    return request.workspace_id === ws.id && (roleIsPI(user) || request.requester_id === user.id || protocol && (protocol.owner_id || protocol.created_by) === user.id);
  }).map(request => {
    const protocol = db.protocols.find(row => row.id === request.protocol_id && row.workspace_id === ws.id);
    const requester = db.users.find(row => row.id === request.requester_id && row.workspace_id === ws.id);
    return Object.assign({}, request, {
      protocol_title: protocol && protocol.title || '',
      owner_id: protocol && (protocol.owner_id || protocol.created_by) || '',
      owner_name: protocol && (db.users.find(row => row.id === (protocol.owner_id || protocol.created_by) && row.workspace_id === ws.id) || {}).name || '',
      requester_name: requester && requester.name || ''
    });
  });
}
function protocolDownloadAllowed(protocol, user) {
  if (canReadRow(user, 'protocols', protocol)) return true;
  return db.protocol_access_requests.some(request => request.protocol_id === protocol.id && request.workspace_id === protocol.workspace_id &&
    request.requester_id === user.id && request.status === 'approved' && request.owner_approved_at && request.pi_approved_at);
}

async function aiChat(system, userPrompt) {
  const config = effectiveAIConfig();
  if (!config.baseUrl || !config.apiKey || !config.model) return null;
  const endpoint = config.baseUrl + (config.chatPath.startsWith('/') ? config.chatPath : '/' + config.chatPath);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST', signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({ model: config.model, ...(config.reasoningEffort ? { reasoning_effort: config.reasoningEffort } : { temperature: 0.2 }), messages: [{ role: 'system', content: system }, { role: 'user', content: userPrompt }] })
    });
  } catch (err) {
    if (err && err.name === 'AbortError') throw new Error(`AI 服务响应超时（${Math.round(AI_TIMEOUT_MS / 1000)} 秒），已切换为规则整理`);
    throw new Error(`AI 服务连接失败：${err && err.message ? err.message : '网络错误'}`);
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) throw new Error(`AI 服务返回 ${response.status}`);
  const data = await response.json();
  return data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
}
function parseJsonText(text) {
  if (!text) return null;
  const cleaned = String(text).replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try { return JSON.parse(cleaned); } catch (_) {
    const start = cleaned.indexOf('{'), end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) { try { return JSON.parse(cleaned.slice(start, end + 1)); } catch (_) {} }
  }
  return null;
}
function projectTerms(p, tasks) {
  const parts = [
    p.title || '', p.goal || '', p.notes || '',
    ...(Array.isArray(p.milestones) ? p.milestones.map(m => m && m.title || '') : []),
    ...tasks.filter(t => t.project_id === p.id).map(t => t.title || '')
  ].join(' ');
  const en = (parts.toLowerCase().match(/[a-z0-9][a-z0-9_-]{1,}/g) || []);
  const zh = [];
  const runs = parts.match(/[\u4e00-\u9fa5]{2,}/g) || [];
  for (const r of runs) {
    zh.push(r);
    for (let i = 0; i <= r.length - 2; i++) zh.push(r.slice(i, i + 2));
  }
  return Array.from(new Set([...en, ...zh])).filter(t => t.length >= 2);
}

function fallbackDaily(body, user, projects, tasks) {
  const text = safeText(body.content, 20000);
  const lower = text.toLowerCase();
  const explicit = body.projectId && body.projectId !== 'auto' ? projects.find(p => p.id === body.projectId) : null;
  const done = /(完成|做完|定稿|提交|通过|结束|收尾)/.test(text);
  const totalHours = Number(body.hours) || 4;
  const baseDelta = Math.max(2, Math.min(9, Math.round(totalHours / 1.6) + (done ? 2 : 0)));

  const matched = [];
  if (explicit) {
    matched.push({ projectId: explicit.id, title: explicit.title, delta: baseDelta, keywords: ['手动指定'], reason: '用户手动关联的项目', excerpt: text.slice(0, 90), hours: totalHours });
  } else {
    for (const p of projects) {
      const hits = projectTerms(p, tasks).filter(term => lower.includes(term));
      if (hits.length > 0) {
        matched.push({
          projectId: p.id, title: p.title, delta: baseDelta,
          keywords: hits.slice(0, 4),
          reason: `文本命中项目相关关键词：${hits.slice(0, 3).join('、')}`,
          excerpt: text.slice(0, 90), hours: 0
        });
      }
    }
    if (matched.length > 1) {
      const perDelta = Math.max(1, Math.round(baseDelta / matched.length));
      const perHours = Math.round((totalHours / matched.length) * 10) / 10;
      matched.forEach(m => { m.delta = perDelta; m.hours = perHours; });
    } else if (matched.length === 1) {
      matched[0].hours = totalHours;
    }
  }

  const matchedSet = new Set(matched.map(m => m.projectId));
  const ownTasks = tasks.filter(t => t.assignee_id === user.id && t.status !== 'done');
  const primary = ownTasks.find(t => matchedSet.has(t.project_id)) || (matchedSet.size ? null : ownTasks[0]);
  return {
    summary: `${user.name} 今日投入 ${Number(body.hours) || '—'} 小时：${text.slice(0, 90)}${text.length > 90 ? '…' : ''}`,
    progress: matched,
    taskUpdates: primary && (done || primary.status === 'todo') ? [{ taskId: primary.id, title: primary.title, from: primary.status, to: done ? 'done' : 'doing' }] : [],
    suggestions: ['把实验数据、结论或阻塞点补充到项目记录，方便组会复盘。'],
    tags: /(文献|综述|精读)/.test(text) ? ['文献阅读'] : (/(实验|样品|验证)/.test(text) ? ['实验'] : ['研究推进']),
    source: 'fallback', model: '服务端规则降级'
  };
}

function sanitizeDailyResult(parsed, base, projects, tasks, totalHours) {
  const projById = new Map(projects.map(p => [p.id, p]));
  const taskById = new Map(tasks.map(t => [t.id, t]));
  const seenProj = new Set();
  const rawProgress = Array.isArray(parsed.progress) ? parsed.progress : [];
  const cleanProgress = [];
  for (const item of rawProgress) {
    if (!item || typeof item !== 'object') continue;
    const pid = safeText(item.projectId, 100);
    const p = projById.get(pid);
    if (!p || seenProj.has(pid)) continue;
    seenProj.add(pid);
    const delta = Math.max(-20, Math.min(20, Math.round(Number(item.delta || 0))));
    const hours = item.hours != null && Number.isFinite(Number(item.hours)) ? Math.max(0, Math.min(24, Math.round(Number(item.hours) * 10) / 10)) : null;
    const keywords = (Array.isArray(item.keywords) ? item.keywords : []).map(k => safeText(k, 24)).filter(Boolean).slice(0, 4);
    cleanProgress.push({
      projectId: p.id,
      title: p.title,
      delta,
      keywords,
      reason: safeText(item.reason, 160),
      excerpt: safeText(item.excerpt, 200),
      hours
    });
  }

  const seenTask = new Set();
  const cleanTasks = [];
  for (const u of (Array.isArray(parsed.taskUpdates) ? parsed.taskUpdates : [])) {
    if (!u || typeof u !== 'object') continue;
    const tid = safeText(u.taskId, 100);
    const t = taskById.get(tid);
    const to = safeText(u.to, 20);
    if (!t || seenTask.has(tid) || !['todo', 'doing', 'done', 'delayed'].includes(to)) continue;
    seenTask.add(tid);
    cleanTasks.push({ taskId: t.id, title: t.title, from: t.status, to });
  }

  return {
    summary: safeText(parsed.summary, 2000) || base.summary,
    progress: cleanProgress,
    taskUpdates: cleanTasks,
    suggestions: (Array.isArray(parsed.suggestions) ? parsed.suggestions : base.suggestions).map(s => safeText(s, 300)).filter(Boolean).slice(0, 4),
    tags: (Array.isArray(parsed.tags) ? parsed.tags : base.tags).map(t => safeText(t, 24)).filter(Boolean).slice(0, 5),
    autoRouted: true
  };
}

async function summarizeDaily(body, user) {
  const aiConfig = effectiveAIConfig();
  const projects = workspaceRows('projects', user).filter(row => canReadRow(user, 'projects', row));
  const tasks = workspaceRows('tasks', user).filter(row => canReadRow(user, 'tasks', row));
  const base = fallbackDaily(body, user, projects, tasks);
  const selectedProjectId = body.projectId || 'auto';
  const prompt = JSON.stringify({
    date: body.date || now().slice(0, 10),
    member: { id: user.id, name: user.name, academic_role: user.academic_role },
    selectedProjectId,
    content: safeText(body.content, 20000),
    hours: Number(body.hours || 0),
    projects: projects.slice(0, 50).map(p => ({
      id: p.id, title: p.title, kind: p.kind || '', goal: p.goal || '',
      progress: p.progress || 0, deadline: p.deadline || '',
      notes: safeText(p.notes || '', 400),
      milestones: (Array.isArray(p.milestones) ? p.milestones : []).slice(0, 12).map(m => m && m.title || '').filter(Boolean)
    })),
    tasks: tasks.slice(0, 100).map(t => ({ id: t.id, title: t.title, status: t.status, project_id: t.project_id, assignee_id: t.assignee_id }))
  });
  const system = [
    '你是生物医学与科研课题组工作台的智能进度整理与项目归类助手。只返回严格合法的 JSON，不要 Markdown 代码块。',
    '核心能力——语义提取与跨多项目自动归类：',
    '1. 成员的日报往往不会直接写出项目全称，而是描述具体实验、设备、耗材、样本或分析步骤（例如提到“PDMS、芯片通道、流速、灌流、微泵、活体组织培养”应语义联想到微流控培养相关项目；提到“空代、MALDI、DVP、德运、激光显微切割、跨模态配准、切片对齐、三组学”应联想到空间多组学相关项目）。请结合每个项目的 title、goal、notes、milestones 和关联 tasks 做深度语义推理。',
    '2. 一条日报可以同时涉及 0 个、1 个或多个项目：',
    '   - 涉及多个项目时，在 progress 数组中为每个相关项目各输出一条记录，并给出各自提取的 keywords（2-4个核心关键词）、reason（一句简洁的中文归类理由）、excerpt（对应今日工作片段）、delta（建议进度增量，-20到20整数）和 hours（建议分摊时长，相加约等于总 hours）。',
    '   - 如果 selectedProjectId 不是 "auto" 且非空，优先归入该指定项目；但若正文明显还包含其他项目的工作，也一并列出。',
    '   - 如果日报纯属公共行政/日常杂务（如安全培训、报销、大扫除等），与任何项目均无语义关联，则 progress 返回空数组 []，绝不强行凑数。',
    '3. 返回字段必须严格为：',
    '   {"summary": string, "progress": [{"projectId": string, "title": string, "keywords": string[], "reason": string, "excerpt": string, "delta": number, "hours": number}], "taskUpdates": [{"taskId": string, "title": string, "from": string, "to": string}], "suggestions": string[], "tags": string[]}',
    '4. projectId 和 taskId 必须严格来自输入列表中的真实 id，不得编造；状态只能是 todo/doing/done/delayed；summary 用简洁中文概括今日整体进展与归类结果。'
  ].join('\n');
  try {
    const parsed = parseJsonText(await aiChat(system, prompt));
    if (parsed && typeof parsed.summary === 'string') {
      const clean = sanitizeDailyResult(parsed, base, projects, tasks, Number(body.hours || 0));
      return Object.assign(clean, { source: 'ai', model: aiConfig.model });
    }
  } catch (err) { base.aiError = err.message; }
  return base;
}
async function summarizeWeekly(user, body) {
  const aiConfig = effectiveAIConfig();
  const cutoff = Date.now() - 7 * 86400000;
  const logs = workspaceRows('daily_logs', user).filter(row => canReadRow(user, 'daily_logs', row) && new Date(row.created_at || row.date).getTime() >= cutoff);
  const fallback = { summary: `本周共记录 ${logs.length} 条日报，累计投入 ${logs.reduce((n, x) => n + Number(x.hours || 0), 0)} 小时。`, highlights: logs.slice(0, 5).map(x => x.content), blockers: [], nextSteps: ['继续按项目补充可量化结果，并在周报中确认下周目标。'], source: 'fallback', model: '服务端规则降级' };
  try {
    const text = await aiChat('你是科研周报助手，只返回 JSON：summary:string, highlights:string[], blockers:string[], nextSteps:string[]。用中文，基于真实日报归纳，不要编造。', JSON.stringify({ period: body.period || '', logs: logs.map(x => ({ date: x.date, content: x.content, hours: x.hours })) }));
    const parsed = parseJsonText(text);
    if (parsed && typeof parsed.summary === 'string') return Object.assign(fallback, parsed, { source: 'ai', model: aiConfig.model });
  } catch (_) {}
  return fallback;
}

function plans() {
  return [
    { id: 'free', name: '免费版', interval: 'month', price: 0, member_limit: 5, features: ['基础项目与任务', '每日上报', 'AI 摘要额度'] },
    { id: 'pro_monthly', name: 'PI 专业版', interval: 'month', price: null, member_limit: 50, features: ['全模块', 'AI 周报', '通知与审计', '文件存储'] },
    { id: 'pro_yearly', name: 'PI 专业版', interval: 'year', price: null, member_limit: 50, features: ['全模块', 'AI 周报', '通知与审计', '文件存储'] }
  ];
}

async function api(req, res, pathname, method, body, user) {
  const parts = pathname.split('/').filter(Boolean);
  if (pathname === '/api/health' && (method === 'GET' || method === 'HEAD')) {
    if (method === 'HEAD') { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(); }
    return json(res, 200, { ok: true, service: 'lab-workbench', time: now(), aiConfigured: publicAIConfig().configured });
  }

  if (pathname === '/api/auth/register' && method === 'POST') {
    const input = validateRegistration(body);
    if (input.error) return error(res, 400, input.error, 'invalid_registration');
    if (db.users.some(u => u.phone && normalizeCNPhone(u.phone) === input.phone)) return error(res, 409, '该手机号已经注册', 'phone_exists');
    if (input.email && db.users.some(u => u.email && u.email === input.email)) return error(res, 409, '该邮箱已经注册', 'email_exists');
    const workspaceMode = String(body.workspace_mode || body.workspaceMode || '').toLowerCase();
    const isFirstAccount = db.users.length === 0;
    const createGroup = workspaceMode === 'create' || (!workspaceMode && isFirstAccount);
    const joinGroup = workspaceMode === 'join';
    if (!createGroup && !joinGroup) return error(res, 400, '请选择“创建新课题组”或填写课题组邀请码加入已有课题组', 'workspace_required');
    let workspace;
    if (createGroup) {
      const workspaceName = safeText(body.workspace_name || body.workspaceName, 80);
      if (workspaceName.length < 2) return error(res, 400, '课题组名称至少需要 2 个字符', 'invalid_workspace');
      const school = schoolSettings(body);
      if (school.error) return error(res, 400, school.error, 'invalid_school');
      // Reuse the empty compatibility workspace for the first PI so a ghost
      // default group is not left behind in a fresh installation.
      if (isFirstAccount && db.workspaces.length === 1 && db.workspaces[0].id === 'ws_default') {
        workspace = db.workspaces[0]; workspace.name = workspaceName; workspace.slug = slug(workspaceName); workspace.join_code = joinCode();
      } else {
        workspace = newWorkspace(workspaceName); db.workspaces.push(workspace);
      }
      Object.assign(workspace, school.fields || {});
    } else {
      workspace = workspaceByJoinCode(body.join_code || body.joinCode);
      if (!workspace) return error(res, 404, '邀请码无效，请向 PI 获取最新邀请码', 'invalid_join_code');
      if (db.users.filter(u => u.workspace_id === workspace.id && u.status !== 'disabled').length >= 50) return error(res, 409, '该课题组成员数量已达到当前版本上限', 'workspace_full');
    }
    const newUser = {
      id: id('usr'), workspace_id: workspace.id, name: input.name, email: input.email, phone: input.phone,
      // Access role comes from the registration path. Academic role is profile text only.
      role: createGroup ? 'pi' : 'member',
      academic_role: input.academicRole || (createGroup ? 'PI / 导师' : '课题组成员'), color: COLORS[db.users.length % COLORS.length],
      password_hash: hashPassword(input.password), status: 'active', created_at: now(),
      personal_email: input.email || '', email_notify_enabled: true, welcome_notice_seen_at: null
    };
    newUser.lab_email = makeLabEmail(input.name, input.phone, newUser.id);
    newUser.email = newUser.lab_email;
    if (createGroup) workspace.owner_id = newUser.id;
    db.users.push(newUser); addAudit(newUser, 'register', 'user', newUser.id, { workspace_mode: createGroup ? 'create' : 'join', workspace_id: workspace.id });
    const welcomeItem = addMailItem(newUser, { type: 'welcome', title: '你的课题组邮箱已开通', body: welcomeBody(newUser), from: 'Peifeng Ji Lab' });
    if (newUser.personal_email) {
      const r = await sendMail([newUser.personal_email], '你的课题组邮箱已开通 / Your lab email is ready', welcomeBody(newUser), '<p>' + esc(welcomeBody(newUser)) + '</p>');
      welcomeItem.delivery_status = r.status;
    }
    const token = createSession(newUser.id); await persist();
    return json(res, 201, { user: publicSelf(newUser), workspace: publicWorkspace(workspace) }, { 'Set-Cookie': sessionCookie(token, SESSION_DAYS * 86400) });
  }
  if (pathname === '/api/auth/login' && method === 'POST') {
    const rawAccount = safeText(body.account || body.phone || body.email, 120).replace(/\s+/g, '');
    const mail = email(rawAccount), phoneNorm = normalizeCNPhone(rawAccount), password = String(body.password || '');
    const found = db.users.find(u => (phoneNorm && u.phone && normalizeCNPhone(u.phone) === phoneNorm) || (mail && ((u.email && u.email === mail) || (u.lab_email && u.lab_email === mail) || (u.personal_email && u.personal_email === mail))));
    if (!found || found.status === 'disabled' || !verifyPassword(password, found.password_hash)) return error(res, 401, '手机号/邮箱或密码不正确', 'invalid_credentials');
    const token = createSession(found.id); addAudit(found, 'login', 'user', found.id, {}); await persist();
    return json(res, 200, { user: publicSelf(found), workspace: publicWorkspace(activeWorkspace(found)) }, { 'Set-Cookie': sessionCookie(token, SESSION_DAYS * 86400) });
  }
  if (pathname === '/api/auth/logout' && method === 'POST') {
    const token = cookieToken(req); if (token) delete db.sessions[token]; if (user) addAudit(user, 'logout', 'user', user.id, {}); await persist();
    return json(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie('', 0) });
  }
  if (pathname === '/api/auth/me' && method === 'GET') {
    if (!user) return error(res, 401, '未登录', 'unauthorized');
    return json(res, 200, { user: publicSelf(user), workspace: publicWorkspace(activeWorkspace(user)) });
  }
  if (pathname === '/api/mail/inbound' && method === 'POST') {
    const given = String(req.headers['x-inbound-secret'] || '');
    const a = Buffer.from(given), b = Buffer.from(MAIL_INBOUND_SECRET);
    if (!MAIL_INBOUND_SECRET || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return error(res, 401, 'invalid secret', 'unauthorized');
    const toList = (Array.isArray(body.to) ? body.to : String(body.to || '').split(',')).map(x => { const m = String(x).match(/<([^>]+)>/); return email(m ? m[1] : x); }).filter(Boolean);
    const messageId = safeText(body.messageId || body.message_id, 300);
    const fromAddr = safeText(body.from, 300), subject = safeText(body.subject, 500) || '(无主题)';
    const text = safeText(body.text || String(body.html || '').replace(/<[^>]+>/g, ' '), 20000), htmlBody = safeText(body.html, 100000);
    const echo = /pfj-nudge:(\w+)/.exec(text + ' ' + htmlBody);
    if (echo && db.mail_items.some(m => m.type === 'nudge' && m.nudge_id === echo[1])) return json(res, 200, { ok: true, stored: 0, duplicate: true });
    const results = []; let stored = 0, duplicate = false;
    for (const addr of toList) {
      const target = db.users.find(u => u.lab_email === addr);
      if (!target) { results.push({ to: addr, matched: false }); continue; }
      if (messageId && db.mail_items.some(m => m.user_id === target.id && m.message_id === messageId)) { duplicate = true; continue; }
      const item = addMailItem(target, { type: 'inbound', title: subject, body: text, html: htmlBody, from: fromAddr, message_id: messageId, received_at: safeText(body.date, 60) || now() });
      stored++;
      if (target.personal_email && target.email_notify_enabled !== false && !/noreply@pfjilab\.org/i.test(fromAddr)) {
        const r = await sendMail([target.personal_email], 'Fwd: ' + subject, '来自 ' + fromAddr + '\n\n' + text, '<p>来自 ' + esc(fromAddr) + '</p>' + (htmlBody || '<pre>' + esc(text) + '</pre>'));
        item.delivery_status = r.status;
      }
    }
    await persist();
    return json(res, 200, { ok: true, stored, duplicate, results });
  }
  if (pathname === '/api/approvals/email' && method === 'GET') {
    const q = new URL(req.url, 'http://localhost').searchParams;
    const token = safeText(q.get('token'), 200);
    const action = q.get('action') === 'reject' ? 'reject' : 'approve';
    const match = findApprovalByToken(token);
    if (!match) return htmlPage(res, 404, '链接无效', '<h1>审批链接无效或已失效</h1><p class="meta">未找到对应的权限申请记录。</p><a class="btn btn-home" href="https://work.pfjilab.org">返回工作台</a>');
    const { kind, req: r, approverId } = match;
    if (r.token_expires_at && new Date(r.token_expires_at).getTime() < Date.now()) {
      return htmlPage(res, 410, '链接已过期', '<h1>审批链接已过期</h1><p class="meta">请登录工作台处理该申请。</p><a class="btn btn-home" href="https://work.pfjilab.org">前往工作台</a>');
    }
    const approver = db.users.find(u => u.id === approverId);
    const approverName = approver ? approver.name : '审批人';
    const requester = db.users.find(u => u.id === r.requester_id);
    const requesterName = r.requester_name || (requester && requester.name) || '成员';
    let resourceLabel = '组会 PPT 下载申请';
    let resourceTitle = r.meeting_title || r.file_name || '组会资料';
    if (kind === 'protocol') {
      const proto = db.protocols.find(p => p.id === r.protocol_id);
      resourceLabel = '课题组 Protocol 下载申请';
      resourceTitle = (proto && proto.title) || r.protocol_title || 'Protocol';
    }
    if (r.status !== 'pending') {
      const statusText = r.status === 'approved' ? '已批准' : '已拒绝';
      return htmlPage(res, 200, '申请已处理', '<h1>该申请已处理：' + statusText + '</h1>' +
        '<div class="meta"><b>类型：</b>' + esc(resourceLabel) + '<br><b>资源：</b>' + esc(resourceTitle) + '<br><b>申请人：</b>' + esc(requesterName) + '</div>' +
        '<a class="btn btn-home" href="https://work.pfjilab.org">打开工作台</a>');
    }
    return htmlPage(res, 200, '确认审批', '<h1>' + esc(resourceLabel) + '</h1>' +
      '<div class="meta"><b>资源：</b>' + esc(resourceTitle) + '<br><b>申请人：</b>' + esc(requesterName) +
      (r.reason ? '<br><b>申请说明：</b>' + esc(r.reason) : '') + '<br><b>审批人：</b>' + esc(approverName) + '</div>' +
      '<form method="POST" action="/api/approvals/email" class="actions">' +
        '<input type="hidden" name="token" value="' + esc(token) + '">' +
        '<button class="btn btn-ok" type="submit" name="action" value="approve"' + (action === 'approve' ? ' autofocus' : '') + '>✅ 确认批准</button>' +
        '<button class="btn btn-no" type="submit" name="action" value="reject"' + (action === 'reject' ? ' autofocus' : '') + '>拒绝申请</button>' +
      '</form>');
  }
  if (pathname === '/api/approvals/email' && method === 'POST') {
    const token = safeText(body.token, 200);
    const action = body.action === 'reject' ? 'reject' : 'approve';
    const note = safeText(body.note, 500);
    const match = findApprovalByToken(token);
    if (!match) return htmlPage(res, 404, '链接无效', '<h1>审批链接无效或已失效</h1><a class="btn btn-home" href="https://work.pfjilab.org">返回工作台</a>');
    const { kind, req: r, approverId } = match;
    if (r.token_expires_at && new Date(r.token_expires_at).getTime() < Date.now()) {
      return htmlPage(res, 410, '链接已过期', '<h1>审批链接已过期</h1><a class="btn btn-home" href="https://work.pfjilab.org">前往工作台</a>');
    }
    const approver = db.users.find(u => u.id === approverId);
    const approverName = approver ? approver.name : '审批人';
    if (r.status !== 'pending') {
      const st = r.status === 'approved' ? '已批准' : '已拒绝';
      return htmlPage(res, 200, '申请已处理', '<h1>该申请此前已处理（' + st + '）</h1><a class="btn btn-home" href="https://work.pfjilab.org">返回工作台</a>');
    }
    if (kind === 'meeting') {
      const approve = action === 'approve';
      r.status = approve ? 'approved' : 'rejected';
      r.note = note;
      r.reviewed_by = approverId; r.approved_by = approverName; r.approved_via = 'email';
      r.reviewed_at = now(); r.updated_at = now();
      const meeting = db.meeting_slides.find(m => m.id === r.meeting_id && m.workspace_id === r.workspace_id);
      if (approve && meeting) {
        if (!Array.isArray(meeting.approved_user_ids)) meeting.approved_user_ids = [];
        if (!meeting.approved_user_ids.includes(r.requester_id)) meeting.approved_user_ids.push(r.requester_id);
        meeting.updated_at = now();
      }
      db.nudges.forEach(n => {
        if (n.meeting_request_id === r.id && n.status === 'open') { n.status = approve ? 'done' : 'dismissed'; n.updated_at = now(); }
      });
      const requester = db.users.find(u => u.id === r.requester_id);
      if (requester) {
        const subject = (approve ? '[已批准] ' : '[未批准] ') + '组会 PPT 下载申请：' + (r.meeting_title || '');
        const msg = approverName + (approve ? ' 已通过邮件批准你下载组会 PPT「' : ' 未批准你下载组会 PPT「') + (r.meeting_title || '') + '」';
        const mItem = addMailItem(requester, { type: 'meeting_request', title: subject, body: msg, from: approverName, meeting_request_id: r.id, meeting_id: r.meeting_id });
        const mt = userMailTargets(requester);
        if (mt.length) {
          const resMail = await sendMail(mt, subject, msg + '\n\n请登录 https://work.pfjilab.org/#/meetings 下载。', '<p>' + esc(msg) + '</p><p><a href="https://work.pfjilab.org/#/meetings">前往组会 PPT</a></p>');
          mItem.delivery_status = resMail.status;
        }
      }
      addAudit(approver || { id: approverId, workspace_id: r.workspace_id }, approve ? 'approve_meeting_email' : 'reject_meeting_email', 'meeting_request', r.id, {});
      await persist();
      return htmlPage(res, 200, '审批完成', '<h1>' + (approve ? '✅ 审批完成！申请人现已获得下载权限' : '已拒绝该下载申请') + '</h1>' +
        '<p class="meta">处理人：' + esc(approverName) + '（邮件一键审批）<br>资源：' + esc(r.meeting_title || '') + '</p>' +
        '<a class="btn btn-home" href="https://work.pfjilab.org/#/meetings">打开工作台</a>');
    } else {
      const protocol = db.protocols.find(p => p.id === r.protocol_id && p.workspace_id === r.workspace_id);
      const approve = action === 'approve';
      const ownerId = protocol ? (protocol.owner_id || protocol.created_by) : '';
      const isOwner = ownerId === approverId;
      const isPI = approver && approver.role === 'pi';
      if (!approve) {
        r.status = 'denied'; r.denied_by = approverId; r.resolved_at = now();
      } else {
        if (isOwner) r.owner_approved_at = now();
        if (isPI) r.pi_approved_at = now();
        if (isPI && isOwner) { r.owner_approved_at = now(); r.pi_approved_at = now(); }
        if (r.owner_approved_at && r.pi_approved_at) { r.status = 'approved'; r.resolved_at = now(); }
      }
      r.approved_by = approverName; r.approved_via = 'email'; r.updated_at = now();
      const requester = db.users.find(u => u.id === r.requester_id);
      if (requester && protocol) {
        const outcome = !approve ? '已被拒绝' : (r.status === 'approved' ? '已获双方批准' : '已有一方通过邮件批准，仍等待另一方审批');
        const subject = 'Protocol 下载申请进度：' + safeText(protocol.title, 120);
        const message = '「' + safeText(protocol.title, 120) + '」' + outcome + '。';
        await notifyProtocolUser(requester,
          { type: 'protocol_access', title: subject, body: message, from: approverName, protocol_id: protocol.id, request_id: r.id },
          subject, message + '\n\n请登录 https://work.pfjilab.org 查看。',
          '<p>' + esc(message) + '</p><p><a href="https://work.pfjilab.org">打开工作台</a></p>');
      }
      addAudit(approver || { id: approverId, workspace_id: r.workspace_id }, approve ? 'approve_protocol_email' : 'deny_protocol_email', 'protocol', r.protocol_id, { request_id: r.id });
      await persist();
      return htmlPage(res, 200, '审批完成', '<h1>' + (approve ? '✅ 审批已记录！' : '已拒绝该申请') + '</h1>' +
        '<p class="meta">处理人：' + esc(approverName) + '（邮件一键审批）<br>状态：' + esc(r.status === 'approved' ? '已批准（可下载）' : (r.status === 'denied' ? '已拒绝' : '等待另一方审批')) + '</p>' +
        '<a class="btn btn-home" href="https://work.pfjilab.org/#/protocols">打开工作台</a>');
    }
  }
  if (!user) return error(res, 401, '请先登录', 'unauthorized');
  if (parts[1] === 'resources') {
    return resourcesApi({ db, user, req, res, method, pathname, body, parts, workspaceId: activeWorkspace(user).id,
      isPi, id, safeText, addAudit, persist, json, error, readBinaryBody, attachmentFilename, ATTACHMENT_DIR, sendAttachment, previewAttachment });
  }
  if (pathname === '/api/notifications' && method === 'GET') {
    const items = db.mail_items.filter(m => m.user_id === user.id).slice(0, 200).map(({ html, user_id, workspace_id, ...rest }) => rest);
    return json(res, 200, { unreadCount: db.mail_items.filter(m => m.user_id === user.id && !m.read_at).length, labEmail: user.lab_email || '', personalEmail: user.personal_email || '', emailNotifyEnabled: user.email_notify_enabled !== false, welcomeNoticePending: !user.welcome_notice_seen_at, items });
  }
  if (pathname === '/api/notifications/read-all' && method === 'POST') {
    const t = now(); db.mail_items.forEach(m => { if (m.user_id === user.id && !m.read_at) m.read_at = t; });
    await persist(); return json(res, 200, { ok: true, unreadCount: 0 });
  }
  if (parts[0] === 'api' && parts[1] === 'notifications' && parts[3] === 'read' && method === 'POST' && parts.length === 4) {
    const m = db.mail_items.find(x => x.id === parts[2] && x.user_id === user.id);
    if (!m) return error(res, 404, '通知不存在', 'not_found');
    if (!m.read_at) m.read_at = now();
    await persist(); return json(res, 200, { ok: true, unreadCount: db.mail_items.filter(x => x.user_id === user.id && !x.read_at).length });
  }
  const setPersonal = (value) => {
    const v = email(value);
    if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return '请输入有效邮箱';
    if (v && v.endsWith('@' + LAB_DOMAIN)) return '请填写课题组邮箱以外的个人邮箱';
    user.personal_email = v; return '';
  };
  if (pathname === '/api/me/welcome-ack' && method === 'POST') {
    if (body.personalEmail !== undefined) { const e = setPersonal(body.personalEmail); if (e) return error(res, 400, e, 'invalid_email'); }
    user.welcome_notice_seen_at = now(); await persist();
    return json(res, 200, { ok: true, user: publicSelf(user) });
  }
  if (pathname === '/api/me/mail-settings' && method === 'PATCH') {
    if (body.personalEmail !== undefined) { const e = setPersonal(body.personalEmail); if (e) return error(res, 400, e, 'invalid_email'); }
    if (body.emailNotifyEnabled !== undefined) user.email_notify_enabled = bool(body.emailNotifyEnabled);
    await persist(); return json(res, 200, { ok: true, user: publicSelf(user) });
  }

  if (parts[0] === 'api' && ['experiments', 'papers', 'protocols'].includes(parts[1]) && parts[2] && parts[3] === 'attachments') {
    const collection = parts[1];
    const workspaceId = activeWorkspace(user).id;
    const record = db[collection].find(row => row.id === parts[2] && row.workspace_id === workspaceId);
    if (!record) return error(res, 404, '记录不存在', 'not_found');
    record.attachments = Array.isArray(record.attachments) ? record.attachments : [];
    if (parts.length === 4 && method === 'POST') {
      if (!canWriteRow(user, collection, record)) return error(res, 403, '没有添加附件的权限', 'forbidden');
      const filename = attachmentFilename(req);
      const ext = path.extname(filename).toLowerCase();
      if (!filename || !ATTACHMENT_TYPES[ext]) return error(res, 400, '仅支持 PDF、PNG、JPG、CSV、TSV、TXT、DOCX 和 XLSX 文件', 'unsupported_file_type');
      const kind = safeText(req.headers['x-attachment-kind'], 20) || (collection === 'protocols' ? 'protocol' : 'other');
      if (collection === 'papers' && !['pdf', 'note', 'report', 'other'].includes(kind)) return error(res, 400, '附件类型无效', 'invalid_attachment_kind');
      if (collection === 'papers' && kind === 'pdf' && ext !== '.pdf') return error(res, 400, '文献正文附件需为 PDF', 'invalid_attachment_kind');
      const data = await readBinaryBody(req, MAX_ATTACHMENT_BYTES);
      if (!data.length) return error(res, 400, '附件内容为空', 'empty_file');
      if (ext === '.pdf' && data.subarray(0, 5).toString('ascii') !== '%PDF-') return error(res, 400, 'PDF 文件格式无效', 'invalid_file');
      if (['.docx', '.xlsx'].includes(ext) && data.subarray(0, 4).toString('hex') !== '504b0304') return error(res, 400, 'Office 文件格式无效', 'invalid_file');
      await fsp.mkdir(ATTACHMENT_DIR, { recursive: true });
      const storageKey = id('file') + ext;
      const filePath = path.join(ATTACHMENT_DIR, storageKey);
      await fsp.writeFile(filePath, data, { flag: 'wx', mode: 0o600 });
      const attachment = {
        id: id('att'), name: filename, size: data.length, content_type: ATTACHMENT_TYPES[ext],
        storage_key: storageKey, uploaded_by: user.id, created_at: now(), kind
      };
      record.attachments.push(attachment);
      try {
        addAudit(user, 'upload', collection + '_attachment', attachment.id, { record_id: record.id, size: data.length, kind });
        await persist();
      } catch (err) {
        record.attachments = record.attachments.filter(row => row.id !== attachment.id);
        await fsp.unlink(filePath).catch(() => {});
        throw err;
      }
      const { storage_key, ...publicAttachment } = attachment;
      return json(res, 201, { attachment: publicAttachment });
    }
    if (parts.length === 5) {
      const attachment = record.attachments.find(row => row.id === parts[4]);
      if (!attachment) return error(res, 404, '附件不存在', 'not_found');
      if (method === 'GET') {
        const allowed = collection === 'protocols' ? protocolDownloadAllowed(record, user) : canReadRow(user, collection, record);
        if (!allowed) return error(res, 403, collection === 'protocols' ? '下载需要上传者和 PI 均批准' : '没有查看权限', collection === 'protocols' ? 'approval_required' : 'forbidden');
        return sendAttachment(res, record, attachment);
      }
      if (method === 'DELETE') {
        if (!canWriteRow(user, collection, record)) return error(res, 403, '没有删除附件的权限', 'forbidden');
        record.attachments = record.attachments.filter(row => row.id !== attachment.id);
        addAudit(user, 'delete', collection + '_attachment', attachment.id, { record_id: record.id });
        await persist();
        await fsp.unlink(path.join(ATTACHMENT_DIR, path.basename(attachment.storage_key || ''))).catch(() => {});
        return json(res, 200, { ok: true });
      }
    }
    return error(res, 405, '不支持的请求方法', 'method_not_allowed');
  }

  if (pathname === '/api/workspace' && method === 'GET') return json(res, 200, { workspace: publicWorkspace(activeWorkspace(user)) });
  if (pathname === '/api/workspace' && method === 'PATCH') {
    if (!roleIsPI(user)) return error(res, 403, '只有 PI 可以修改课题组设置', 'forbidden');
    const workspace = activeWorkspace(user);
    const name = safeText(body.name, 80);
    if (name && name.length < 2) return error(res, 400, '课题组名称至少需要 2 个字符', 'invalid_workspace');
    const school = schoolSettings(body, workspace);
    if (school.error) return error(res, 400, school.error, 'invalid_school');
    const updates = Object.assign({}, school.fields || {});
    if (name) { updates.name = name; updates.slug = slug(name); }
    if (body.timezone !== undefined) updates.timezone = safeText(body.timezone, 80) || workspace.timezone;
    Object.assign(workspace, updates);
    addAudit(user, 'update', 'workspace', workspace.id, { fields: Object.keys(body) }); await persist();
    return json(res, 200, { workspace: publicWorkspace(workspace) });
  }
  if (pathname === '/api/workspace/join-code/rotate' && method === 'POST') {
    if (!roleIsPI(user)) return error(res, 403, '只有 PI 可以更新邀请码', 'forbidden');
    const workspace = activeWorkspace(user); workspace.join_code = joinCode();
    addAudit(user, 'rotate_join_code', 'workspace', workspace.id, {}); await persist();
    return json(res, 200, { workspace: publicWorkspace(workspace) });
  }

  if (pathname === '/api/bootstrap' && method === 'GET') {
    const workspace = activeWorkspace(user);
    const data = {};
    data.members = db.users.filter(u => u.workspace_id === workspace.id).map(publicMember);
    for (const c of ['projects', 'tasks', 'papers', 'events', 'analyses', 'experiments', 'reviews', 'daily_logs', 'weekly_reports', 'protocols', 'nudges', 'wall_posts']) data[c] = workspaceRows(c, user).filter(row => canReadRow(user, c, row)).map(row => publicRow(c, row, user));
    data.protocol_catalog = protocolCatalog(user);
    data.protocol_access_requests = visibleProtocolRequests(user);
    data.meeting_requests = userMeetingRequests(user);
    data.logs = data.daily_logs;
    const wsId = workspace.id;
    const rulesCount = (db.rules || []).filter(r => r.workspace_id === wsId).length;
    const allKnow = (db.knowledge_posts || []).filter(k => k.workspace_id === wsId);
    const knowledgeCount = canManageLab(user) ? allKnow.length : allKnow.filter(k => k.status === 'approved').length;
    const pendingKnowledgeCount = canManageLab(user) ? allKnow.filter(k => k.status === 'pending').length : 0;
    const meetingsCount = (db.meeting_slides || []).filter(m => m.workspace_id === wsId).length;
    const ideasCount = (db.ideas || []).filter(i => i.workspace_id === wsId).length;
    return json(res, 200, {
      currentUser: publicSelf(user), workspace: publicWorkspace(workspace), data,
      settings: { ai: publicAIConfig() },
      permissions: { isPI: roleIsPI(user), canManageLab: canManageLab(user) },
      pending_protocol_approvals_count: pendingProtocolApprovalsCount(user),
      pending_meeting_approvals_count: pendingMeetingApprovalsCount(user),
      rules_count: rulesCount, knowledge_count: knowledgeCount, pending_knowledge_count: pendingKnowledgeCount,
      meetings_count: meetingsCount, ideas_count: ideasCount
    });
  }
  if (pathname === '/api/me/pet/action' && method === 'POST') {
    const preferences = Object.assign({}, DEFAULT_USER_PREFERENCES, user.preferences || {});
    try {
      const petState = LabPet.apply(preferences.petState, safeText(body.action, 24), safeText(body.food, 24));
      user.preferences = Object.assign(preferences, { petState });
    } catch (err) {
      return error(res, err.status || 400, err.message || '桌宠互动失败', err.code || 'pet_action_failed');
    }
    await persist();
    return json(res, 200, { preferences: selfPreferences(user), user: publicSelf(user) });
  }
  if (pathname === '/api/me/preferences' && method === 'GET') return json(res, 200, { preferences: selfPreferences(user) });
  if (pathname === '/api/me/preferences' && method === 'PATCH') {
    const preferences = Object.assign({}, DEFAULT_USER_PREFERENCES, user.preferences || {});
    if (body.petState !== undefined) return error(res, 400, '宠物状态只能通过互动更新', 'invalid_preference');
    if (body.pinnedViews !== undefined) {
      if (body.pinnedViews !== null && !sidebar.valid(body.pinnedViews)) return error(res, 400, '请检查侧栏选项', 'invalid_preference');
      preferences.pinnedViews = body.pinnedViews;
    }
    if (body.accent !== undefined) {
      if (!ACCENT_THEMES.includes(body.accent)) return error(res, 400, '无效的配色主题', 'invalid_preference');
      preferences.accent = body.accent;
    }
    if (body.hiddenViews !== undefined) {
      if (!Array.isArray(body.hiddenViews) || body.hiddenViews.length > 20 || body.hiddenViews.some(v => typeof v !== 'string' || !v.trim())) {
        return error(res, 400, '侧栏隐藏模块设置格式不正确', 'invalid_preference');
      }
      preferences.hiddenViews = Array.from(new Set(body.hiddenViews.map(v => safeText(v, 40)).filter(Boolean)));
    }
    if (body.accentColor !== undefined) {
      if (body.accentColor !== null && (typeof body.accentColor !== 'string' || !/^#[0-9a-f]{6}$/i.test(body.accentColor))) return error(res, 400, '请选择有效的主题色', 'invalid_preference');
      preferences.accentColor = body.accentColor;
    }
    if (body.skin !== undefined) {
      if (!SKINS.includes(body.skin)) return error(res, 400, '无效的工作台风格', 'invalid_preference');
      preferences.skin = body.skin;
    }
    if (body.pet !== undefined) {
      if (!PETS.includes(body.pet)) return error(res, 400, '无效的桌宠选择', 'invalid_preference');
      preferences.pet = body.pet;
    }
    for (const key of ['petVisible', 'petWander', 'reducedMotion']) if (body[key] !== undefined) {
      if (typeof body[key] !== 'boolean') return error(res, 400, '桌宠显示与动画设置必须为布尔值', 'invalid_preference');
      preferences[key] = body[key];
    }
    if (body.petPosition !== undefined) {
      if (body.petPosition === null) preferences.petPosition = null;
      else if (!body.petPosition || typeof body.petPosition !== 'object' || Array.isArray(body.petPosition) ||
        !Number.isFinite(body.petPosition.x) || !Number.isFinite(body.petPosition.y) ||
        body.petPosition.x < 0 || body.petPosition.x > 100 || body.petPosition.y < 0 || body.petPosition.y > 100) {
        return error(res, 400, '桌宠位置需为 0–100 的屏幕比例', 'invalid_preference');
      } else preferences.petPosition = { x: Math.round(body.petPosition.x), y: Math.round(body.petPosition.y) };
    }
    user.preferences = preferences;
    addAudit(user, 'update', 'preferences', user.id, { fields: Object.keys(body) });
    await persist();
    return json(res, 200, { preferences: selfPreferences(user), user: publicSelf(user) });
  }
  if (pathname === '/api/members' && method === 'GET') return json(res, 200, { members: db.users.filter(u => u.workspace_id === activeWorkspace(user).id).map(publicUser) });
  if (parts[0] === 'api' && parts[1] === 'members' && parts[2] && method === 'PATCH') {
    if (!roleIsPI(user)) return error(res, 403, '只有 PI 可以管理成员', 'forbidden');
    const found = db.users.find(u => u.id === parts[2] && u.workspace_id === activeWorkspace(user).id); if (!found) return error(res, 404, '成员不存在', 'not_found');
    if (body.role !== undefined && ROLES.has(body.role)) found.role = body.role;
    if (body.academic_role !== undefined) found.academic_role = safeText(body.academic_role, 80);
    if (body.status !== undefined && ['active', 'disabled'].includes(body.status)) found.status = body.status;
    addAudit(user, 'update', 'user', found.id, { fields: Object.keys(body) }); await persist(); return json(res, 200, { member: publicUser(found) });
  }
  if (parts[0] === 'api' && parts[1] === 'members' && parts[2] && method === 'DELETE') {
    if (!roleIsPI(user)) return error(res, 403, '只有 PI 可以移除成员', 'forbidden');
    const index = db.users.findIndex(u => u.id === parts[2] && u.workspace_id === activeWorkspace(user).id); if (index < 0) return error(res, 404, '成员不存在', 'not_found');
    if (db.users[index].id === user.id) return error(res, 400, '不能移除当前 PI', 'invalid_request');
    db.users[index].status = 'disabled'; addAudit(user, 'disable', 'user', parts[2], {}); await persist(); return json(res, 200, { ok: true });
  }

  if (pathname === '/api/protocols/catalog' && method === 'GET') return json(res, 200, { items: protocolCatalog(user) });
  if (parts[0] === 'api' && parts[1] === 'protocols' && parts[2] && parts[3] === 'access-requests' && method === 'POST' && parts.length === 4) {
    const workspaceId = activeWorkspace(user).id;
    const protocol = db.protocols.find(row => row.id === parts[2] && row.workspace_id === workspaceId);
    if (!protocol) return error(res, 404, 'Protocol 不存在', 'not_found');
    if (roleIsPI(user) || (protocol.owner_id || protocol.created_by) === user.id) return error(res, 400, '你已可以下载此 Protocol', 'already_authorized');
    const existing = db.protocol_access_requests.find(row => row.protocol_id === protocol.id && row.requester_id === user.id && row.workspace_id === workspaceId && ['pending', 'approved'].includes(row.status));
    if (existing) return json(res, 200, { request: visibleProtocolRequests(user).find(row => row.id === existing.id) });
    const ownerId = protocol.owner_id || protocol.created_by;
    const approvers = db.users.filter(row => row.workspace_id === workspaceId && row.status !== 'disabled' && row.id !== user.id && (row.role === 'pi' || row.id === ownerId));
    const approver_tokens = {};
    for (const ap of approvers) approver_tokens[ap.id] = crypto.randomBytes(24).toString('hex');
    const accessRequest = {
      id: id('pacc'), workspace_id: workspaceId, protocol_id: protocol.id, requester_id: user.id,
      status: 'pending', owner_approved_at: null, pi_approved_at: null,
      approver_tokens, token_expires_at: new Date(Date.now() + 14 * 86400000).toISOString(),
      created_at: now(), updated_at: now()
    };
    db.protocol_access_requests.unshift(accessRequest);
    const requestSubject = 'Protocol 下载申请：' + safeText(protocol.title, 120);
    const requestBody = user.name + ' 申请下载「' + safeText(protocol.title, 120) + '」；需要上传者与 PI 分别审批。';
    for (const ap of approvers) {
      const partsMail = buildApprovalEmailParts(approver_tokens[ap.id], '课题组 Protocol 下载申请', safeText(protocol.title, 120), user.name, '');
      await notifyProtocolUser(ap,
        { type: 'protocol_access', title: requestSubject, body: requestBody, from: user.name, protocol_id: protocol.id, request_id: accessRequest.id },
        requestSubject, partsMail.text, partsMail.html);
    }
    addAudit(user, 'request_download', 'protocol', protocol.id, { request_id: accessRequest.id });
    await persist();
    return json(res, 201, { request: visibleProtocolRequests(user).find(row => row.id === accessRequest.id) });
  }
  if (parts[0] === 'api' && parts[1] === 'protocol-access-requests' && parts[2] && method === 'PATCH' && parts.length === 3) {
    const workspaceId = activeWorkspace(user).id;
    const accessRequest = db.protocol_access_requests.find(row => row.id === parts[2] && row.workspace_id === workspaceId);
    const protocol = accessRequest && db.protocols.find(row => row.id === accessRequest.protocol_id && row.workspace_id === workspaceId);
    if (!accessRequest || !protocol) return error(res, 404, '申请不存在', 'not_found');
    const ownerId = protocol.owner_id || protocol.created_by;
    const isOwner = ownerId === user.id;
    const isPI = roleIsPI(user);
    if (!isOwner && !isPI) return error(res, 403, '只有上传者和 PI 可以审批此申请', 'forbidden');
    if (accessRequest.status !== 'pending') return error(res, 409, '此申请已处理', 'request_resolved');
    if (!['approve', 'deny'].includes(body.decision)) return error(res, 400, '请选择批准或拒绝', 'invalid_decision');
    if (body.decision === 'deny') {
      accessRequest.status = 'denied'; accessRequest.denied_by = user.id; accessRequest.resolved_at = now();
    } else {
      if (isOwner) accessRequest.owner_approved_at = now();
      if (isPI) accessRequest.pi_approved_at = now();
      if (isPI && isOwner) { accessRequest.owner_approved_at = now(); accessRequest.pi_approved_at = now(); }
      if (accessRequest.owner_approved_at && accessRequest.pi_approved_at) { accessRequest.status = 'approved'; accessRequest.resolved_at = now(); }
    }
    accessRequest.updated_at = now();
    const requester = db.users.find(row => row.id === accessRequest.requester_id && row.workspace_id === workspaceId);
    if (requester) {
      const outcome = body.decision === 'deny' ? '已被拒绝' : (accessRequest.status === 'approved' ? '已获双方批准' : '已有一方批准，仍等待另一方审批');
      const subject = 'Protocol 下载申请进度：' + safeText(protocol.title, 120);
      const message = '「' + safeText(protocol.title, 120) + '」' + outcome + '。' + (body.decision === 'approve' && accessRequest.status === 'pending' ? '下载需上传者与 PI 均同意。' : '');
      await notifyProtocolUser(requester,
        { type: 'protocol_access', title: subject, body: message, from: user.name, protocol_id: protocol.id, request_id: accessRequest.id },
        subject, message + '\n\n请登录 https://work.pfjilab.org 查看。',
        '<p>' + esc(message) + '</p><p><a href="https://work.pfjilab.org">打开工作台</a></p>');
    }
    addAudit(user, body.decision === 'approve' ? 'approve_download' : 'deny_download', 'protocol', protocol.id, { request_id: accessRequest.id });
    await persist();
    return json(res, 200, { request: visibleProtocolRequests(user).find(row => row.id === accessRequest.id) });
  }
  if (parts[0] === 'api' && parts[1] === 'protocols' && parts[2] && parts[3] === 'download' && method === 'GET' && parts.length === 4) {
    const workspaceId = activeWorkspace(user).id;
    const protocol = db.protocols.find(row => row.id === parts[2] && row.workspace_id === workspaceId);
    if (!protocol) return error(res, 404, 'Protocol 不存在', 'not_found');
    if (!protocolDownloadAllowed(protocol, user)) return error(res, 403, '下载需要上传者和 PI 均批准', 'approval_required');
    const title = safeText(protocol.title, 100).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_') || 'Protocol';
    const data = Buffer.from('标题：' + title + '\n用途：' + safeText(protocol.purpose, 1000) + '\n版本：' + (protocol.version || 1) + '\n\n' + safeText(protocol.content, 30000), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': data.length, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(title + '.txt')}`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    return res.end(data);
  }
  if (parts[0] === 'api' && parts[1] === 'papers' && parts[2] && parts[3] === 'shares' && method === 'POST' && parts.length === 4) {
    const workspaceId = activeWorkspace(user).id;
    const paper = db.papers.find(row => row.id === parts[2] && row.workspace_id === workspaceId);
    if (!paper || !canReadRow(user, 'papers', paper)) return error(res, 404, '文献不存在', 'not_found');
    const recipient = db.users.find(row => row.id === safeText(body.recipient_id, 100) && row.workspace_id === workspaceId && row.status !== 'disabled');
    if (!recipient || recipient.id === user.id) return error(res, 400, '请选择同一课题组内的其他有效成员', 'invalid_recipient');
    let share = db.paper_shares.find(row => row.paper_id === paper.id && row.recipient_id === recipient.id && row.workspace_id === workspaceId);
    if (!share) {
      share = { id: id('psh'), workspace_id: workspaceId, paper_id: paper.id, recipient_id: recipient.id, sender_id: user.id, created_at: now() };
      db.paper_shares.unshift(share);
    } else { share.sender_id = user.id; share.created_at = now(); }
    addMailItem(recipient, { type: 'paper_share', title: '收到一篇文献分享', body: user.name + ' 分享了「' + safeText(paper.title, 200) + '」', from: user.name, paper_id: paper.id });
    addAudit(user, 'share', 'paper', paper.id, { recipient_id: recipient.id, share_id: share.id });
    await persist();
    return json(res, 201, { share: { id: share.id, paper_id: paper.id, recipient_id: recipient.id, sender_id: user.id, created_at: share.created_at } });
  }
  if (parts[0] === 'api' && parts[1] === 'wall_posts' && parts[2] && parts[3] === 'reactions' && method === 'POST' && parts.length === 4) {
    const post = db.wall_posts.find(row => row.id === parts[2] && row.workspace_id === activeWorkspace(user).id);
    if (!post) return error(res, 404, '墙贴不存在', 'not_found');
    const emoji = safeText(body.emoji, 8);
    if (!['❤️', '😂', '👏', '🧪', '💡', '🌱'].includes(emoji)) return error(res, 400, '不支持此表情', 'invalid_reaction');
    post.reactions = post.reactions && typeof post.reactions === 'object' ? post.reactions : {};
    const users = Array.isArray(post.reactions[emoji]) ? post.reactions[emoji] : [];
    post.reactions[emoji] = users.includes(user.id) ? users.filter(id => id !== user.id) : users.concat(user.id);
    if (!post.reactions[emoji].length) delete post.reactions[emoji];
    await persist();
    const visiblePost = publicRow('wall_posts', post, user);
    return json(res, 200, { item: visiblePost, post: visiblePost });
  }

  if (pathname === '/api/ai/daily-summary' && method === 'POST') return json(res, 200, await summarizeDaily(body, user));
  if (pathname === '/api/ai/weekly-summary' && method === 'POST') return json(res, 200, await summarizeWeekly(user, body));
  if (pathname === '/api/ai/test' && method === 'POST') {
    const started = Date.now();
    try {
      const content = await aiChat('你是连接测试助手，只返回 JSON。', '回复 {"ok":true}');
      if (!content) return json(res, 503, { ok: false, message: 'AI 服务未返回内容', code: 'ai_empty' });
      return json(res, 200, { ok: true, source: 'ai', model: effectiveAIConfig().model, elapsed_ms: Date.now() - started });
    } catch (err) {
      return json(res, 502, { ok: false, message: err.message || 'AI 服务不可用', code: 'ai_unavailable', elapsed_ms: Date.now() - started });
    }
  }
  if (pathname === '/api/ai/daily-summary/apply' && method === 'POST') {
    const payload = body.payload || body; const result = body.result || {};
    const idem = safeText(body.idempotencyKey || '', 120);
    if (idem && db.daily_logs.some(x => x.author_id === user.id && x.idempotency_key === idem)) return json(res, 200, { ok: true, duplicate: true });
    for (const update of Array.isArray(result.taskUpdates) ? result.taskUpdates : []) {
      const task = db.tasks.find(t => t.id === update.taskId && t.workspace_id === activeWorkspace(user).id);
      if (task && canWriteRow(user, 'tasks', task)) { task.status = ['todo', 'doing', 'done', 'delayed'].includes(update.to) ? update.to : task.status; task.completed_at = task.status === 'done' ? now() : null; }
    }
    for (const progress of Array.isArray(result.progress) ? result.progress : []) {
      const project = db.projects.find(p => p.id === progress.projectId && p.workspace_id === activeWorkspace(user).id);
      if (project && canWriteRow(user, 'projects', project)) project.progress = Math.max(0, Math.min(100, Number(project.progress || 0) + Number(progress.delta || 0)));
    }
    const wsId = activeWorkspace(user).id;
    const validProgIds = Array.from(new Set((Array.isArray(result.progress) ? result.progress : []).map(p => safeText(p && p.projectId, 100)).filter(pid => pid && accessibleProject(user, pid))));
    const fallbackPid = payload.projectId && payload.projectId !== 'auto' && accessibleProject(user, payload.projectId) ? payload.projectId : '';
    const finalProjectIds = validProgIds.length ? validProgIds : (fallbackPid ? [fallbackPid] : []);
    const primaryProjectId = finalProjectIds[0] || '';
    const log = Object.assign(cleanItem('daily_logs', { date: payload.date, project_id: primaryProjectId, project_ids: finalProjectIds, content: payload.content, hours: payload.hours, summary: result, applied: true }, user), { id: id('log'), workspace_id: wsId, created_at: now(), idempotency_key: idem });
    db.daily_logs.unshift(log); addAudit(user, 'apply_ai_daily', 'daily_log', log.id, { taskUpdates: result.taskUpdates || [], progress: result.progress || [] }); await persist();
    return json(res, 201, { ok: true, log: clone(log) });
  }

  if (pathname === '/api/settings/ai' && method === 'GET') return json(res, 200, { ai: publicAIConfig() });
  if (pathname === '/api/settings/ai' && method === 'PATCH') {
    if (!roleIsPI(user)) return error(res, 403, '只有 PI 可以修改 AI 设置', 'forbidden');
    for (const key of ['provider', 'baseUrl', 'model', 'chatPath']) if (body[key] !== undefined) db.settings.ai[key] = safeText(body[key], 300);
    if (body.reasoningEffort !== undefined) db.settings.ai.reasoningEffort = ['low', 'medium', 'high', 'xhigh'].includes(body.reasoningEffort) ? body.reasoningEffort : '';
    addAudit(user, 'update', 'settings', 'ai', { fields: Object.keys(body).filter(k => k !== 'apiKey') }); await persist(); return json(res, 200, { ai: publicAIConfig() });
  }
  if (pathname === '/api/billing/plans' && method === 'GET') return json(res, 200, { plans: plans() });
  if (pathname === '/api/billing/subscription' && method === 'GET') { const workspace = activeWorkspace(user); return json(res, 200, { subscription: { plan: workspace.plan, status: workspace.subscription_status, provider: null } }); }
  if (pathname === '/api/billing/checkout' && method === 'POST') return error(res, 501, '支付服务尚未配置，已预留月付和年付接口', 'billing_not_configured');
  if (pathname === '/api/notifications/preferences' && method === 'GET') {
    const pref = db.notification_preferences.find(x => x.user_id === user.id) || { user_id: user.id, evening_report: true, morning_tasks: true, overdue_tasks: true, timezone: activeWorkspace(user).timezone };
    return json(res, 200, { preferences: pref });
  }
  if (pathname === '/api/notifications/preferences' && method === 'PATCH') {
    let pref = db.notification_preferences.find(x => x.user_id === user.id);
    if (!pref) { pref = { id: id('pref'), user_id: user.id }; db.notification_preferences.push(pref); }
    for (const key of ['evening_report', 'morning_tasks', 'overdue_tasks', 'timezone']) if (body[key] !== undefined) pref[key] = key === 'timezone' ? safeText(body[key], 80) : bool(body[key]);
    await persist(); return json(res, 200, { preferences: pref });
  }
  if (pathname === '/api/notifications/subscriptions' && method === 'POST') {
    const subscription = body.subscription || body; if (!subscription || typeof subscription !== 'object') return error(res, 400, '通知订阅格式不正确', 'invalid_subscription');
    const existing = db.notification_subscriptions.find(x => x.user_id === user.id && x.endpoint === subscription.endpoint);
    if (existing) existing.subscription = subscription; else db.notification_subscriptions.push({ id: id('push'), user_id: user.id, endpoint: subscription.endpoint || '', subscription, created_at: now() });
    await persist(); return json(res, 201, { ok: true });
  }

  // --- Integrated Lab Wall (吐槽墙) ---
  if (pathname === '/api/wall' && method === 'GET') {
    const wsId = activeWorkspace(user).id;
    const posts = (db.wall_posts || []).filter(p => p.workspace_id === wsId).map(p => publicWallPost(p, user));
    return json(res, 200, { posts });
  }
  if (pathname === '/api/wall' && method === 'POST') {
    const wsId = activeWorkspace(user).id;
    const content = safeText(body.content, 2000);
    if (!content) return error(res, 400, '请填写吐槽内容', 'invalid_wall_post');
    const anonymous = body.anonymous !== false && body.anonymous !== 'false';
    const alias = safeText(body.alias, 30) || (anonymous ? WALL_ALIASES[Math.floor(Math.random() * WALL_ALIASES.length)] : '');
    const post = {
      id: id('wal'), workspace_id: wsId, content, mood: normalizeWallMood(body.mood),
      anonymous, alias, author_id: user.id, author_name: user.name,
      legacy_reactions: {}, reaction_users: {}, comments: [], created_at: now()
    };
    db.wall_posts.unshift(post);
    addAudit(user, 'create', 'wall_post', post.id, { anonymous });
    await persist();
    return json(res, 201, { ok: true, post: publicWallPost(post, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'wall' && parts.length === 4 && parts[3] === 'react' && method === 'POST') {
    const wsId = activeWorkspace(user).id;
    const post = (db.wall_posts || []).find(p => p.id === parts[2] && p.workspace_id === wsId);
    if (!post) return error(res, 404, '动态不存在', 'not_found');
    const emoji = safeText(body.emoji, 20);
    if (!WALL_EMOJIS.includes(emoji)) return error(res, 400, '不支持的表情类型', 'invalid_emoji');
    if (!post.reaction_users) post.reaction_users = {};
    if (!Array.isArray(post.reaction_users[emoji])) post.reaction_users[emoji] = [];
    const idx = post.reaction_users[emoji].indexOf(user.id);
    if (idx >= 0) post.reaction_users[emoji].splice(idx, 1);
    else post.reaction_users[emoji].push(user.id);
    await persist();
    return json(res, 200, { ok: true, post: publicWallPost(post, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'wall' && parts.length === 4 && parts[3] === 'comment' && method === 'POST') {
    const wsId = activeWorkspace(user).id;
    const post = (db.wall_posts || []).find(p => p.id === parts[2] && p.workspace_id === wsId);
    if (!post) return error(res, 404, '动态不存在', 'not_found');
    const content = safeText(body.content, 1000);
    if (!content) return error(res, 400, '请填写评论内容', 'invalid_comment');
    const anonymous = body.anonymous !== false && body.anonymous !== 'false';
    const alias = safeText(body.alias, 30) || (anonymous ? WALL_ALIASES[Math.floor(Math.random() * WALL_ALIASES.length)] : '');
    if (!Array.isArray(post.comments)) post.comments = [];
    if (body.reply_to && !post.comments.some(c => c.id === body.reply_to)) return error(res, 400, '回复的评论已不存在', 'invalid_reply');
    const c = { id: id('wcm'), content, reply_to: body.reply_to || null, anonymous, alias, author_id: user.id, author_name: user.name, created_at: now() };
    post.comments.push(c);
    await persist();
    return json(res, 201, { ok: true, post: publicWallPost(post, user), comment: { id: c.id, content: c.content, anonymous: c.anonymous, display_name: c.anonymous ? c.alias : c.author_name, created_at: c.created_at, can_delete: true } });
  }
  if (parts[0] === 'api' && parts[1] === 'wall' && parts.length === 3 && (method === 'PATCH' || method === 'PUT')) {
    const wsId = activeWorkspace(user).id;
    const post = (db.wall_posts || []).find(p => p.id === parts[2] && p.workspace_id === wsId);
    if (!post) return error(res, 404, '动态不存在', 'not_found');
    if (!isPi(user) && post.author_id !== user.id) return error(res, 403, '只有作者或 PI 可以编辑动态', 'forbidden');
    if (body.content !== undefined) {
      const c = safeText(body.content, 2000);
      if (!c) return error(res, 400, '吐槽内容不能为空', 'invalid_wall_post');
      post.content = c;
    }
    if (body.mood !== undefined) post.mood = normalizeWallMood(body.mood);
    if (post.anonymous && body.alias !== undefined) post.alias = safeText(body.alias, 30) || post.alias;
    post.edited_at = now();
    addAudit(user, 'update', 'wall_post', post.id, {}); await persist();
    return json(res, 200, { ok: true, post: publicWallPost(post, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'wall' && parts.length === 3 && method === 'DELETE') {
    const wsId = activeWorkspace(user).id;
    const idx = (db.wall_posts || []).findIndex(p => p.id === parts[2] && p.workspace_id === wsId);
    if (idx < 0) return error(res, 404, '动态不存在', 'not_found');
    if (!isPi(user) && db.wall_posts[idx].author_id !== user.id) return error(res, 403, '没有删除权限', 'forbidden');
    const removed = db.wall_posts.splice(idx, 1)[0];
    addAudit(user, 'delete', 'wall_post', removed.id, {});
    await persist();
    return json(res, 200, { ok: true });
  }
  if (parts[0] === 'api' && parts[1] === 'wall' && parts.length === 5 && parts[3] === 'comments' && method === 'DELETE') {
    const wsId = activeWorkspace(user).id;
    const post = (db.wall_posts || []).find(p => p.id === parts[2] && p.workspace_id === wsId);
    if (!post) return error(res, 404, '动态不存在', 'not_found');
    const cIdx = (post.comments || []).findIndex(c => c.id === parts[4]);
    if (cIdx < 0) return error(res, 404, '评论不存在', 'not_found');
    if (!isPi(user) && post.comments[cIdx].author_id !== user.id) return error(res, 403, '没有删除权限', 'forbidden');
    post.comments.splice(cIdx, 1);
    await persist();
    return json(res, 200, { ok: true });
  }

  // --- 1. 规章制度 (rules) ---
  if (pathname === '/api/rules' && method === 'GET') {
    const wsId = activeWorkspace(user).id;
    const totalMembers = (db.users || []).filter(u => u.workspace_id === wsId && u.status !== 'disabled').length;
    const list = (db.rules || []).filter(r => r.workspace_id === wsId).slice().sort((a, b) => {
      if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
      return String(b.updated_at || b.created_at).localeCompare(String(a.updated_at || a.created_at));
    });
    return json(res, 200, { rules: list.map(r => publicRule(r, user)), totalMembers, can_manage: canManageLab(user) });
  }
  if (pathname === '/api/rules' && method === 'POST') {
    if (!canManageLab(user)) return error(res, 403, '只有 PI 或管理员可以发布规章制度', 'forbidden');
    const title = safeText(body.title, 200), content = safeText(body.content, 40000);
    if (!title || !content) return error(res, 400, '请填写制度标题和正文', 'invalid_rule');
    const rule = {
      id: id('rul'), workspace_id: activeWorkspace(user).id, title,
      category: safeText(body.category, 60) || '通用制度', content,
      pinned: bool(body.pinned), must_read: body.must_read !== false && body.must_read !== 'false',
      version: safeText(body.version, 40) || 'v1.0', ack_user_ids: [user.id],
      attachment_name: safeText(body.attachment_name, 200), attachment_url: safeText(body.attachment_url, 500),
      created_by: user.id, author_name: user.name, created_at: now(), updated_at: now()
    };
    db.rules.unshift(rule); addAudit(user, 'create', 'rule', rule.id, {}); await persist();
    return json(res, 201, { ok: true, rule: publicRule(rule, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'rules' && parts.length === 4 && parts[3] === 'ack' && method === 'POST') {
    const rule = (db.rules || []).find(r => r.id === parts[2] && r.workspace_id === activeWorkspace(user).id);
    if (!rule) return error(res, 404, '规章制度不存在', 'not_found');
    if (!Array.isArray(rule.ack_user_ids)) rule.ack_user_ids = [];
    if (!rule.ack_user_ids.includes(user.id)) rule.ack_user_ids.push(user.id);
    await persist();
    return json(res, 200, { ok: true, rule: publicRule(rule, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'rules' && parts.length === 3 && (method === 'PATCH' || method === 'PUT')) {
    if (!canManageLab(user)) return error(res, 403, '只有 PI 或管理员可以修改规章制度', 'forbidden');
    const rule = (db.rules || []).find(r => r.id === parts[2] && r.workspace_id === activeWorkspace(user).id);
    if (!rule) return error(res, 404, '规章制度不存在', 'not_found');
    if (body.title !== undefined) rule.title = safeText(body.title, 200) || rule.title;
    if (body.category !== undefined) rule.category = safeText(body.category, 60) || rule.category;
    if (body.content !== undefined) rule.content = safeText(body.content, 40000) || rule.content;
    if (body.pinned !== undefined) rule.pinned = bool(body.pinned);
    if (body.must_read !== undefined) rule.must_read = bool(body.must_read);
    if (body.version !== undefined) rule.version = safeText(body.version, 40) || rule.version;
    rule.updated_at = now();
    addAudit(user, 'update', 'rule', rule.id, {}); await persist();
    return json(res, 200, { ok: true, rule: publicRule(rule, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'rules' && parts.length === 3 && method === 'DELETE') {
    if (!canManageLab(user)) return error(res, 403, '只有 PI 或管理员可以删除规章制度', 'forbidden');
    const idx = (db.rules || []).findIndex(r => r.id === parts[2] && r.workspace_id === activeWorkspace(user).id);
    if (idx < 0) return error(res, 404, '规章制度不存在', 'not_found');
    const removed = db.rules.splice(idx, 1)[0]; addAudit(user, 'delete', 'rule', removed.id, {}); await persist();
    return json(res, 200, { ok: true });
  }

  // --- 2. 公共知识库 (knowledge) ---
  if (pathname === '/api/knowledge' && method === 'GET') {
    const wsId = activeWorkspace(user).id;
    const all = (db.knowledge_posts || []).filter(k => k.workspace_id === wsId);
    const visible = canManageLab(user) ? all : all.filter(k => k.status === 'approved' || k.author_id === user.id);
    const pendingCount = canManageLab(user) ? all.filter(k => k.status === 'pending').length : 0;
    return json(res, 200, { posts: visible.map(k => publicKnowledge(k, user)), pendingCount, can_manage: canManageLab(user) });
  }
  if (pathname === '/api/knowledge' && method === 'POST') {
    const wsId = activeWorkspace(user).id;
    const title = safeText(body.title, 200), content = safeText(body.content, 50000);
    if (!title || !content) return error(res, 400, '请填写文章标题与正文', 'invalid_knowledge');
    const autoApproved = canManageLab(user);
    const links = (Array.isArray(body.links) ? body.links : []).slice(0, 10)
      .map(l => ({ label: safeText(l && l.label, 80) || safeText(l && l.url, 80), url: safeText(l && l.url, 500) }))
      .filter(l => /^https?:\/\//i.test(l.url));
    const post = {
      id: id('knw'), workspace_id: wsId, title, category: safeText(body.category, 60) || 'AI 与工具',
      tags: (Array.isArray(body.tags) ? body.tags : []).map(t => safeText(t, 40)).filter(Boolean).slice(0, 10),
      summary: safeText(body.summary, 600) || content.slice(0, 160), content, links,
      status: autoApproved ? 'approved' : 'pending',
      author_id: user.id, author_name: user.name,
      review_note: '', reviewed_by: autoApproved ? user.id : '', reviewed_at: autoApproved ? now() : null,
      liked_user_ids: [], comments: [], created_at: now(), updated_at: now()
    };
    db.knowledge_posts.unshift(post);
    if (!autoApproved) {
      const reviewers = db.users.filter(u => u.workspace_id === wsId && u.status !== 'disabled' && u.id !== user.id && canManageLab(u));
      const subject = '[知识库待审核] ' + user.name + ' 投稿：' + title.slice(0, 40);
      const msg = user.name + ' 向公共知识库提交了新文章「' + title + '」，请审核后发布。';
      for (const rv of reviewers) {
        const mItem = addMailItem(rv, { type: 'knowledge_review', title: subject, body: msg, from: user.name, knowledge_id: post.id });
        const mt = userMailTargets(rv);
        if (mt.length) {
          const r = await sendMail(mt, subject, msg + '\n\n请登录 https://work.pfjilab.org 审核。', '<p>' + esc(msg) + '</p><p><a href="https://work.pfjilab.org/#/knowledge">前往审核</a></p>');
          mItem.delivery_status = r.status;
        }
      }
    }
    addAudit(user, 'create', 'knowledge_post', post.id, { status: post.status }); await persist();
    return json(res, 201, { ok: true, post: publicKnowledge(post, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'knowledge' && parts.length === 4 && (parts[3] === 'approve' || parts[3] === 'reject') && method === 'POST') {
    const wsId = activeWorkspace(user).id;
    if (!canManageLab(user)) return error(res, 403, '只有 PI 或管理员可以审核知识库投稿', 'forbidden');
    const post = (db.knowledge_posts || []).find(k => k.id === parts[2] && k.workspace_id === wsId);
    if (!post) return error(res, 404, '文章不存在', 'not_found');
    const approve = parts[3] === 'approve';
    post.status = approve ? 'approved' : 'rejected';
    post.review_note = safeText(body.review_note, 600);
    post.reviewed_by = user.id; post.reviewed_at = now(); post.updated_at = now();
    const author = db.users.find(u => u.id === post.author_id);
    if (author && author.id !== user.id) {
      const subject = (approve ? '[知识库已发布] ' : '[知识库退回修改] ') + post.title.slice(0, 40);
      const msg = user.name + (approve ? ' 已审核通过你的知识库文章「' : ' 退回了你的知识库文章「') + post.title + '」' + (post.review_note ? ('，审核意见：' + post.review_note) : '');
      const mItem = addMailItem(author, { type: 'knowledge_review', title: subject, body: msg, from: user.name, knowledge_id: post.id });
      const mt = userMailTargets(author);
      if (mt.length) {
        const r = await sendMail(mt, subject, msg + '\n\n请登录 https://work.pfjilab.org 查看。', '<p>' + esc(msg) + '</p><p><a href="https://work.pfjilab.org/#/knowledge">查看知识库</a></p>');
        mItem.delivery_status = r.status;
      }
    }
    addAudit(user, approve ? 'approve' : 'reject', 'knowledge_post', post.id, {}); await persist();
    return json(res, 200, { ok: true, post: publicKnowledge(post, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'knowledge' && parts.length === 4 && parts[3] === 'like' && method === 'POST') {
    const post = (db.knowledge_posts || []).find(k => k.id === parts[2] && k.workspace_id === activeWorkspace(user).id);
    if (!post) return error(res, 404, '文章不存在', 'not_found');
    if (post.status !== 'approved' && !canManageLab(user) && post.author_id !== user.id) return error(res, 403, '无权限', 'forbidden');
    if (!Array.isArray(post.liked_user_ids)) post.liked_user_ids = [];
    const idx = post.liked_user_ids.indexOf(user.id);
    if (idx >= 0) post.liked_user_ids.splice(idx, 1); else post.liked_user_ids.push(user.id);
    await persist();
    return json(res, 200, { ok: true, post: publicKnowledge(post, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'knowledge' && parts.length === 4 && parts[3] === 'comment' && method === 'POST') {
    const post = (db.knowledge_posts || []).find(k => k.id === parts[2] && k.workspace_id === activeWorkspace(user).id);
    if (!post) return error(res, 404, '文章不存在', 'not_found');
    if (post.status !== 'approved') return error(res, 400, '仅已发布文章支持评论', 'invalid_status');
    const content = safeText(body.content, 1000);
    if (!content) return error(res, 400, '请填写评论内容', 'invalid_comment');
    if (!Array.isArray(post.comments)) post.comments = [];
    const c = { id: id('kcm'), user_id: user.id, author_name: user.name, content, created_at: now() };
    post.comments.push(c);
    if (post.author_id !== user.id) {
      const author = db.users.find(u => u.id === post.author_id);
      if (author) addMailItem(author, { type: 'knowledge_review', title: '[知识库评论] ' + user.name + ' 评论了「' + post.title.slice(0, 30) + '」', body: content, from: user.name, knowledge_id: post.id });
    }
    await persist();
    return json(res, 201, { ok: true, post: publicKnowledge(post, user), comment: Object.assign({}, c, { can_delete: true }) });
  }
  if (parts[0] === 'api' && parts[1] === 'knowledge' && parts.length === 3 && (method === 'PATCH' || method === 'PUT')) {
    const wsId = activeWorkspace(user).id;
    const post = (db.knowledge_posts || []).find(k => k.id === parts[2] && k.workspace_id === wsId);
    if (!post) return error(res, 404, '文章不存在', 'not_found');
    if (!canManageLab(user) && post.author_id !== user.id) return error(res, 403, '没有修改权限', 'forbidden');
    if (body.title !== undefined) post.title = safeText(body.title, 200) || post.title;
    if (body.category !== undefined) post.category = safeText(body.category, 60) || post.category;
    if (body.tags !== undefined) post.tags = (Array.isArray(body.tags) ? body.tags : []).map(t => safeText(t, 40)).filter(Boolean).slice(0, 10);
    if (body.summary !== undefined) post.summary = safeText(body.summary, 600);
    if (body.content !== undefined) post.content = safeText(body.content, 50000) || post.content;
    if (body.links !== undefined) post.links = (Array.isArray(body.links) ? body.links : []).slice(0, 10).map(l => ({ label: safeText(l && l.label, 80) || safeText(l && l.url, 80), url: safeText(l && l.url, 500) })).filter(l => /^https?:\/\//i.test(l.url));
    if (!canManageLab(user) && post.status === 'rejected') {
      post.status = 'pending'; post.review_note = '';
      const reviewers = db.users.filter(u => u.workspace_id === wsId && u.status !== 'disabled' && u.id !== user.id && canManageLab(u));
      for (const rv of reviewers) addMailItem(rv, { type: 'knowledge_review', title: '[知识库重新投稿] ' + user.name + ' 修改并提交了「' + post.title.slice(0, 30) + '」', body: post.summary, from: user.name, knowledge_id: post.id });
    }
    post.updated_at = now();
    addAudit(user, 'update', 'knowledge_post', post.id, {}); await persist();
    return json(res, 200, { ok: true, post: publicKnowledge(post, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'knowledge' && parts.length === 3 && method === 'DELETE') {
    const idx = (db.knowledge_posts || []).findIndex(k => k.id === parts[2] && k.workspace_id === activeWorkspace(user).id);
    if (idx < 0) return error(res, 404, '文章不存在', 'not_found');
    if (!canManageLab(user) && db.knowledge_posts[idx].author_id !== user.id) return error(res, 403, '没有删除权限', 'forbidden');
    const removed = db.knowledge_posts.splice(idx, 1)[0]; addAudit(user, 'delete', 'knowledge_post', removed.id, {}); await persist();
    return json(res, 200, { ok: true });
  }

  // --- 3. 组会 PPT 保存 (meetings) ---
  if (pathname === '/api/meetings/upload' && method === 'POST') {
    const filename = attachmentFilename(req);
    const ext = path.extname(filename).toLowerCase();
    if (!filename || !SLIDE_TYPES[ext]) return error(res, 400, '仅支持 PDF / PPT / PPTX / KEY / ODP / ZIP 格式', 'unsupported_file_type');
    if (Number(req.headers['content-length'] || 0) > MAX_SLIDE_BYTES) return error(res, 413, '文件不能超过 95 MB', 'payload_too_large');
    await fsp.mkdir(SLIDES_DIR, { recursive: true });
    const storedName = crypto.randomUUID() + ext;
    const filePath = path.join(SLIDES_DIR, storedName);
    const size = await streamSlideUpload(req, filePath, MAX_SLIDE_BYTES);
    if (!size) { await fsp.unlink(filePath).catch(() => {}); return error(res, 400, '上传文件为空', 'empty_file'); }
    return json(res, 201, { ok: true, file: { stored_name: storedName, file_name: filename, file_size: size, mime_type: SLIDE_TYPES[ext] } });
  }
  if (pathname === '/api/meetings' && method === 'GET') {
    const wsId = activeWorkspace(user).id;
    const list = (db.meeting_slides || []).filter(m => m.workspace_id === wsId).slice().sort((a, b) => {
      const dCmp = String(b.meeting_date || '').localeCompare(String(a.meeting_date || ''));
      return dCmp !== 0 ? dCmp : String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
    return json(res, 200, { meetings: list.map(m => publicMeeting(m, user)) });
  }
  if (pathname === '/api/meetings' && method === 'POST') {
    const wsId = activeWorkspace(user).id;
    const title = safeText(body.title, 200);
    const storedName = path.basename(safeText(body.stored_name, 160));
    if (!title || !storedName) return error(res, 400, '请填写报告标题并上传 PPT 文件', 'invalid_meeting');
    const filePath = path.join(SLIDES_DIR, storedName);
    let stat;
    try { stat = await fsp.stat(filePath); } catch (_) { return error(res, 400, '上传文件不存在或已过期', 'file_missing'); }
    const presenterId = safeText(body.presenter_id, 100) || user.id;
    const presenter = db.users.find(u => u.id === presenterId && u.workspace_id === wsId);
    const ext = path.extname(storedName).toLowerCase();
    const meeting = {
      id: id('mtg'), workspace_id: wsId, title,
      meeting_date: safeText(body.meeting_date, 10) || now().slice(0, 10),
      session_type: safeText(body.session_type, 40) || '常规组会',
      presenter_id: presenter ? presenter.id : presenterId,
      presenter_name: safeText(body.presenter_name, 80) || (presenter ? presenter.name : user.name),
      tags: (Array.isArray(body.tags) ? body.tags : []).map(t => safeText(t, 40)).filter(Boolean).slice(0, 10),
      summary: safeText(body.summary, 4000),
      file_name: safeText(body.file_name, 180) || storedName,
      stored_name: storedName,
      file_size: Number(stat.size || body.file_size || 0),
      mime_type: SLIDE_TYPES[ext] || safeText(body.mime_type, 120) || 'application/octet-stream',
      uploaded_by: user.id, uploader_name: user.name,
      download_count: 0, created_at: now(), updated_at: now()
    };
    db.meeting_slides.unshift(meeting);
    addAudit(user, 'create', 'meeting_slide', meeting.id, { file_size: meeting.file_size }); await persist();
    return json(res, 201, { ok: true, meeting: publicMeeting(meeting, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'meetings' && parts.length === 4 && parts[3] === 'file' && method === 'GET') {
    const meeting = (db.meeting_slides || []).find(m => m.id === parts[2] && m.workspace_id === activeWorkspace(user).id);
    if (!meeting) return error(res, 404, '组会资料不存在', 'not_found');
    if (!canDownloadMeeting(user, meeting)) return error(res, 403, '无下载权限，请先向上传者或 PI 申请批准', 'forbidden');
    const file = path.join(SLIDES_DIR, path.basename(meeting.stored_name || ''));
    try {
      const stat = await fsp.stat(file);
      const inline = new URL(req.url, 'http://localhost').searchParams.get('inline') === '1' && path.extname(file).toLowerCase() === '.pdf';
      if (!inline) { meeting.download_count = (meeting.download_count || 0) + 1; await persist(); }
      const disp = (inline ? 'inline' : 'attachment') + "; filename*=UTF-8''" + encodeURIComponent(meeting.file_name || meeting.stored_name).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
      res.writeHead(200, {
        'Content-Type': meeting.mime_type || 'application/octet-stream',
        'Content-Length': stat.size,
        'Content-Disposition': disp,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff'
      });
      fs.createReadStream(file).pipe(res);
      return;
    } catch (_) { return error(res, 404, '文件不存在', 'not_found'); }
  }
  if (parts[0] === 'api' && parts[1] === 'meetings' && parts.length === 3 && (method === 'PATCH' || method === 'PUT')) {
    const wsId = activeWorkspace(user).id;
    const meeting = (db.meeting_slides || []).find(m => m.id === parts[2] && m.workspace_id === wsId);
    if (!meeting) return error(res, 404, '组会资料不存在', 'not_found');
    if (!canManageLab(user) && meeting.uploaded_by !== user.id) return error(res, 403, '没有修改权限', 'forbidden');
    if (body.title !== undefined) meeting.title = safeText(body.title, 200) || meeting.title;
    if (body.meeting_date !== undefined) meeting.meeting_date = safeText(body.meeting_date, 10) || meeting.meeting_date;
    if (body.session_type !== undefined) meeting.session_type = safeText(body.session_type, 40) || meeting.session_type;
    if (body.summary !== undefined) meeting.summary = safeText(body.summary, 4000);
    if (body.tags !== undefined) meeting.tags = (Array.isArray(body.tags) ? body.tags : []).map(t => safeText(t, 40)).filter(Boolean).slice(0, 10);
    if (body.presenter_id !== undefined) {
      const p = db.users.find(u => u.id === body.presenter_id && u.workspace_id === wsId);
      if (p) { meeting.presenter_id = p.id; meeting.presenter_name = p.name; }
    }
    meeting.updated_at = now(); addAudit(user, 'update', 'meeting_slide', meeting.id, {}); await persist();
    return json(res, 200, { ok: true, meeting: publicMeeting(meeting, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'meetings' && parts.length === 3 && method === 'DELETE') {
    const idx = (db.meeting_slides || []).findIndex(m => m.id === parts[2] && m.workspace_id === activeWorkspace(user).id);
    if (idx < 0) return error(res, 404, '组会资料不存在', 'not_found');
    if (!canManageLab(user) && db.meeting_slides[idx].uploaded_by !== user.id) return error(res, 403, '没有删除权限', 'forbidden');
    const removed = db.meeting_slides.splice(idx, 1)[0]; addAudit(user, 'delete', 'meeting_slide', removed.id, {}); await persist();
    await fsp.unlink(path.join(SLIDES_DIR, path.basename(removed.stored_name || ''))).catch(() => {});
    return json(res, 200, { ok: true });
  }

  // --- 3b. 组会 PPT 权限申请与审批 (meeting-requests) ---
  if (pathname === '/api/meeting-requests' && method === 'GET') {
    return json(res, 200, { requests: userMeetingRequests(user), pendingApprovalsCount: pendingMeetingApprovalsCount(user) });
  }
  if (parts[0] === 'api' && parts[1] === 'meetings' && parts.length === 4 && parts[3] === 'request' && method === 'POST') {
    const wsId = activeWorkspace(user).id;
    const meeting = (db.meeting_slides || []).find(m => m.id === parts[2] && m.workspace_id === wsId);
    if (!meeting) return error(res, 404, '组会资料不存在', 'not_found');
    if (canDownloadMeeting(user, meeting)) return error(res, 400, '你已有该组会 PPT 的下载权限', 'already_approved');
    const existing = (db.meeting_requests || []).find(r => r.workspace_id === wsId && r.meeting_id === meeting.id && r.requester_id === user.id && r.status === 'pending');
    if (existing) return json(res, 200, { ok: true, request: sanitizeMeetingRequest(existing), duplicate: true });
    const ownerId = meeting.uploaded_by || '';
    const targets = db.users.filter(u => u.workspace_id === wsId && u.status !== 'disabled' && u.id !== user.id && (u.role === 'pi' || u.id === ownerId));
    const approver_tokens = {};
    for (const t of targets) approver_tokens[t.id] = crypto.randomBytes(24).toString('hex');
    const reqObj = {
      id: id('mreq'), workspace_id: wsId, meeting_id: meeting.id, meeting_title: meeting.title || '',
      file_name: meeting.file_name || '', requester_id: user.id, requester_name: user.name,
      owner_id: ownerId, reason: safeText(body.reason, 500), status: 'pending', note: '',
      approver_tokens, token_expires_at: new Date(Date.now() + 14 * 86400000).toISOString(),
      created_at: now(), updated_at: now(), last_reminded_at: null
    };
    db.meeting_requests.unshift(reqObj);
    const subject = '[PPT 下载申请] ' + user.name + ' 申请下载：' + (meeting.title || '').slice(0, 40);
    const msg = user.name + ' 申请下载组会 PPT「' + (meeting.title || '') + '」' + (reqObj.reason ? ('，说明：' + reqObj.reason) : '');
    for (const t of targets) {
      const mItem = addMailItem(t, { type: 'meeting_request', title: subject, body: msg, from: user.name, meeting_request_id: reqObj.id, meeting_id: meeting.id, requester_id: user.id });
      const mt = userMailTargets(t);
      if (mt.length) {
        const partsMail = buildApprovalEmailParts(approver_tokens[t.id], '组会 PPT 下载申请', meeting.title || meeting.file_name || '组会资料', user.name, reqObj.reason);
        const r = await sendMail(mt, subject, partsMail.text, partsMail.html);
        mItem.delivery_status = r.status;
      }
    }
    addAudit(user, 'request_meeting_download', 'meeting_slide', meeting.id, { request_id: reqObj.id });
    await persist();
    return json(res, 201, { ok: true, request: sanitizeMeetingRequest(reqObj) });
  }
  if (parts[0] === 'api' && ((parts[1] === 'meeting-requests' && parts.length === 4 && parts[3] === 'remind') || (parts[1] === 'meetings' && parts.length === 4 && parts[3] === 'remind')) && method === 'POST') {
    const wsId = activeWorkspace(user).id;
    const reqObj = parts[1] === 'meeting-requests'
      ? (db.meeting_requests || []).find(r => r.id === parts[2] && r.workspace_id === wsId)
      : (db.meeting_requests || []).find(r => r.meeting_id === parts[2] && r.requester_id === user.id && r.workspace_id === wsId && r.status === 'pending');
    if (!reqObj) return error(res, 404, '未找到待审批的下载申请', 'not_found');
    if (reqObj.requester_id !== user.id) return error(res, 403, '只能催办自己的下载申请', 'forbidden');
    if (reqObj.status !== 'pending') return error(res, 400, '该申请已处理，无需催办', 'invalid_status');
    reqObj.last_reminded_at = now(); reqObj.updated_at = now();
    if (!reqObj.approver_tokens) reqObj.approver_tokens = {};
    const targets = db.users.filter(u => u.workspace_id === wsId && u.status !== 'disabled' && u.id !== user.id && (u.role === 'pi' || u.id === reqObj.owner_id));
    let firstNudge = null;
    for (const t of targets) {
      if (!reqObj.approver_tokens[t.id]) reqObj.approver_tokens[t.id] = crypto.randomBytes(24).toString('hex');
      const nudgeMsg = '请审批我的组会 PPT 下载申请：「' + (reqObj.meeting_title || '') + '」' + (reqObj.reason ? ('（' + reqObj.reason + '）') : '');
      const nudge = {
        id: id('nud'), workspace_id: wsId, created_by: user.id, created_at: now(),
        recipient_id: t.id, task_id: '', project_id: '', message: nudgeMsg,
        due_date: '', priority: '高', status: 'open', channels: ['in_app', 'email'],
        meeting_request_id: reqObj.id, meeting_id: reqObj.meeting_id, meeting_title: reqObj.meeting_title || '',
        delivery: { in_app: 'queued', email: 'off', sms: 'off' }
      };
      const subject = '[催办审批] ' + user.name + ' 催办 PPT 下载权限：' + (reqObj.meeting_title || '').slice(0, 40);
      const mItem = addMailItem(t, { type: 'nudge', title: subject, body: nudgeMsg, from: user.name, nudge_id: nudge.id, meeting_request_id: reqObj.id, meeting_id: reqObj.meeting_id, priority: '高' });
      const mt = userMailTargets(t);
      if (mt.length) {
        const partsMail = buildApprovalEmailParts(reqObj.approver_tokens[t.id], '催办审批：组会 PPT 下载申请', reqObj.meeting_title || reqObj.file_name || '组会资料', user.name, reqObj.reason);
        const r = await sendMail(mt, subject, partsMail.text + '\npfj-nudge:' + nudge.id, partsMail.html + '<p style="color:#fff;font-size:1px">pfj-nudge:' + nudge.id + '</p>');
        nudge.delivery.email = r.status; mItem.delivery_status = r.status; if (r.error) nudge.delivery.email_error = r.error;
      }
      db.nudges.unshift(nudge);
      if (!firstNudge) firstNudge = nudge;
    }
    addAudit(user, 'remind_meeting_download', 'meeting_request', reqObj.id, {});
    await persist();
    return json(res, 200, { ok: true, request: sanitizeMeetingRequest(reqObj), nudge: firstNudge });
  }
  if (parts[0] === 'api' && parts[1] === 'meeting-requests' && parts.length === 4 && (parts[3] === 'approve' || parts[3] === 'reject') && method === 'POST') {
    const wsId = activeWorkspace(user).id;
    const reqObj = (db.meeting_requests || []).find(r => r.id === parts[2] && r.workspace_id === wsId);
    if (!reqObj) return error(res, 404, '下载申请不存在', 'not_found');
    if (!isPi(user) && reqObj.owner_id !== user.id) return error(res, 403, '只有上传者或 PI 可以审批', 'forbidden');
    const approve = parts[3] === 'approve';
    reqObj.status = approve ? 'approved' : 'rejected';
    reqObj.note = safeText(body.note, 500);
    reqObj.reviewed_by = user.id; reqObj.approved_by = user.name; reqObj.approved_via = 'web';
    reqObj.reviewed_at = now(); reqObj.updated_at = now();
    const meeting = (db.meeting_slides || []).find(m => m.id === reqObj.meeting_id && m.workspace_id === wsId);
    if (approve && meeting) {
      if (!Array.isArray(meeting.approved_user_ids)) meeting.approved_user_ids = [];
      if (!meeting.approved_user_ids.includes(reqObj.requester_id)) meeting.approved_user_ids.push(reqObj.requester_id);
      meeting.updated_at = now();
    }
    db.nudges.forEach(n => {
      if (n.meeting_request_id === reqObj.id && n.status === 'open') { n.status = approve ? 'done' : 'dismissed'; n.updated_at = now(); }
    });
    const requester = db.users.find(u => u.id === reqObj.requester_id);
    if (requester) {
      const subject = (approve ? '[已批准] ' : '[未批准] ') + '组会 PPT 下载申请：' + (reqObj.meeting_title || '');
      const msg = user.name + (approve ? ' 已批准你下载组会 PPT「' : ' 未批准你下载组会 PPT「') + (reqObj.meeting_title || '') + '」' + (reqObj.note ? ('，备注：' + reqObj.note) : '');
      const mItem = addMailItem(requester, { type: 'meeting_request', title: subject, body: msg, from: user.name, meeting_request_id: reqObj.id, meeting_id: reqObj.meeting_id });
      const mt = userMailTargets(requester);
      if (mt.length) {
        const r = await sendMail(mt, subject, msg + '\n\n请登录 https://work.pfjilab.org/#/meetings 查看。', '<p>' + esc(msg) + '</p><p><a href="https://work.pfjilab.org/#/meetings">前往组会 PPT</a></p>');
        mItem.delivery_status = r.status;
      }
    }
    addAudit(user, approve ? 'approve_meeting_download' : 'reject_meeting_download', 'meeting_request', reqObj.id, {});
    await persist();
    return json(res, 200, { ok: true, request: sanitizeMeetingRequest(reqObj) });
  }
  if (parts[0] === 'api' && parts[1] === 'meetings' && parts.length === 4 && parts[3] === 'revoke' && method === 'POST') {
    const wsId = activeWorkspace(user).id;
    const meeting = (db.meeting_slides || []).find(m => m.id === parts[2] && m.workspace_id === wsId);
    if (!meeting) return error(res, 404, '组会资料不存在', 'not_found');
    if (!canManageMeeting(user, meeting)) return error(res, 403, '只有上传者或 PI 可以撤销授权', 'forbidden');
    const targetId = safeText(body.userId || body.user_id, 100);
    meeting.approved_user_ids = (Array.isArray(meeting.approved_user_ids) ? meeting.approved_user_ids : []).filter(id => id !== targetId);
    meeting.updated_at = now();
    addAudit(user, 'revoke_meeting_download', 'meeting_slide', meeting.id, { target_user_id: targetId });
    await persist();
    return json(res, 200, { ok: true, meeting: publicMeeting(meeting, user) });
  }

  // --- 4. 灵感墙 (ideas) ---
  // --- EndNote Batch Import (POST /api/papers/batch) ---
  if (pathname === '/api/papers/batch' && method === 'POST') {
    const wsId = activeWorkspace(user).id;
    if (!Array.isArray(body.items)) return error(res, 400, '请提供文献条目数组 items', 'invalid_batch');
    if (body.items.length > 500) return error(res, 400, '单次最多导入 500 篇文献', 'batch_too_large');
    const existing = (db.papers || []).filter(p => p.workspace_id === wsId);
    const seenDois = new Set(existing.map(p => safeText(p.doi, 160).toLowerCase()).filter(Boolean));
    const seenTitles = new Set(existing.map(p => safeText(p.title, 300).toLowerCase()).filter(Boolean));
    const created = [];
    let skippedCount = 0;
    for (const raw of body.items) {
      if (!raw || typeof raw !== 'object') { skippedCount++; continue; }
      const title = safeText(raw.title, 300);
      if (!title) { skippedCount++; continue; }
      const doi = safeText(raw.doi, 160);
      const doiKey = doi.toLowerCase();
      const titleKey = title.toLowerCase();
      if ((doiKey && seenDois.has(doiKey)) || seenTitles.has(titleKey)) { skippedCount++; continue; }
      if (doiKey) seenDois.add(doiKey);
      seenTitles.add(titleKey);
      const paper = {
        id: id('pap'), workspace_id: wsId, title,
        authors: safeText(raw.authors, 400),
        venue: safeText(raw.venue, 200),
        year: safeText(raw.year, 20),
        doi,
        abstract: safeText(raw.abstract, 4000),
        tags: (Array.isArray(raw.tags) ? raw.tags : []).map(t => safeText(t, 40)).filter(Boolean).slice(0, 10),
        url: safeText(raw.url, 500),
        read_state: ['unread', 'reading', 'done'].includes(raw.status) ? raw.status : (['unread', 'reading', 'done'].includes(raw.read_state) ? raw.read_state : 'unread'),
        created_by: user.id, owner_id: user.id, created_at: now(), updated_at: now()
      };
      db.papers.unshift(paper);
      created.push(publicRow('papers', paper, user));
    }
    addAudit(user, 'batch_import', 'papers', '', { importedCount: created.length, skippedCount });
    await persist();
    return json(res, 201, { ok: true, importedCount: created.length, skippedCount, items: created });
  }

  if (pathname === '/api/ideas' && method === 'GET') {
    const wsId = activeWorkspace(user).id;
    const list = (db.ideas || []).filter(i => i.workspace_id === wsId);
    return json(res, 200, { ideas: list.map(i => publicIdea(i, user)) });
  }
  if (pathname === '/api/ideas' && method === 'POST') {
    const title = safeText(body.title, 200), content = safeText(body.content, 10000);
    if (!title || !content) return error(res, 400, '请填写灵感标题与内容', 'invalid_idea');
    const status = ['seed', 'discussing', 'testing', 'launched'].includes(body.status) ? body.status : 'seed';
    const idea = {
      id: id('ida'), workspace_id: activeWorkspace(user).id, title, content,
      domain: safeText(body.domain, 60) || '空间多组学',
      tags: (Array.isArray(body.tags) ? body.tags : []).map(t => safeText(t, 40)).filter(Boolean).slice(0, 10),
      status, author_id: user.id, author_name: user.name,
      upvoted_user_ids: [], comments: [], created_at: now(), updated_at: now()
    };
    db.ideas.unshift(idea); addAudit(user, 'create', 'idea', idea.id, {}); await persist();
    return json(res, 201, { ok: true, idea: publicIdea(idea, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'ideas' && parts.length === 4 && parts[3] === 'upvote' && method === 'POST') {
    const idea = (db.ideas || []).find(i => i.id === parts[2] && i.workspace_id === activeWorkspace(user).id);
    if (!idea) return error(res, 404, '灵感不存在', 'not_found');
    if (!Array.isArray(idea.upvoted_user_ids)) idea.upvoted_user_ids = [];
    const idx = idea.upvoted_user_ids.indexOf(user.id);
    if (idx >= 0) idea.upvoted_user_ids.splice(idx, 1); else idea.upvoted_user_ids.push(user.id);
    await persist();
    return json(res, 200, { ok: true, idea: publicIdea(idea, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'ideas' && parts.length === 4 && parts[3] === 'comment' && method === 'POST') {
    const idea = (db.ideas || []).find(i => i.id === parts[2] && i.workspace_id === activeWorkspace(user).id);
    if (!idea) return error(res, 404, '灵感不存在', 'not_found');
    const content = safeText(body.content, 2000);
    if (!content) return error(res, 400, '请填写讨论内容', 'invalid_comment');
    if (!Array.isArray(idea.comments)) idea.comments = [];
    const c = { id: id('icm'), user_id: user.id, author_name: user.name, content, created_at: now() };
    idea.comments.push(c); idea.updated_at = now();
    if (idea.author_id !== user.id) {
      const author = db.users.find(u => u.id === idea.author_id);
      if (author) addMailItem(author, { type: 'idea_comment', title: '[灵感讨论] ' + user.name + ' 回复了「' + idea.title.slice(0, 30) + '」', body: content, from: user.name, idea_id: idea.id });
    }
    await persist();
    return json(res, 201, { ok: true, idea: publicIdea(idea, user), comment: Object.assign({}, c, { can_delete: true }) });
  }
  if (parts[0] === 'api' && parts[1] === 'ideas' && parts.length === 5 && parts[3] === 'comments' && method === 'DELETE') {
    const idea = (db.ideas || []).find(i => i.id === parts[2] && i.workspace_id === activeWorkspace(user).id);
    if (!idea) return error(res, 404, '灵感不存在', 'not_found');
    const cIdx = (idea.comments || []).findIndex(c => c.id === parts[4]);
    if (cIdx < 0) return error(res, 404, '评论不存在', 'not_found');
    if (!canManageLab(user) && idea.comments[cIdx].user_id !== user.id) return error(res, 403, '没有删除权限', 'forbidden');
    idea.comments.splice(cIdx, 1); await persist();
    return json(res, 200, { ok: true });
  }
  if (parts[0] === 'api' && parts[1] === 'ideas' && parts.length === 3 && (method === 'PATCH' || method === 'PUT')) {
    const idea = (db.ideas || []).find(i => i.id === parts[2] && i.workspace_id === activeWorkspace(user).id);
    if (!idea) return error(res, 404, '灵感不存在', 'not_found');
    if (!canManageLab(user) && idea.author_id !== user.id) return error(res, 403, '没有修改权限', 'forbidden');
    if (body.title !== undefined) idea.title = safeText(body.title, 200) || idea.title;
    if (body.content !== undefined) idea.content = safeText(body.content, 10000) || idea.content;
    if (body.domain !== undefined) idea.domain = safeText(body.domain, 60) || idea.domain;
    if (body.tags !== undefined) idea.tags = (Array.isArray(body.tags) ? body.tags : []).map(t => safeText(t, 40)).filter(Boolean).slice(0, 10);
    if (body.status !== undefined && ['seed', 'discussing', 'testing', 'launched'].includes(body.status)) idea.status = body.status;
    idea.updated_at = now(); addAudit(user, 'update', 'idea', idea.id, {}); await persist();
    return json(res, 200, { ok: true, idea: publicIdea(idea, user) });
  }
  if (parts[0] === 'api' && parts[1] === 'ideas' && parts.length === 3 && method === 'DELETE') {
    const idx = (db.ideas || []).findIndex(i => i.id === parts[2] && i.workspace_id === activeWorkspace(user).id);
    if (idx < 0) return error(res, 404, '灵感不存在', 'not_found');
    if (!canManageLab(user) && db.ideas[idx].author_id !== user.id) return error(res, 403, '没有删除权限', 'forbidden');
    const removed = db.ideas.splice(idx, 1)[0]; addAudit(user, 'delete', 'idea', removed.id, {}); await persist();
    return json(res, 200, { ok: true });
  }

  if (parts[0] === 'api' && COLLECTION_ALIASES[parts[1]]) parts[1] = COLLECTION_ALIASES[parts[1]];
  const collection = parts[1];
  if (!COLLECTIONS.has(collection)) return error(res, 404, '接口不存在', 'not_found');
  if (method === 'GET' && parts.length === 2) {
    let rows = workspaceRows(collection, user).filter(row => canReadRow(user, collection, row));
    // Filter wall posts only by fields visible to group members.
    for (const [key, value] of new URL(req.url, 'http://localhost').searchParams.entries()) {
      if (key === 'limit') continue;
      if (collection === 'wall_posts' && !['id', 'category', 'color'].includes(key)) return json(res, 200, { items: [] });
      rows = rows.filter(row => String(row[key] || '') === value);
    }
    const limit = Math.min(500, Math.max(1, Number(new URL(req.url, 'http://localhost').searchParams.get('limit') || 500)));
    return json(res, 200, { items: rows.slice(0, limit).map(row => publicRow(collection, row, user)) });
  }
  if (method === 'GET' && parts.length === 3) {
    const row = db[collection].find(item => item.id === parts[2] && item.workspace_id === activeWorkspace(user).id);
    if (!row || !canReadRow(user, collection, row)) return error(res, 404, '记录不存在', 'not_found');
    return json(res, 200, { item: publicRow(collection, row, user) });
  }
  if (method === 'POST' && parts.length === 2) {
    const item = cleanItem(collection, body, user); item.id = id(collection.slice(0, 3)); item.workspace_id = activeWorkspace(user).id; item.created_by = user.id; item.created_at = now();
    if (collection === 'experiments') {
      if (!item.title) return error(res, 400, '请填写实验记录名称', 'invalid_experiment');
      const refError = experimentReferenceError(item, user);
      if (refError) return error(res, 400, refError, 'invalid_reference');
      item.attachments = [];
    }
    if (collection === 'projects') {
      if (!roleIsPI(user) && item.lead_id && item.lead_id !== user.id) return error(res, 403, '成员只能创建自己的课题/项目', 'forbidden');
      if (!item.lead_id || !roleIsPI(user)) item.lead_id = user.id;
      const lead = db.users.find(row => row.id === item.lead_id && row.workspace_id === item.workspace_id && row.status !== 'disabled');
      if (!lead) return error(res, 400, '请选择同一课题组内的有效项目负责人', 'invalid_lead');
    }
    if (collection === 'tasks') {
      if (!roleIsPI(user) && item.assignee_id && item.assignee_id !== user.id) return error(res, 403, '成员只能为自己的项目创建任务', 'forbidden');
      if (!item.assignee_id || !roleIsPI(user)) item.assignee_id = user.id;
    }
    if (collection === 'daily_logs') item.author_id = user.id;
    if (collection === 'papers') {
      if (!item.title) return error(res, 400, '请填写文献标题', 'invalid_paper');
      item.owner_id = user.id; item.category = item.category || '其他'; item.attachments = [];
    }
    if (collection === 'protocols') {
      if (!item.title) return error(res, 400, '请填写 Protocol 标题', 'invalid_protocol');
      item.owner_id = user.id;
      item.status = item.status || 'active';
      item.version = Number(item.version || 1);
      item.attachments = [];
    }
    if (collection === 'wall_posts') {
      if (!item.content) return error(res, 400, '请写下墙贴内容', 'invalid_wall_post');
      item.reactions = {};
    }
    if (collection === 'nudges') {
      const recipient = db.users.find(row => row.id === item.recipient_id && row.workspace_id === item.workspace_id && row.status !== 'disabled');
      if (!recipient) return error(res, 400, '请选择同一课题组内的有效成员', 'invalid_recipient');
      if (recipient.id === user.id) return error(res, 400, '催办对象不能是自己', 'invalid_recipient');
      if (!item.message) return error(res, 400, '请填写催办内容', 'invalid_nudge');
      const refError = referenceError(collection, item, user, true);
      if (refError) return error(res, 400, refError, 'invalid_reference');
      item.status = 'open';
      item.channels = Array.from(new Set(['in_app'].concat(item.channels || [])));
      item.delivery = { in_app: 'queued', email: 'off', sms: item.channels.includes('sms') ? 'not_configured' : 'off' };
      const subject = '[催办] ' + (user.name || '') + ' 提醒你：' + item.message.slice(0, 40);
      const lines = [user.name + ' 在课题组工作台向你发送了催办：', '', item.message, item.due_date ? '截止日期：' + item.due_date : '', '优先级：' + (item.priority || '中'), '', '请登录 https://work.pfjilab.org 查看。', 'pfj-nudge:' + item.id].filter((x, i) => x !== '' || i < 3);
      const mailItem = addMailItem(recipient, { type: 'nudge', title: subject, body: item.message, from: user.name, nudge_id: item.id, due_date: item.due_date || '', priority: item.priority || '中' });
      if (recipient.email_notify_enabled !== false) {
        const r = await sendMail([recipient.lab_email, recipient.personal_email], subject, lines.join('\n'),
          '<p><b>' + esc(user.name) + '</b> 在课题组工作台向你发送了催办：</p><blockquote>' + esc(item.message) + '</blockquote><p>' + (item.due_date ? '截止日期：' + esc(item.due_date) + '<br>' : '') + '优先级：' + esc(item.priority || '中') + '</p><p><a href="https://work.pfjilab.org">打开工作台</a></p><p style="color:#fff;font-size:1px">pfj-nudge:' + item.id + '</p>');
        item.delivery.email = r.status; mailItem.delivery_status = r.status; if (r.error) item.delivery.email_error = r.error;
        if (!item.channels.includes('email')) item.channels.push('email');
      }
    }
    if (['tasks', 'papers', 'events', 'analyses', 'daily_logs', 'experiments', 'nudges'].includes(collection)) {
      const refError = referenceError(collection, item, user);
      if (refError) return error(res, 400, refError, 'invalid_reference');
    }
    db[collection].unshift(item); addAudit(user, 'create', collection, item.id, {}); await persist(); return json(res, 201, { item: publicRow(collection, item, user) });
  }
  if ((method === 'PATCH' || method === 'PUT') && parts.length === 3) {
    const item = db[collection].find(row => row.id === parts[2] && row.workspace_id === activeWorkspace(user).id);
    if (!item) return error(res, 404, '记录不存在', 'not_found');
    if (!canWriteRow(user, collection, item)) return error(res, 403, '没有修改权限', 'forbidden');
    const patch = cleanItem(collection, body, user, true);
    if (collection === 'wall_posts') {
      if ((item.created_by || item.author_id) !== user.id) return error(res, 403, '仅作者可以编辑纸条', 'forbidden');
      if (body.anonymous !== undefined && body.anonymous !== item.anonymous) return error(res, 400, '发布后不能改变署名方式', 'invalid_wall_post');
      if (!patch.content || typeof body.content !== 'string' || body.content.trim().length > 2000) return error(res, 400, '纸条内容须为 1 至 2000 字', 'invalid_wall_post');
      patch.edited_at = now();
    }
    if (collection === 'projects' && !roleIsPI(user) && patch.lead_id !== undefined && patch.lead_id !== item.lead_id) return error(res, 403, '只有 PI 可以调整项目负责人', 'forbidden');
    if (collection === 'projects' && roleIsPI(user) && patch.lead_id !== undefined && !db.users.some(row => row.id === patch.lead_id && row.workspace_id === item.workspace_id && row.status !== 'disabled')) return error(res, 400, '请选择同一课题组内的有效项目负责人', 'invalid_lead');
    if (collection === 'tasks' && !roleIsPI(user) && patch.assignee_id !== undefined && patch.assignee_id !== user.id) return error(res, 403, '成员只能调整自己项目中的任务', 'forbidden');
    if (collection === 'experiments') {
      const candidate = Object.assign({}, item, patch);
      if (!candidate.title) return error(res, 400, '请填写实验记录名称', 'invalid_experiment');
      const refError = experimentReferenceError(candidate, user);
      if (refError) return error(res, 400, refError, 'invalid_reference');
    }
    const referenceChanged = ['project_id', 'project_ids', 'task_id'].some(key => patch[key] !== undefined);
    if (referenceChanged && ['tasks', 'papers', 'events', 'analyses', 'daily_logs', 'experiments', 'nudges'].includes(collection)) {
      const refError = referenceError(collection, Object.assign({}, item, patch), user);
      if (refError) return error(res, 400, refError, 'invalid_reference');
    }
    if (collection === 'nudges' && !roleIsPI(user) && item.recipient_id === user.id) {
      const status = patch.status;
      for (const key of Object.keys(patch)) if (key !== 'status') delete patch[key];
      if (status === undefined) return error(res, 400, '只能更新收到的催办状态', 'invalid_nudge_update');
    }
    if (collection === 'nudges' && patch.recipient_id) {
      const recipient = db.users.find(row => row.id === patch.recipient_id && row.workspace_id === item.workspace_id && row.status !== 'disabled');
      if (!recipient) return error(res, 400, '请选择同一课题组内的有效成员', 'invalid_recipient');
    }
    Object.assign(item, patch, { updated_at: now() }); addAudit(user, 'update', collection, item.id, { fields: Object.keys(body) }); await persist(); return json(res, 200, { item: publicRow(collection, item, user) });
  }
  if (method === 'DELETE' && parts.length === 3) {
    const index = db[collection].findIndex(row => row.id === parts[2] && row.workspace_id === activeWorkspace(user).id);
    if (index < 0) return error(res, 404, '记录不存在', 'not_found');
    if (!canWriteRow(user, collection, db[collection][index])) return error(res, 403, '没有删除权限', 'forbidden');
    const removed = db[collection].splice(index, 1)[0]; addAudit(user, 'delete', collection, removed.id, {}); await persist();
    if (collection === 'papers') {
      db.paper_shares = db.paper_shares.filter(row => row.paper_id !== removed.id);
      await persist();
    }
    if (collection === 'protocols') {
      db.protocol_access_requests = db.protocol_access_requests.filter(row => row.protocol_id !== removed.id);
      await persist();
    }
    if (['experiments', 'papers', 'protocols'].includes(collection)) {
      for (const attachment of removed.attachments || []) await fsp.unlink(path.join(ATTACHMENT_DIR, path.basename(attachment.storage_key || ''))).catch(() => {});
    }
    return json(res, 200, { ok: true });
  }
  return error(res, 405, '不支持的请求方法', 'method_not_allowed');
}

function mime(file) {
  return { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' }[path.extname(file).toLowerCase()] || 'application/octet-stream';
}
function sendImage(req, res, image) {
  res.writeHead(200, {
    'Content-Type': image.type, 'Content-Length': image.data.length,
    'Cache-Control': 'private, no-store', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff'
  });
  return res.end(req.method === 'HEAD' ? undefined : image.data);
}
async function favicon(req, res, ico) {
  const workspace = workspaceForUser(userFromRequest(req));
  let image;
  if (workspace && workspace.school_id === 'custom') {
    const custom = decodeSchoolLogo(workspace.school_logo);
    if (custom && custom.type === 'image/png') {
      const data = ico ? pngIco(custom.data) : custom.data;
      if (data) image = { data, type: ico ? 'image/x-icon' : 'image/png' };
    }
  } else if (workspace) {
    const school = schools.find(workspace.school_id);
    if (school && SCHOOL_LOGO_PATHS.has(school.logo)) {
      const file = ico ? school.logo.replace(/\.png$/, '.ico') : school.logo;
      try { image = { data: await fsp.readFile(path.join(ROOT, file)), type: ico ? 'image/x-icon' : 'image/png' }; } catch (_) {}
    }
  }
  if (!image) image = { data: await fsp.readFile(path.join(ROOT, ico ? 'favicon.ico' : 'favicon.png')), type: ico ? 'image/x-icon' : 'image/png' };
  return sendImage(req, res, image);
}
function schoolIcon(req, res, pathname) {
  const match = pathname.match(/^\/school-icons\/([a-f0-9]{64})\.(png|jpg|webp|ico)$/);
  if (!match) return error(res, 404, '文件不存在', 'not_found');
  const token = Buffer.from(match[1], 'hex');
  const workspace = db.workspaces.find(current => current.school_id === 'custom' && typeof current.school_logo === 'string' && current.school_logo &&
    crypto.timingSafeEqual(token, Buffer.from(schoolIconToken(current), 'hex')));
  const image = workspace && decodeSchoolLogo(workspace.school_logo);
  if (!image) return error(res, 404, '文件不存在', 'not_found');
  if (match[2] === 'ico') {
    const data = image.type === 'image/png' && pngIco(image.data);
    return data ? sendImage(req, res, { data, type: 'image/x-icon' }) : error(res, 404, '文件不存在', 'not_found');
  }
  const extension = image.type === 'image/jpeg' ? 'jpg' : image.type.slice(6);
  return match[2] === extension ? sendImage(req, res, image) : error(res, 404, '文件不存在', 'not_found');
}
async function indexHtml(req, res) {
  const demo = new URL(req.url, 'http://localhost').searchParams.get('demo') === '1';
  const icons = schoolIcons(demo ? null : workspaceForUser(userFromRequest(req)));
  const links = [
    `<link id="app-favicon" rel="icon" href="${icons.raster}" type="${icons.type}">`,
    icons.ico ? `<link id="app-favicon-ico" rel="icon" href="${icons.ico}" type="image/x-icon">` : '',
    `<link id="app-apple-icon" rel="apple-touch-icon" href="${icons.raster}">`
  ].filter(Boolean).join('\n');
  const template = await fsp.readFile(path.join(ROOT, 'index.html'), 'utf8');
  const cleaned = template.replace(/<link\b[^>]*\bid=["'](?:app-favicon|app-favicon-ico|app-apple-icon)["'][^>]*>\s*/gi, '');
  const html = cleaned.replace(/<head\b[^>]*>/i, tag => tag + '\n' + links);
  const data = Buffer.from(html, 'utf8');
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8', 'Content-Length': data.length,
    'Cache-Control': 'private, no-store', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff'
  });
  return res.end(req.method === 'HEAD' ? undefined : data);
}
async function staticFile(req, res, pathname) {
  const clean = pathname === '/' ? '/index.html' : pathname;
  const file = path.resolve(ROOT, '.' + clean);
  const relative = path.relative(ROOT, file);
  const parts = relative.split(path.sep);
  const publicFile = ['index.html', 'styles.css', 'js/resources.css', 'js/endnote.css', 'favicon.svg', 'sw.js'].includes(relative) ||
    SCHOOL_LOGO_PATHS.has('/' + relative.split(path.sep).join('/')) ||
    SCHOOL_ICO_PATHS.has('/' + relative.split(path.sep).join('/')) ||
    (parts.length === 2 && parts[0] === 'js' && path.extname(relative).toLowerCase() === '.js' && !parts.some(part => part.startsWith('.')));
  if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative) || !publicFile) return error(res, 404, '文件不存在', 'not_found');
  if (relative === 'index.html') return indexHtml(req, res);
  try {
    const stat = await fsp.stat(file); if (!stat.isFile()) throw new Error('not_file');
    res.writeHead(200, { 'Content-Type': mime(file), 'Content-Length': stat.size, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  }
  catch (_) { error(res, 404, '文件不存在', 'not_found'); }
}

async function main() {
  await ensureDb();
  await ensureSchoolIconKey();
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      if (url.pathname.startsWith('/api/')) {
        const binaryUpload = req.method === 'POST' && (url.pathname === '/api/meetings/upload' || /^\/api\/(?:experiments|papers|protocols|resources)\/[^/]+\/attachments$/.test(url.pathname)) && /^application\/octet-stream(?:;|$)/i.test(String(req.headers['content-type'] || ''));
        const body = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) && !binaryUpload ? await parseBody(req) : {};
        return await api(req, res, url.pathname, req.method, body, userFromRequest(req));
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return error(res, 405, '不支持的请求方法', 'method_not_allowed');
      if (url.pathname === '/' || url.pathname === '/index.html') {
        const demo = url.searchParams.get('demo') === '1';
        const expected = new URL(schoolPage(workspaceForUser(userFromRequest(req))), 'http://localhost').searchParams.get('school');
        if (url.pathname === '/' || (!demo && (url.searchParams.getAll('school').length !== 1 || url.searchParams.get('school') !== expected))) {
          if (!demo) url.searchParams.set('school', expected);
          res.writeHead(302, { Location: '/index.html' + url.search, 'Cache-Control': 'private, no-store', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff' });
          return res.end();
        }
      }
      if (url.pathname === '/favicon.ico') return await favicon(req, res, true);
      if (['/favicon.png', '/apple-touch-icon.png', '/apple-touch-icon-precomposed.png'].includes(url.pathname)) return await favicon(req, res, false);
      if (url.pathname.startsWith('/school-icons/')) return schoolIcon(req, res, url.pathname);
      return staticFile(req, res, decodeURIComponent(url.pathname));
    } catch (err) { console.error(err); error(res, err.status || 500, err.message || '服务器错误', 'server_error'); }
  });
  server.listen(PORT, HOST, () => console.log(`Lab Workbench listening on http://${HOST}:${PORT}`));
}
main().catch(err => { console.error(err); process.exit(1); });
