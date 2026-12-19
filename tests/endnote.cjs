'use strict';

const assert = require('node:assert/strict');
const { parse, classify, matchFiles, saveRow } = require('../js/endnote.js');

async function check() {
  const entries = parse([
    'TY  - JOUR', 'AU  - Li, Ying', 'AU  - Jin, Xia', 'TI  - A study of', '  cell shape',
    'PY  - 2024/05/22', 'JO  - Journal A', 'KW  - cells; microscopy', 'KW  - cells',
    'DO  - DOI:10.1000/ABC-1', 'L1  - internal-pdf://1928299/Shape%20of%20cells.pdf', 'ER  - ',
    'TY  - JOUR', 'T1  - Other name', 'UR  - https://doi.org/10.1000/abc-1', 'ER  - ',
    'TY  - JOUR', 'TI  - 环境： 生态', 'Y1  - 2019', 'ER  - ',
    'TY  - JOUR', 'AU  - No title', 'ER  - ',
    'TY  - JOUR', 'TI  - 环境：生态', 'PY  - 2020', 'UR  - file:///home/user/private.pdf',
    'TY  - JOUR', 'TI  - Article with no DOI', 'UR  - https://example.org/article'
  ].join('\r\n'));
  assert.equal(entries.length, 6);
  const first = entries[0].paper;
  assert.equal(first.authors, 'Li, Ying; Jin, Xia');
  assert.equal(first.title, 'A study of cell shape');
  assert.equal(first.year, 2024);
  assert.equal(first.url, 'https://doi.org/10.1000/abc-1');
  assert.deepEqual(first.tags, ['cells', 'microscopy']);
  assert.equal(entries[4].paper.url, '');
  assert.equal(entries[5].paper.url, 'https://example.org/article');
  assert(!JSON.stringify(entries).includes('/home/user'));
  classify(entries, [{ title: '环境生态', year: 2019 }]);
  assert.deepEqual(entries.map(r => r.skip), ['', '重复', '重复', '缺少标题', '', '']);
  matchFiles(entries, [{ name: 'Shape of cells.pdf' }, { name: '环境：生态.pdf' }]);
  assert.deepEqual(entries.map(r => r.pdf), [0, -1, -1, -1, 1, -1]);
  assert.throws(() => parse('random text'), /未识别/);
  assert.throws(() => parse('TY  - JOUR\nTI  - X\nER  - \n'.repeat(501)), /500/);

  let creates = 0, uploads = 0;
  const S = {
    async createAsync(collection, paper) {
      assert.equal(collection, 'papers');
      assert.equal(paper.category, '方法学');
      assert(!JSON.stringify(paper).includes('internal-pdf'));
      creates++;
      return { id: 'paper-1', attachments: [] };
    },
    async uploadPaperAttachment(id, file, kind) {
      assert.equal(id, 'paper-1');
      assert.equal(kind, 'pdf');
      if (++uploads === 1) throw new Error('network');
      return { id: 'pdf-1' };
    }
  };
  await assert.rejects(saveRow(S, entries[0], '方法学', {}), /network/);
  await saveRow(S, entries[0], '方法学', {});
  assert.equal(creates, 1);
  assert.equal(uploads, 2);
  assert.equal(entries[0].saved.attachments[0].id, 'pdf-1');
  console.log('Passed EndNote import, duplicate detection, PDF matching and upload retry checks.');
}
check().catch(err => { console.error(err); process.exitCode = 1; });
