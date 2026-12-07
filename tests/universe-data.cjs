'use strict';
const assert = require('node:assert/strict');
const {create} = require('../assets/universe-data.js');
const entries = new Map([['myBudgetData', '[]'], ['unrelated', 'private']]);
let failManifest = false;
const backing = {
  get length() { return entries.size; },
  key(index) { return [...entries.keys()][index]; },
  getItem(key) { return entries.get(key) ?? null; },
  setItem(key, value) {
    if (failManifest && key.endsWith('/manifest')) throw new Error('quota');
    entries.set(key, value);
  },
  removeItem(key) { entries.delete(key); }
};
const api = create(backing);
const budget = api.storage('budget');
assert.equal(budget.getItem('myBudgetData'), '[]');
const transaction = [{id:'sample', date:'2026-12-07', amount:1200, category:'식비', type:'expense'}];
budget.setItem('myBudgetData', JSON.stringify(transaction));
assert.equal(entries.get('myBudgetData'), '[]');
const saved = api.exportBackup();
assert.equal(Object.keys(saved.services).length, 9);
assert.ok(!JSON.stringify(saved).includes('private'));
assert.throws(() => budget.setItem('myBudgetData', JSON.stringify([...transaction, ...transaction])));
assert.throws(() => api.restoreBackup({...saved, services:{budget:{unrelated:'[]'}}}));
const before = new Map(entries);
failManifest = true;
assert.throws(() => api.restoreBackup(saved), /quota/);
assert.deepEqual(entries, before);
failManifest = false;
api.reset('budget');
assert.equal(budget.getItem('myBudgetData'), null);
api.restoreBackup(saved, 'budget');
assert.deepEqual(JSON.parse(budget.getItem('myBudgetData')),transaction);
api.recover('budget');
assert.equal(budget.getItem('myBudgetData'), null);
assert.equal(entries.get('unrelated'), 'private');
console.log('Migration, namespace isolation, duplicate rejection, backup, quota rollback, reset and recovery passed.');
