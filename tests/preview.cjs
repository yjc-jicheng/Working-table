'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const createPreview = require('../server/preview');

async function main() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'workbench-preview-'));
  const pdf = Buffer.from('%PDF-1.7\nPreview test\n%%EOF');
  const ppt = Buffer.from('presentation bytes');
  const files = {
    document: { name: '说明.PDF', storage_key: 'direct.pdf' },
    slides: { name: '组会.pptx', storage_key: 'source.pptx' },
    invalid: { name: '无效.pdf', storage_key: 'source.pptx' },
    missing: { name: '丢失.pdf', storage_key: 'gone.pdf' },
    busy: { name: '组会.ppt', storage_key: 'source.pptx' }
  };
  const conversions = [];
  const worker = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const data of req) chunks.push(data);
    conversions.push({ method: req.method, url: req.url, cookie: req.headers.cookie, data: Buffer.concat(chunks) });
    if (req.url === '/convert/ppt') return res.writeHead(503).end();
    res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Length': pdf.length });
    res.end(pdf);
  });
  let server;
  try {
    await fs.writeFile(path.join(dir, 'direct.pdf'), pdf);
    await fs.writeFile(path.join(dir, 'source.pptx'), ppt);
    worker.listen(0, '127.0.0.1');
    await once(worker, 'listening');
    const preview = createPreview({
      ATTACHMENT_DIR: dir,
      converter: 'http://127.0.0.1:' + worker.address().port,
      error: (res, code, msg) => res.writeHead(code).end(msg)
    });
    server = http.createServer((req, res) => preview(req, res, {}, files[req.url.slice(1)]));
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const get = key => fetch('http://127.0.0.1:' + server.address().port + '/' + key, {
      headers: { Cookie: 'local-test=private' }, signal: AbortSignal.timeout(5000)
    });
    for (const name of ['document', 'slides']) {
      const result = await get(name);
      assert.equal(result.status, 200);
      assert.equal(result.headers.get('content-type'), 'application/pdf');
      assert.match(result.headers.get('content-disposition'), /^inline/);
      assert.match(result.headers.get('cache-control'), /private, no-store/);
      assert.deepEqual(Buffer.from(await result.arrayBuffer()), pdf);
    }
    assert.equal((await get('invalid')).status, 422);
    assert.equal((await get('missing')).status, 404);
    assert.deepEqual(conversions, [{ method: 'POST', url: '/convert/pptx', cookie: undefined, data: ppt }]);
    const busy = await get('busy');
    assert.equal(busy.status, 503);
    assert.match(await busy.text(), /下载原件/);
    console.log('Passed private PDF, slides conversion and preview fallback checks.');
  } finally {
    for (const service of [worker, server]) {
      if (!service) continue;
      service.close();
      service.closeAllConnections();
    }
    await fs.rm(dir, { recursive: true, force: true });
  }
}

main().catch(err => { console.error(err); process.exitCode = 1; });
