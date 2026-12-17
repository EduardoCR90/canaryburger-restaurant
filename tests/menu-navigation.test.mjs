import test from 'node:test';
import assert from 'node:assert/strict';
import { categoryAnchor, menuDestination } from '../src/lib/menu-categories.mjs';

test('category URL remains the same after title, language or order changes', () => {
  const id = 'cTU41xWA94lxe7FPX3m42A';
  assert.equal(categoryAnchor({ _id: id, name: 'Opciones vegetarianas' }), 'opciones-vegetarianas');
  assert.equal(categoryAnchor({ _id: id, name: 'Veggie options' }), 'opciones-vegetarianas');
});

test('same-name categories keep unique URLs and older labels remain usable', () => {
  const a = categoryAnchor({ _id: 'a', name: 'Crème & café' });
  const b = categoryAnchor({ _id: 'b', name: 'Creme café' });
  assert.equal(a, 'creme-cafe--a');
  assert.notEqual(a, b);
  const categories = [{ id: 'a', anchor: 'menu-nuevo--a' }, { id: 'b', anchor: b }];
  for (const hash of ['#' + a, '#categoria-a', '#menu-nuevo--a'])
    assert.deepEqual(menuDestination(hash, categories), { view: 'category', id: 'a' });
  assert.deepEqual(menuDestination('#toda-la-carta', categories), { view: 'all' });
  assert.deepEqual(menuDestination('#categorias', categories), { view: 'categories' });
  assert.equal(menuDestination('#contenido', categories), null);
  assert.equal(menuDestination('#unknown--a', [{ id: 'a', anchor: 'pinned-slug' }]), null);
});
