'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const pdfSignature = Buffer.from('%PDF-');
const maxOutput = 64 * 1024 * 1024;

// The authenticated resource route resolves the record and attachment before this point.
// Pass only file bytes to the private converter, never client-provided paths, URLs or cookies.
module.exports = function createPreview({ ATTACHMENT_DIR, error, converter = 'http://pfjilab-preview:3000' }) {
  return async function previewAttachment(req, res, row, file) {
    const key = file.storage_key;
    const type = path.extname(file.name).toLowerCase();
    if (!key || key !== path.basename(key) || !['.pdf', '.ppt', '.pptx'].includes(type)) {
      return error(res, 400, '请下载此附件后查看', 'unsupported_preview');
    }
    const controller = new AbortController();
    const cancel = () => controller.abort();
    const timer = setTimeout(cancel, 55000);
    res.once('close', cancel);
    let source;
    try {
      source = await fs.open(path.join(ATTACHMENT_DIR, key), 'r');
      const stat = await source.stat();
      if (!stat.isFile() || !stat.size || stat.size > 50 * 1024 * 1024) {
        return error(res, 422, '附件不可预览，请下载原件', 'invalid_attachment');
      }
      let length = stat.size;
      let pdf;
      if (type === '.pdf') {
        const header = Buffer.alloc(pdfSignature.length);
        await source.read(header, 0, header.length, 0);
        if (!header.equals(pdfSignature)) return error(res, 422, 'PDF 格式不正确，请下载原件', 'invalid_pdf');
        pdf = source.createReadStream({ start: 0, autoClose: false });
      } else {
        const response = await fetch(converter + '/convert/' + type.slice(1), {
          method: 'POST', redirect: 'error', duplex: 'half', signal: controller.signal,
          headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(stat.size) },
          body: source.createReadStream({ autoClose: false })
        });
        length = Number(response.headers.get('content-length'));
        if (response.status !== 200 || response.headers.get('content-type') !== 'application/pdf' ||
            !Number.isSafeInteger(length) || length < 5 || length > maxOutput) {
          await response.body?.cancel();
          throw new Error('conversion failed');
        }
        pdf = Readable.fromWeb(response.body);
      }
      clearTimeout(timer);
      res.writeHead(200, {
        'Content-Type': 'application/pdf', 'Content-Length': length,
        'Content-Disposition': 'inline; filename="preview.pdf"',
        'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "frame-ancestors 'self'", 'X-Frame-Options': 'SAMEORIGIN'
      });
      await pipeline(pdf, res);
    } catch (err) {
      if (res.headersSent || res.destroyed) return;
      if (err.code === 'ENOENT') return error(res, 404, '附件不存在', 'not_found');
      // This endpoint is also opened directly in an iframe.
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'private, no-store' });
      res.end('暂时无法预览这份文件，请稍后重试或下载原件查看。');
    } finally {
      clearTimeout(timer);
      res.off('close', cancel);
      cancel();
      if (source) await source.close();
    }
  };
};
