const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBank, idsOf, compareIds } = require('./bank.cjs');
const bank = loadBank();

test('題號不重複', () => assert.equal(new Set(bank.map(q => q.id)).size, bank.length));
test('每題都有題目、解說與四個不同的選項', () => {
  const bad = bank.filter(q => !q.q || !q.ex || !q.c || q.w.length !== 3 || q.w.some(x => !x) || new Set([q.c, ...q.w]).size !== 4);
  assert.deepEqual(bad.map(q => q.id), []);
});
test('沒有題目和正解都相同的重複題', () => {
  const ids = idsOf(bank);
  assert.equal(new Set(Object.values(ids)).size, bank.length);
});
test('題號比對：分得出移位、消失、改寫與新題', () => {
  const old = { a: '1', b: '2', c: '3' };
  assert.deepEqual(compareIds(old, { ...old }), { moved: [], removed: [], changed: [], added: [] });
  assert.deepEqual(compareIds(old, { ...old, d: '4' }), { moved: [], removed: [], changed: [], added: ['d'] });
  assert.deepEqual(compareIds(old, { a: '1', b: '9', c: '3' }), { moved: [], removed: [], changed: ['b'], added: [] });
  assert.deepEqual(compareIds(old, { a: '1', b: '2' }), { moved: [], removed: ['c'], changed: [], added: [] });
  // 在最前面插入一題，後面全部往後移
  assert.deepEqual(compareIds(old, { a: '9', b: '1', c: '2', d: '3' }), { moved: [['a', 'b'], ['b', 'c'], ['c', 'd']], removed: [], changed: [], added: ['d'] });
  // 刪掉第一題，後面全部往前移
  assert.deepEqual(compareIds(old, { a: '2', b: '3' }), { moved: [['b', 'a'], ['c', 'b']], removed: [], changed: ['a'], added: [] });
});
