const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../study-core.js');
const T = require('../text.js');
const main = require('../questions.json').questions;
const additional = require('../supplemental-ox.json').questions;

// Transcribed from the answer images, with the verdicts in printed question-label order.
const lines = fs.readFileSync(path.join(__dirname, 'printed-answers.tsv'), 'utf8').trim().split('\n');
assert.equal(lines.shift(), 'sourceId\tanswer\tjudgments');
const printed = new Map(lines.map(line => {
  const [id, number, verdicts] = line.split('\t');
  assert.match(number, /^[1-5]$/);
  assert.match(verdicts, /^[OX]+$/);
  return [id, { answer: Number(number), verdicts }];
}));
const bank = [...main, ...additional];
assert.deepEqual(new Set(printed.keys()), new Set(bank.map(q => q.text.id)));
let graded = 0;
for (const q of bank) {
  const {answer, verdicts} = printed.get(q.text.id);
  assert.deepEqual(q.answers, [answer], q.id);
  assert.equal(q.text.items.length, verdicts.length, q.id);
  const labels = q.text.choiceTable ? 'ㄱㄴㄷㄹㅁ' : '①②③④⑤';
  const statements = new Map(q.text.items.map((item, index) => {
    assert.equal(item.label, labels[index], item.id);
    return [item.id, verdicts[index] === 'O'];
  }));
  for (const [id, value] of Object.entries(q.truths)) assert.equal(value, statements.get(id), id);
  for (const task of C.tasks(q)) {
    const ox = task.mode === 'ox';
    const correct = ox ? statements.get(task.itemId) : answer;
    if (ox) {
      const item = q.text.items.find(i => i.id === task.itemId);
      const prefix = item.label + ' (' + (correct ? 'O' : 'X') + ')';
      assert.ok(T.reflow(item.explanation).startsWith(prefix), item.id);
    }
    for (const pick of ox ? [true, false] : [1, 2, 3, 4, 5]) {
      assert.equal(C.grade(task, q, pick), pick === correct, task.key);
      graded++;
    }
  }
}
console.log('PASS · '+printed.size+' printed answer sheets / '+graded+' answer selections');
