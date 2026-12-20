/* Zotero exports are read locally. Only the selected bibliography fields reach the store. */
(function () {
  'use strict';
  const list = value => Array.isArray(value) ? value : value == null ? [] : [value];
  const text = value => typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
  const isChild = type => /^(attachment|note|annotation|collection)$/i.test(type);

  // Zotero notes contain HTML. Read inert template content and keep just the text.
  function plainNote(value) {
    const html = text(value);
    if (!/[<&]/.test(html)) return html;
    const template = document.createElement('template');
    template.innerHTML = html.replace(/<br\b[^>]*>|<\/(?:p|div|li|h[1-6])>/gi, '\n');
    return template.content.textContent.trim();
  }
  function authorName(person) {
    if (!person || typeof person !== 'object') return text(person);
    return text(person.literal || person.name) || [
      person.given || person.firstName, person['non-dropping-particle'],
      person.family || person.lastName, person.suffix
    ].map(text).filter(Boolean).join(' ');
  }
  function jsonEntries(source) {
    let data;
    try { data = JSON.parse(source); }
    catch (_) { throw new Error('JSON 格式有误，请在 Zotero 中重新导出 CSL JSON。'); }
    const items = Array.isArray(data?.items) ? data.items : list(data);
    const rows = [];
    for (const wrapper of items) {
      const item = wrapper?.data || wrapper;
      if (!item || typeof item !== 'object' || isChild(item.itemType || item.type)) continue;
      if (!item.type && !item.itemType && !item.author && !item.creators && !item.DOI && !item.issued) continue;
      const issued = item.issued;
      const authors = item.author || list(item.creators).filter(p => !p?.creatorType || p.creatorType === 'author');
      const tags = list(item.keyword).flatMap(k => text(k).split(/[,，;；]/))
        .concat(list(item.tags).map(t => text(t?.tag || t)));
      rows.push({
        title: text(item.title), authors: list(authors).map(authorName),
        venue: text(list(item['container-title'])[0] || item.publicationTitle || item.proceedingsTitle || item.bookTitle || item.publisher),
        date: text(issued?.['date-parts']?.[0]?.[0] || issued?.literal || issued?.raw || issued || item.date || item.year),
        doi: text(item.DOI || item.doi), tags, urls: [text(item.URL || item.url)],
        notes: [text(item.abstract || item.abstractNote), ...list(item.note || item.notes).map(n => plainNote(n?.note || n))].filter(Boolean),
        files: list(item.attachments).map(a => text(a?.path || a?.filename))
      });
    }
    return rows;
  }

  function rdfEntries(source) {
    if (/<!DOCTYPE\b|<!ENTITY\b/i.test(source)) throw new Error('请使用 Zotero 直接导出的 RDF 文件。');
    const doc = new DOMParser().parseFromString(source, 'application/xml');
    if (doc.documentElement.localName !== 'RDF' || doc.getElementsByTagNameNS('*', 'parsererror').length) {
      throw new Error('无法识别 Zotero RDF，请重新导出或改用 CSL JSON。');
    }
    const rdf = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#';
    const attr = (node, key) => node?.getAttributeNS(rdf, key) || '';
    const children = (node, key) => Array.from(node?.children || []).filter(el => el.localName === key);
    const first = (node, key) => children(node, key)[0];
    const value = (node, key) => text(first(node, key)?.textContent);
    const nodes = Array.from(doc.documentElement.children);
    const byId = new Map(nodes.filter(n => attr(n, 'about')).map(n => [attr(n, 'about'), n]));
    const target = n => byId.get(attr(n, 'resource')) || n?.firstElementChild;
    const collections = new Map();
    for (const folder of children(doc.documentElement, 'Collection')) {
      for (const link of children(folder, 'hasPart')) {
        const ref = attr(link, 'resource');
        if (!ref) continue;
        if (!collections.has(ref)) collections.set(ref, []);
        collections.get(ref).push(value(folder, 'title'));
      }
    }
    const rows = [];
    for (const node of nodes) {
      const type = value(node, 'itemType');
      if (!type || isChild(type)) continue;
      // A journal can precede the article title, and often holds both ISSN and DOI.
      const container = target(first(node, 'isPartOf'));
      const journal = target(first(container, 'isPartOf'));
      const identifiers = [node, container, journal].flatMap(el => children(el, 'identifier').map(id => text(id.textContent)));
      const sequence = target(first(node, 'authors') || first(node, 'editors'));
      const authors = children(sequence, 'li').map(link => {
        const p = target(link);
        return value(p, 'name') || authorName({ given: value(p, 'givenName') || value(p, 'givenname'), family: value(p, 'surname') });
      });
      const tags = children(node, 'subject').map(tag => value(target(tag), 'value') || text(tag.textContent));
      const notes = children(node, 'isReferencedBy').map(link => plainNote(value(target(link), 'value')));
      const files = children(node, 'link').map(link => attr(first(target(link), 'path'), 'resource'));
      rows.push({
        title: value(node, 'title'), authors, date: value(node, 'date'),
        venue: value(container, 'title') || value(journal, 'title') || value(node, 'publicationTitle'),
        doi: value(node, 'DOI') || identifiers.find(s => /^DOI[:\s]/i.test(s))?.replace(/^DOI[:\s]+/i, ''),
        urls: identifiers, tags: (collections.get(attr(node, 'about')) || []).concat(tags),
        notes: [value(node, 'abstract'), ...notes].filter(Boolean), files
      });
    }
    return rows;
  }

  function parse(source, name, readBibliography) {
    if (!source) return [];
    if (/^[\[{]/.test(source) || /\.json$/i.test(name)) return jsonEntries(source);
    if (source.startsWith('<') || /\.(rdf|xml)$/i.test(name)) return rdfEntries(source);
    // Share the existing RIS and BibTeX readers without truncating authors or abstracts.
    return readBibliography(source, name, entry => ({
      ...entry, date: entry.year, notes: [entry.abstract].filter(Boolean),
      tags: entry.tags.flatMap(tag => tag.split(/[,，]/)),
      files: (entry.files || []).map(file => file.replace(/:(?:application\/)?pdf$/i, ''))
    }));
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { parse };
  if (typeof window !== 'undefined') window.LabZotero = { parse };
})();
