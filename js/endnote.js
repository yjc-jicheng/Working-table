/* Bibliography preview: export files and local file paths stay in the browser. */
(function () {
  'use strict';

  const CATEGORIES = ['待整理', '方法学', '综述', '课题相关', '必读文献', '其他'];
  const MAX_ENTRIES = 500;
  const MAX_BYTES = 10 * 1024 * 1024;
  const trim = value => String(value || '').trim();
  const titleKey = value => trim(value).normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu, '');

  function doi(value) {
    const id = trim(value).replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i, '');
    return /^10\.\d{4,9}\/[^\s<>"]+$/i.test(id) ? id.toLowerCase() : '';
  }
  function webLink(value) {
    if (!/^https?:\/\//i.test(value)) return '';
    try {
      const url = new URL(value);
      return (url.username || url.password) ? '' : url.href;
    } catch (_) { return ''; }
  }
  function pdfName(value) {
    const file = trim(value).split(/[?#]/)[0].split(/[\\/]/).pop();
    let name = file;
    try { name = decodeURIComponent(file); } catch (_) { /* Raw filenames can contain %. */ }
    return /\.pdf$/i.test(name) ? name.split(/[\\/]/).pop() : '';
  }
  function record(fields) {
    const title = trim(fields.title).replace(/\s+/g, ' ').slice(0, 300);
    const year = Number((trim(fields.date).match(/\b(?:1\d{3}|20\d{2}|2100)\b/) || [0])[0]);
    const identifier = doi(fields.doi) || fields.urls.map(doi).find(Boolean);
    const url = identifier ? 'https://doi.org/' + identifier : fields.urls.map(webLink).find(Boolean) || '';
    const tags = [...new Set(fields.tags.flatMap(k => k.split(/[;；]/)).map(trim).filter(Boolean))].slice(0, 30);
    return {
      paper: {
        title, year, authors: fields.authors.map(trim).filter(Boolean).join('; ').slice(0, 3000),
        venue: trim(fields.venue).slice(0, 300), url, tags: tags.map(t => t.slice(0, 80)),
        read_state: '待读', rating: 0, note: trim(fields.notes.join('\n')).slice(0, 20000)
      },
      pdfNames: fields.urls.concat(fields.files || []).map(pdfName).filter(Boolean)
    };
  }
  function ris(text) {
    const rows = [];
    let item, key;
    function finish() {
      if (!item) return;
      const first = (...keys) => keys.map(k => (item[k] || [])[0]).find(Boolean);
      rows.push(record({
        title: first('TI', 'T1', 'CT'), date: first('PY', 'Y1', 'DA'), doi: first('DO'),
        venue: first('JO', 'JF', 'T2', 'J2', 'JA', 'BT'), authors: item.AU || item.A1 || [],
        notes: item.N1 || [], tags: item.KW || [], urls: [].concat(item.UR || [], item.L1 || [], item.L2 || [])
      }));
      item = null;
    }
    for (const line of text.split(/\r\n?|\n/)) {
      const match = line.match(/^([A-Z][A-Z0-9])\s*-\s*(.*)$/);
      if (match) {
        key = match[1];
        if (key === 'TY') { finish(); item = {}; }
        if (key === 'ER') { finish(); continue; }
        if (item) (item[key] || (item[key] = [])).push(trim(match[2]));
      } else if (item && key && trim(line)) {
        const values = item[key];
        values[values.length - 1] += (key === 'N1' ? '\n' : ' ') + trim(line);
      }
    }
    finish();
    return rows;
  }
  function xml(text) {
    if (/<!ENTITY\b/i.test(text)) throw new Error('请使用 EndNote 直接导出的 XML 文件。');
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    const nodes = (root, name) => Array.from(root.getElementsByTagNameNS('*', name));
    if (nodes(doc, 'parsererror').length) throw new Error('XML 格式有误，请重新从 EndNote 导出。');
    return nodes(doc, 'record').map(node => {
      const all = name => nodes(node, name).map(el => trim(el.textContent)).filter(Boolean);
      const first = (...keys) => keys.map(k => all(k)[0]).find(Boolean);
      return record({
        title: first('title'), date: first('year', 'date'), doi: first('electronic-resource-num', 'doi'),
        venue: first('full-title', 'secondary-title', 'periodical-title'), authors: all('author'),
        notes: all('notes').concat(all('research-notes')), tags: all('keyword'), urls: all('url')
      });
    });
  }
  function parse(text, readZotero, fileName) {
    const source = trim(text);
    if (readZotero) {
      const entries = readZotero(source, fileName);
      if (!entries.length) throw new Error('没有识别到文献。请在 Zotero 中选中文献，导出为 CSL JSON 或 Zotero RDF。');
      if (entries.length > MAX_ENTRIES) throw new Error('每批最多 500 条，请在 Zotero 中分批导出。');
      return entries.map(record);
    }
    const result = source.startsWith('<') ? xml(source) : ris(source);
    if (!result.length) throw new Error('未识别到文献。请在 EndNote 导出 RIS 或 EndNote XML 文件。');
    if (result.length > MAX_ENTRIES) throw new Error('每批最多 500 条，请从 EndNote 分批导出。');
    return result;
  }

  // Prefer DOI when both records have one, otherwise compare normalized titles and available years.
  function classify(rows, existing) {
    const seen = new Set(), titles = new Map();
    function duplicate(paper) {
      const id = doi(paper.doi) || doi(paper.url), key = titleKey(paper.title);
      if (id && seen.has(id)) return true;
      const matches = titles.get(key) || [];
      if (key && matches.some(p => (!p.id || !id) && (!p.year || !paper.year || +p.year === +paper.year))) return true;
      if (id) seen.add(id);
      if (key) { matches.push({ id, year: paper.year }); titles.set(key, matches); }
      return false;
    }
    existing.forEach(duplicate);
    for (const row of rows) {
      row.skip = !row.paper.title ? '缺少标题' : duplicate(row.paper) ? '重复' : '';
      row.selected = !row.skip;
    }
  }
  function matchFiles(rows, files) {
    const names = new Map(), used = new Set();
    const key = name => trim(name).normalize('NFKC').toLowerCase();
    files.forEach((file, i) => {
      const name = key(file.name);
      names.set(name, names.has(name) ? null : i);
    });
    for (const row of rows) {
      row.pdf = -1;
      if (row.skip) continue;
      const hints = row.pdfNames.concat([row.paper.title + '.pdf']);
      const id = doi(row.paper.url);
      if (id) hints.push(id.replace(/\//g, '_') + '.pdf', id.replace(/\//g, '-') + '.pdf');
      const found = hints.map(name => names.get(key(name))).find(n => Number.isInteger(n) && !used.has(n));
      if (found !== undefined) { row.pdf = found; used.add(found); }
    }
  }
  async function readBibliography(file) {
    if (file.size > MAX_BYTES) throw new Error('导出文件需小于 10 MB，请分批导出。');
    const data = await file.arrayBuffer();
    const bytes = new Uint8Array(data);
    if (bytes[0] === 255 && bytes[1] === 254) return new TextDecoder('utf-16le').decode(data);
    if (bytes[0] === 254 && bytes[1] === 255) return new TextDecoder('utf-16be').decode(data);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(data); }
    catch (_) { return new TextDecoder('gb18030').decode(data); }
  }

  // Keep the saved paper on attachment failures so retrying cannot create a second copy.
  async function saveRow(S, row, category, file) {
    if (!row.saved) row.saved = await S.createAsync('papers', Object.assign({ category }, row.paper));
    if (!row.saved || !row.saved.id) throw new Error('未收到文献编号。');
    if (file) {
      const attachment = await S.uploadPaperAttachment(row.saved.id, file, 'pdf');
      row.saved.attachments = (row.saved.attachments || []).concat(attachment);
    }
    row.done = true;
    row.selected = false;
  }

  function open({ S, esc, toast, render, closeModal, icon, showModal, readZotero }) {
    const online = S.isOnline();
    const heading = readZotero ? '从 Zotero 导入' : '从 EndNote 导入';
    const formats = readZotero ? '.json,.rdf,.xml,.ris,.bib,.biblatex' : '.ris,.xml,.txt';
    const guide = readZotero
      ? '<p class="en-guide">在 Zotero 中选中文献，右键<strong>「导出条目」</strong>，推荐选择 <strong>CSL JSON</strong>。也支持 RIS、BibTeX 和 BibLaTeX。</p>' +
        '<p class="en-help">要保留分类和笔记，请导出分类或文献库，选择 <strong>Zotero RDF</strong> 并勾选「导出笔记」。文件中的分类会转为标签。</p>'
      : '<p class="en-help">在 EndNote 中选中文献，导出为 RIS（RefMan）或 EndNote XML。每批最多 500 条，导出文件不超过 10 MB。</p>';
    const html = '<div class="modal-head"><h3>' + icon('book', 18) + heading + '</h3>' +
      '<button type="button" class="icon-btn" data-en="close" aria-label="关闭">' + icon('close', 16) + '</button></div>' +
      '<div class="modal-body">' + guide +
      '<div class="en-controls"><label class="field"><span>文献文件（最多 500 条，10 MB）</span><input type="file" id="en-source" accept="' + formats + '"></label>' +
      '<label class="field"><span>导入分类</span><select id="en-category">' + CATEGORIES.map(c => '<option>' + c + '</option>').join('') + '</select></label></div>' +
      (online ? '<label class="field en-files"><span>匹配 PDF（可选，多选，单个不超过 10 MB）</span><input type="file" id="en-pdfs" accept=".pdf" multiple></label>' +
        '<p class="en-help">按导出记录中的文件名、标题或 DOI 匹配。请在下方检查或修改，未分配的 PDF 不会上传。</p>' :
        '<p class="en-help">演示模式仅导入文献记录，登录后可同时上传 PDF。</p>') +
      '<div id="en-message" role="status"></div><div id="en-preview"></div></div>' +
      '<div class="modal-foot"><span id="en-count" aria-live="polite"></span><button type="button" class="btn" data-en="close">取消</button>' +
      '<button type="button" class="btn btn-primary" id="en-submit" disabled>导入所选</button></div>';
    if (showModal) showModal(html, { cls: 'en-modal' });
    else document.getElementById('modal-root').innerHTML = '<div class="modal-mask"><div class="modal en-modal" role="dialog" aria-modal="true">' + html + '</div></div>';
    const modal = document.querySelector('#modal-root .en-modal');
    modal.setAttribute('aria-label', heading);
    const get = selector => modal.querySelector(selector);
    const source = get('#en-source'), category = get('#en-category'), pdfs = get('#en-pdfs');
    const preview = get('#en-preview'), count = get('#en-count'), submit = get('#en-submit'), message = get('#en-message');
    const pageSize = 20;
    let rows = [], files = [], page = 0, reading = false, busy = false;
    const eligible = row => !row.skip && !row.done;
    function report(text, failed) {
      message.textContent = text;
      message.classList.toggle('text-red', !!failed);
    }
    function counts() {
      const selected = rows.filter(row => row.selected);
      const all = get('#en-all');
      if (all) {
        const total = rows.filter(eligible).length;
        all.disabled = !total; all.checked = total > 0 && selected.length === total;
        all.indeterminate = selected.length > 0 && selected.length < total;
      }
      count.textContent = rows.length ? '已选 ' + selected.length + ' 条' +
        (files.length ? ' · 已配 ' + selected.filter(row => row.pdf >= 0).length + ' 份 PDF' : '') : '';
      submit.disabled = !selected.length || reading || busy;
      submit.textContent = selected.some(row => row.error) ? '重试所选' : '导入所选';
    }
    function draw() {
      const start = page * pageSize, pages = Math.ceil(rows.length / pageSize);
      const skipped = rows.filter(row => !!row.skip).length;
      const status = '<div class="en-summary"><label><input type="checkbox" class="check" id="en-all">全选可导入项</label>' +
        '<span>共 ' + rows.length + ' 条 · 跳过 ' + skipped + ' 条</span></div>';
      const list = rows.slice(start, start + pageSize).map((row, i) => {
        const p = row.paper, index = start + i;
        const info = [p.authors, p.year, p.venue, doi(p.url)].filter(Boolean).join(' · ');
        const pick = files.length && eligible(row) ?
          '<select class="en-pdf mini" aria-label="为第 ' + (index + 1) + ' 条文献选择 PDF" data-file="' + index + '"><option value="-1">不上传 PDF</option>' +
          files.map((file, j) => '<option value="' + j + '"' + (row.pdf === j ? ' selected' : '') + '>' + esc(file.name) + '</option>').join('') + '</select>' : '';
        return '<div class="en-row"><label><input type="checkbox" class="check" data-row="' + index + '"' +
          (row.selected ? ' checked' : '') + (eligible(row) ? '' : ' disabled') + '><span><strong>' +
          esc(p.title || '无标题') + '</strong><small>' + esc(info) + '</small>' +
          (row.error ? '<small class="text-red">' + esc(row.error) + '</small>' : '') + '</span></label>' +
          (row.skip || row.done ? '<span class="badge ' + (row.done ? 'b-green' : 'b-gray') + '">' +
            (row.skip || '已导入') + '</span>' : pick) + '</div>';
      }).join('');
      const pager = pages <= 1 ? '' : '<div class="en-pages"><button class="btn btn-sm" type="button" data-en="prev" ' +
        (!page ? 'disabled' : '') + '>上一页</button><span>' + (page + 1) + ' / ' + pages +
        '</span><button class="btn btn-sm" type="button" data-en="next" ' + (page + 1 === pages ? 'disabled' : '') + '>下一页</button></div>';
      preview.innerHTML = rows.length ? status + list + pager : '';
      counts();
    }
    source.onchange = async function () {
      rows = []; page = 0; report(''); draw();
      const file = source.files[0];
      if (!file) return;
      source.disabled = reading = true;
      try {
        rows = parse(await readBibliography(file), readZotero, file.name);
        classify(rows, S.list('papers'));
        matchFiles(rows, files);
        report('按 DOI 或标题与年份查重。重复或没有标题的记录会自动跳过。');
      } catch (err) { source.value = ''; report(err.message, true); }
      finally { source.disabled = reading = false; draw(); }
    };
    if (pdfs) pdfs.onchange = function () {
      files = Array.from(pdfs.files);
      if (files.length > MAX_ENTRIES || files.some(f => !/\.pdf$/i.test(f.name) || !f.size || f.size > MAX_BYTES)) {
        files = []; pdfs.value = ''; report('请选择不超过 500 份有效 PDF，单个不超过 10 MB。', true);
      } else report('');
      matchFiles(rows, files);
      draw();
    };
    preview.onchange = function (event) {
      const target = event.target;
      if (target.id === 'en-all') {
        rows.filter(eligible).forEach(row => { row.selected = target.checked; });
        draw();
      } else if (target.dataset.row !== undefined) rows[target.dataset.row].selected = target.checked;
      else if (target.dataset.file !== undefined) {
        const row = rows[target.dataset.file], index = Number(target.value);
        if (index >= 0 && rows.some(other => other !== row && other.pdf === index)) {
          target.value = row.pdf;
          report('此 PDF 已分配给另一条文献。请先取消原分配。', true);
          return;
        }
        row.pdf = index; report('');
      }
      counts();
    };
    const mask = modal.parentElement;
    mask.removeAttribute('data-action');
    mask.addEventListener('click', event => {
      const button = event.target.closest('[data-en]');
      const cmd = button && button.dataset.en;
      if (busy) return;
      if (event.target === mask || cmd === 'close') closeModal();
      if (cmd === 'prev' || cmd === 'next') {
        page += cmd === 'prev' ? -1 : 1;
        draw(); preview.scrollIntoView({ block: 'start' });
      }
    });
    submit.onclick = async function () {
      const chosen = rows.filter(row => eligible(row) && row.selected);
      if (busy || reading || !chosen.length) return;
      busy = true;
      modal.querySelectorAll('input, select, button').forEach(el => { el.disabled = true; });
      const hold = e => { if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && e.key === 'k')) { e.preventDefault(); e.stopPropagation(); } };
      document.addEventListener('keydown', hold, true);
      let done = 0, failed = 0, uploaded = 0;
      try {
        for (const row of chosen) {
          if (!modal.isConnected) break;
          submit.textContent = '导入中 ' + (done + failed + 1) + '/' + chosen.length;
          row.error = '';
          try {
            await saveRow(S, row, category.value, files[row.pdf]);
            done++;
            if (row.pdf >= 0) uploaded++;
          } catch (err) {
            row.error = (row.saved ? '文献已保存，PDF 上传失败：' : '导入失败：') + err.message;
            failed++;
          }
        }
      } finally {
        document.removeEventListener('keydown', hold, true);
        busy = false;
        modal.querySelectorAll('input, select, button').forEach(el => { el.disabled = false; });
        render();
      }
      const summary = '完成 ' + done + ' 条' + (uploaded ? '，已上传 ' + uploaded + ' 份 PDF' : '');
      if (!failed && !rows.some(eligible)) { closeModal(); toast(summary, 'success'); return; }
      if (failed) page = Math.floor(rows.findIndex(row => row.error) / pageSize);
      report(summary + (failed ? '，' + failed + ' 条出错，请查看条目后重试。' : '。可继续导入其他条目。'), failed);
      draw();
      message.scrollIntoView({ block: 'nearest' });
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { parse, classify, matchFiles, saveRow };
  if (typeof window !== 'undefined') window.LabEndNote = { open };
})();
