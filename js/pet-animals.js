/* Original miniature companions. Each drawing is self-contained, so multiple
   instances can share a page without SVG definition or animation ID clashes. */
(function () {
  'use strict';

  const ink = '#422f3d', cream = '#fff2d6', white = '#fffaf3', blush = '#ff9d99';
  const path = (d, color, stroke = 'none', width = 2.5) =>
    `<path d="${d}" fill="${color}" stroke="${stroke}" stroke-width="${width}"/>`;
  const oval = (cx, cy, rx, ry, color, stroke = 'none', width = 2.5) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}" stroke="${stroke}" stroke-width="${width}"/>`;
  const line = (d, color = ink, width = 2) => path(d, 'none', color, width);
  const mirror = art => `<g transform="translate(120 0) scale(-1 1)">${art}</g>`;
  const pair = art => art + mirror(art);
  const layer = (name, art) => `<g class="pet-${name}">${art}</g>`;
  const shine = path('M30 37 Q34 26 49 26 Q37 30 34 38 Q31 41 30 37', '#ffffff65');
  const whiskers = pair(line('M30 59l-12 -2m13 6l-10 3', ink, 1.7));
  const smile = line('M54 60q3 4 6 0q3 4 6 0');
  const nose = path('M55 56C55 53 65 53 65 56Q60 64 55 56', ink);
  const muzzle = oval(60, 60, 15, 9, cream) + smile + nose;
  const beak = path('M52 57Q60 51 68 57Q60 69 52 57Z', '#ffb33c', ink, 2);
  const roundHead = 'M20 52C20 31 37 18 60 18S100 31 100 52C104 72 83 80 60 80S16 72 20 52Z';
  const fluffyHead = 'M21 50C20 29 40 18 60 18S100 29 99 50L106 57L100 58L104 65Q86 81 60 81T16 65L20 58L14 57Z';
  const roundEars = (color, inner) => pair(oval(27, 28, 13, 13, color, ink) + oval(27, 29, 8, 8, inner));
  const pointEars = (color, inner) => pair(
    path('M21 44Q14 -5 32 11L51 28Z', color, ink) +
    path('M25 35Q22 12 29 17L41 28Z', inner));
  const ringTail = (color, stripe) => path('M45 100C-5 123 -3 66 18 75Q24 92 43 87Z', color, ink) +
    path('M11 76Q15 73 18 76Q19 81 24 84L7 90Q6 81 11 76M13 101L26 85L34 88L28 104Q20 106 13 101', stripe);
  const scarf = color => path('M42 75Q60 81 78 75L79 82L69 84L74 94L65 96L59 85Q43 85 41 81Z', color, ink, 2) +
    line('M47 81L55 82', white, 1.5);

  function eyes(x = 43, y = 50, r = 5.8, iris = '#9a6650') {
    return layer('eyes', pair(
      oval(x, y, r, r * 1.25, ink) +
      oval(x, y + r * .65, r * .65, r * .35, iris) +
      oval(x - r * .3, y - r * .48, r * .39, r * .39, '#fff') +
      oval(x + r * .43, y + 1, r * .16, r * .16, '#fff')));
  }

  function draw({ coat, belly = cream, paw = coat, foot = paw, head = roundHead,
    behind = '', markings = '', gaze = eyes(), mouth = muzzle, accessory = '', front = '',
    cheek = blush, cheekY = 60, wing = false }) {
    const shoe = oval(46, 107, 10, 7, foot, ink) + line('M41 111l1 -3m4 4v-3', ink, 1.4);
    const hand = wing
      ? path('M77 77Q98 76 93 101Q80 99 76 86', paw, ink)
      : path('M76 78C86 73 96 93 86 97Q76 100 74 85', paw, ink) +
        line('M83 95l-1 -3m5 1l-2 -2', ink, 1.4);
    const body = oval(60, 86, 27, 24, coat, ink) + oval(60, 91, 18, 16, belly);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">' +
      behind + body + layer('step-l', shoe) + layer('step-r', mirror(shoe)) +
      accessory + path(head, coat, ink) + markings +
      pair(oval(31, cheekY, 6.4, 3.3, cheek)) + gaze + mouth + front +
      mirror(hand) + layer('paw', hand) + '</svg>';
  }

  const animals = {
    otter: draw({
      coat: '#ba7957', paw: '#92563e',
      behind: path('M43 104Q14 116 7 85Q23 93 38 83', '#a36243', ink) + roundEars('#ba7957', '#824734'),
      markings: path('M23 57C22 42 42 35 53 46Q60 52 67 46C78 35 98 42 97 57C97 85 23 85 23 57Z', cream) +
        shine + line('M55 28q3 -4 4 0l4 -3', '#764334', 2.5),
      mouth: oval(55, 59, 8, 6, white) + oval(65, 59, 8, 6, white) + nose + smile + whiskers,
      accessory: scarf('#4ec8bb')
    }),
    capybara: draw({
      coat: '#d49a61', paw: '#995d40', belly: '#f0c38b',
      head: 'M22 54Q23 19 60 19T98 54Q105 81 60 81T22 54Z',
      behind: pair(oval(32, 24, 9, 11, '#955434', ink) + oval(32, 24, 5, 6, '#6e3f34')),
      markings: oval(60, 61, 22, 15, '#a06546') + pair(line('M33 40q5 -2 9 0', '#905836', 3)),
      gaze: eyes(37, 49, 4.5),
      mouth: pair(oval(54, 56, 2.6, 3.4, ink)) + line('M60 58v6m-6 2q3 0 6 -2q3 2 6 2'),
      front: oval(60, 16, 13, 10, '#ff9c28', ink, 2) + path('M60 8Q62 0 75 5Q70 13 60 8Z', '#7cb966', ink, 1.8) + oval(54, 13, 3, 2, '#ffe389')
    }),
    axolotl: draw({
      coat: '#ffcadc', belly: '#fff2f2', paw: '#ffa5bd',
      behind: pair(path('M30 49C4 34 13 5 26 21L34 39M25 45C-4 29 -5 55 20 54M24 54C-6 59 9 81 27 62', '#ff7199', ink) +
        line('M25 44L19 27M20 48L10 46M21 60L14 65', '#ffd0de', 3)),
      head: 'M21 54C19 14 101 14 99 54Q98 79 60 79T21 54Z',
      markings: pair(oval(42, 37, 4, 2, '#fff4f6') + oval(49, 32, 2, 2, '#fff4f6')),
      gaze: eyes(40, 51, 6, '#c078a6'), cheek: '#ff7f9e',
      mouth: line('M52 57q8 8 16 0', ink, 2.6)
    }),
    tardigrade: draw({
      coat: '#a4d9c9', paw: '#78b8ac', belly: '#e1f8d9',
      behind: pair(oval(29, 94, 10, 7, '#86cdb6', ink) + oval(27, 78, 11, 7, '#86cdb6', ink) +
        line('M19 74l-4 -3m2 9l-5 1m9 11h-5m7 6l-4 3')) + oval(60, 37, 33, 27, '#78b9af', ink),
      markings: oval(60, 53, 34, 22, '#d4f2da') + shine,
      mouth: oval(60, 59, 10, 8, '#78b9af', ink, 2) + oval(60, 59, 5, 4, ink) +
        line('M41 88q19 8 38 0m-35 10q16 6 32 0', '#75b3a3', 3),
      gaze: eyes(40, 49, 5.3, '#5aafa2')
    }),
    pufferfish: draw({
      coat: '#ffd066', belly: cream, paw: '#ff993e', wing: true,
      behind: pair(path('M59 26L47 7L43 26L23 16L28 37L6 37L20 51L5 65L26 68L15 85L37 83Z', '#f8b445', ink)),
      head: 'M17 54C17 1 103 1 103 54C103 110 17 110 17 54Z',
      markings: path('M19 56Q60 44 101 56C99 107 21 107 19 56Z', cream) +
        pair(oval(45, 31, 4, 4, '#d58a37') + oval(30, 40, 3, 3, '#d58a37')) + shine,
      gaze: eyes(39, 49, 7, '#5e9baf'),
      mouth: oval(60, 60, 9, 7, '#ff945a', ink, 2) + oval(60, 60, 4, 3, ink)
    }),
    labmouse: draw({
      coat: '#efecf7', paw: '#ffbecb', belly: white,
      behind: line('M42 101Q5 120 9 87Q11 79 18 84', ink, 7) + line('M42 101Q5 120 9 87Q11 79 18 84', '#ffb8c4', 3) +
        pair(oval(24, 25, 19, 20, '#efeaf3', ink) + oval(24, 25, 13, 14, '#ffb3c1')),
      markings: shine, gaze: eyes(43, 49, 6.3, '#bf7eae'),
      mouth: path('M55 63h10v7H55z', white, ink, 1.6) + line('M60 64v5', ink, 1) +
        smile + oval(60, 56, 6, 4, '#f996ad', ink, 1.7) + whiskers,
      accessory: scarf('#85a8ef')
    }),
    cat: draw({
      coat: '#ffe9ba', paw: white, head: fluffyHead,
      behind: pointEars('#ffcd83', '#ff9890') + path('M39 102C7 115 -5 68 12 73Q18 91 38 84', '#ffbb6a', ink),
      markings: path('M25 36Q35 20 57 20Q55 38 25 45Z', '#fbaa58') + pair(line('M26 50l6 2m-7 4l5 1', '#be733c', 3)) +
        path('M82 24Q98 32 97 46L80 42L72 31Z', '#756176'),
      gaze: eyes(43, 49, 6.5, '#5fa498'),
      mouth: smile + path('M56 55h8l-4 4Z', '#fe8674', ink, 1.7) + whiskers,
      accessory: scarf('#f3746c') + oval(60, 87, 5, 5, '#ffdd68', ink, 1.6)
    }),
    shiba: draw({
      coat: '#e89a54', paw: cream,
      behind: pointEars('#e89a54', '#ad5a42') + line('M39 99Q10 110 12 87Q15 75 25 85', ink, 15) +
        line('M39 99Q10 110 12 87Q15 75 25 85', '#ffc486', 10),
      markings: pair(oval(41, 37, 6, 3, cream)) +
        path('M22 53Q43 65 49 55Q60 44 71 55Q77 65 98 53C103 87 17 87 22 53Z', cream),
      mouth: path('M54 61Q60 76 66 61Z', '#fb8d87', ink, 1.7) + nose + smile,
      accessory: scarf('#46ae80')
    }),
    fox: draw({
      coat: '#ef803e', paw: '#643f3b', head: fluffyHead,
      behind: pair(path('M21 43Q4 -12 29 10L49 29', '#ef803e', ink) + path('M22 32L17 9L38 27Z', '#683f46')) +
        path('M44 103Q2 111 5 65Q33 73 44 103Z', '#eb7037', ink) + path('M6 67L21 76L19 88L14 84L11 92Q6 85 6 67', cream),
      markings: path('M18 57Q32 52 54 61L60 55L66 61Q88 52 102 57L97 60L101 65Q60 95 19 65L23 60Z', cream) +
        line('M52 28L60 34L68 28', '#ffb069', 4),
      gaze: eyes(43, 49, 5.4, '#ec993a'), mouth: smile + nose,
      accessory: scarf('#478fa4')
    }),
    redpanda: draw({
      coat: '#c45635', paw: '#563842', belly: '#613b42', head: fluffyHead,
      behind: ringTail('#dd6437', '#ffae63') + pointEars(cream, '#83453e'),
      markings: pair(path('M22 42Q33 29 41 32Q33 39 34 46L43 56L39 69L32 55L20 58Z', cream) +
        oval(48, 35, 6, 4, cream) + path('M36 49Q50 38 53 52L43 65Z', '#813d34')),
      mouth: muzzle, gaze: eyes(45, 50, 5.8, '#eb9d47')
    }),
    penguin: draw({
      coat: '#415475', paw: '#405475', foot: '#ffab45', wing: true,
      head: 'M21 55C21 -2 99 -2 99 55Q99 83 60 83T21 55Z',
      markings: path('M60 42C35 13 16 63 35 74Q60 87 85 74C104 63 85 13 60 42Z', white) + shine,
      mouth: beak, gaze: eyes(44, 52, 6, '#60a2d8'), cheekY: 62,
      accessory: scarf('#ea6458')
    }),
    rabbit: draw({
      coat: '#fff8f4', belly: '#ffe0eb', paw: '#ffedf3',
      behind: pair(path('M31 43C0 -4 33 -15 48 34Z', white, ink) + path('M32 32C15 7 28 0 40 28Z', '#ffa9b7')),
      head: 'M22 57C22 12 98 12 98 57C100 91 20 91 22 57Z',
      gaze: eyes(43, 54, 6, '#d47993'), cheekY: 64,
      mouth: line('M54 64q3 4 6 0q3 4 6 0') + oval(60, 61, 3.5, 2.5, '#e68b95'),
      front: path('M79 28Q78 40 90 39C82 49 67 34 79 28Z', '#ffcf53', ink, 1.6),
      accessory: scarf('#b38bdc')
    }),
    raccoon: draw({
      coat: '#9996ac', paw: '#524659', head: fluffyHead, belly: '#e3deea',
      behind: roundEars('#ada6bd', '#574757') + ringTail('#c5bccd', '#5b4c61'),
      markings: pair(path('M23 43Q39 28 56 43L60 59Q36 78 20 57Z', '#f7edea') +
        path('M23 51Q35 35 53 46L57 56Q39 71 23 51Z', '#594a5f')),
      mouth: muzzle, gaze: eyes(42, 50, 6.5, '#76b0a6')
    }),
    deer: draw({
      coat: '#cf8654', paw: '#764943',
      behind: pair(path('M31 46Q7 47 6 23Q27 23 31 46Z', '#e29c63', ink) +
        path('M26 41Q14 39 12 29Q23 31 26 41Z', '#ffb4a3') +
        line('M47 26Q30 20 34 6M37 17Q23 18 21 9', ink, 9) +
        line('M47 26Q30 20 34 6M37 17Q23 18 21 9', '#915637', 5)),
      markings: pair(oval(43, 32, 3, 3, cream) + oval(34, 38, 2, 2, cream) + oval(51, 27, 2, 2, cream)),
      gaze: eyes(42, 50, 6.8, '#c9834e'), accessory: scarf('#6cb09a')
    }),
    owl: draw({
      coat: '#95685b', paw: '#80574f', foot: '#ffa849', wing: true,
      head: 'M22 37L17 12L41 21Q60 15 79 21L103 12L98 37Q117 81 60 81T22 37Z',
      markings: pair(oval(41, 49, 19.5, 22, cream) + oval(41, 49, 12, 14, '#ffc165') +
        line('M48 86l5 4l4 -4M52 97l4 3l4 -3', '#bb8260', 2.5)),
      gaze: eyes(41, 49, 8.6, '#ac7247'), mouth: beak, cheekY: 64
    }),
    frog: draw({
      coat: '#8cd786', paw: '#73bf72', belly: '#eef8bf',
      head: 'M20 49Q20 39 23 36C14 7 52 3 56 29H64C68 3 106 7 97 36Q100 39 100 49Q103 81 60 81T20 49Z',
      markings: pair(oval(39, 32, 13, 14, '#f3ffdb')) + path('M22 56Q60 72 98 56Q92 79 60 79T22 56', '#eef8bf'),
      gaze: eyes(39, 32, 7, '#508f67'), cheekY: 51,
      mouth: line('M43 50Q60 62 77 50', ink, 2.6) + pair(oval(56, 44, 1.4, 1.6, '#518856')),
      front: pair(oval(39, 33, 18, 17, 'none', ink, 2)) + line('M57 33h6'),
      accessory: scarf('#5687c9')
    })
  };

  window.LabPetAnimals = function (id) {
    return typeof id === 'string' && Object.prototype.hasOwnProperty.call(animals, id) ? animals[id] : '';
  };
})();
