import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  array, createBurger, deleteBurger, getBurgerById, getBurgers, updateBurger,
} from '../src/models/burgerModel.js';

const initial = structuredClone(array);
const special = {
  name: 'Harbor Burger',
  description: 'Beef and cheddar',
  price: 2590,
  category: 'Beef',
  available: true,
  image: 'assets/classic.webp',
};

// The model reassigns its exported array on writes. Restore the current binding.
afterEach(() => {
  array.splice(0, array.length, ...structuredClone(initial));
});

test('the initial menu has six distinct positive integer IDs', () => {
  const ids = getBurgers().map(burger => burger.id);
  assert.equal(ids.length, 6);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(id => Number.isSafeInteger(id) && id > 0));
});

test('lookup by ID returns the matching burger', () => {
  assert.equal(getBurgerById(2).name, 'Midnight Catch');
});

test('name search ignores case and surrounding whitespace', () => {
  assert.deepEqual(getBurgers('  cLaSsIc ').map(b => b.name), ['Rusty Classic']);
});

test('description search finds ingredients absent from the name', () => {
  assert.deepEqual(getBurgers('AVOCADO').map(b => b.name), ['Kelp Garden']);
});

test('blank search returns the full menu and an unmatched search returns an empty list', () => {
  assert.deepEqual(getBurgers('  '), initial);
  assert.deepEqual(getBurgers('no-such-burger'), []);
});

test('successive creations store both burgers with unique IDs', () => {
  const first = createBurger(special);
  const second = createBurger({ ...special, name: 'Harbor Double' });
  assert.deepEqual(getBurgerById(first.id), { ...special, id: first.id });
  assert.deepEqual(getBurgerById(second.id), second);
  assert.equal(new Set(getBurgers().map(b => b.id)).size, initial.length + 2);
});

test('update replaces just the requested item and keeps its ID', () => {
  const expected = { ...special, id: 2 };
  assert.deepEqual(updateBurger(2, special), expected);
  assert.deepEqual(getBurgers(), initial.map(b => b.id === 2 ? expected : b));
});

test('delete removes only the requested burger', () => {
  assert.equal(deleteBurger(1), true);
  assert.equal(getBurgerById(1), undefined);
  assert.deepEqual(getBurgers(), initial.filter(b => b.id !== 1));
});

test('a missing ID cannot be read, updated or deleted', () => {
  assert.equal(getBurgerById(999), undefined);
  assert.equal(updateBurger(999, special), undefined);
  assert.equal(deleteBurger(999), false);
  assert.deepEqual(getBurgers(), initial);
});

test('after deleting the newest burger, a new ID may be reused but cannot collide', () => {
  const removed = createBurger(special);
  assert.equal(deleteBurger(removed.id), true);
  const next = createBurger({ ...special, name: 'New special' });
  assert.ok(Number.isSafeInteger(next.id) && next.id > 0);
  assert.ok(!initial.some(b => b.id === next.id));
  assert.equal(getBurgerById(next.id).name, 'New special');
  assert.equal(getBurgers().length, initial.length + 1);
});
