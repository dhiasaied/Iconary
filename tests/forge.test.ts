import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, ICONS } from '../src/app/icons/library.ts';
import { makeIcon } from '../src/app/icons/icon.ts';
import { gridAt, trace, sampleGrid } from '../src/app/icons/contour.ts';
import { box, circle, cut } from '../src/app/icons/sdf.ts';
import { forge } from '../src/app/forge/forge.ts';
import { PACKS } from '../src/app/forge/packs.ts';

const icons = ICONS.map(makeIcon);

test('icon ids are unique and every category is filled', () => {
  assert.equal(new Set(ICONS.map((i) => i.id)).size, ICONS.length);
  for (const c of CATEGORIES) assert.ok(ICONS.some((i) => i.category === c.id), c.id);
});

test('every icon stays inside its drawing area and has valid path data', () => {
  for (const icon of icons) {
    for (const layer of [icon.main, icon.accent]) {
      if (!layer) continue;
      assert.match(layer.path, /^M[-\d.]/, icon.name);
      assert.doesNotMatch(layer.path, /NaN|Infinity/, icon.name);
      for (const [x, y] of layer.loops.flat()) assert.ok(x > -0.3 && x < 24.3 && y > -0.3 && y < 24.3, `${icon.name} ${x} ${y}`);
    }
  }
});

test('a ring keeps its hole and its real distances', () => {
  const icon = makeIcon({ id: 'r', name: 'r', main: cut(circle(12, 12, 9), circle(12, 12, 4)) });
  assert.equal(icon.main.loops.length, 2);
  assert.ok(Math.abs(gridAt(icon.main.grid, 12, 5.5) + 2.5) < 0.05);
  assert.ok(gridAt(icon.main.grid, 12, 12) > 3.9);
});

test('outlines survive the trip through plain points', () => {
  const loops = trace(sampleGrid(box(12, 12, 14, 10, 2), 121));
  const back = makeIcon({ id: 'b', name: 'b', main: loops });
  assert.ok(Math.abs(gridAt(back.main.grid, 12, 12) + 5) < 0.05);
});

for (const pack of PACKS) {
  test(`${pack.name}: all icons become valid meshes`, () => {
    let most = 0, time = 0;
    for (const icon of icons) {
      const t = performance.now();
      const { parts, depth } = forge(icon, pack.id);
      time += performance.now() - t;
      assert.ok(depth > 0.5 && depth < 14, `${icon.name} depth ${depth}`);
      let triangles = 0;
      for (const { mesh } of parts) {
        assert.ok(mesh.position.every(Number.isFinite) && mesh.normal.every(Number.isFinite), icon.name);
        const count = mesh.position.length / 3;
        assert.ok(mesh.index.every((i) => i < count), icon.name);
        triangles += mesh.index.length / 3;
      }
      most = Math.max(most, triangles);
      assert.ok(parts.some((p) => p.role === 'main'), icon.name);
      if (icon.accent) assert.ok(parts.some((p) => p.role === 'accent'), `${icon.name} accent`);
      assert.ok(triangles < 60000, `${icon.name} has ${triangles} triangles`);
    }
    console.log(`   ${pack.name}: up to ${most} triangles, ${(time / icons.length).toFixed(1)} ms each`);
  });
}
