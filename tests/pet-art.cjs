'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const pets = require('../js/pet.js').characters;
const window = {};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/pet-animals.js'), 'utf8'), { window });
vm.runInNewContext(fs.readFileSync(require.resolve('../js/pet-people.js'), 'utf8'), { window });

for (const [id, pet] of Object.entries(pets)) {
  const art = pet.group === '动物伙伴' ? window.LabPetAnimals(id) : window.LabPetPeople(id);
  assert.match(art, /^<svg\b/, id + ' must have an original SVG portrait');
  for (const part of ['pet-eyes', 'pet-paw', 'pet-step-l', 'pet-step-r']) {
    assert(art.includes('class="' + part + '"'), id + ' is missing its ' + part + ' animation layer');
  }
  assert(!/\bid=/.test(art), id + ' must not create clashing SVG fragment IDs');
}

assert.equal(window.LabPetAnimals('unknown'), '');
assert.equal(window.LabPetPeople('unknown'), '');
console.log('Passed ' + Object.keys(pets).length + ' original animated companion portraits.');
