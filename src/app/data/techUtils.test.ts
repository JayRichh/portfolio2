import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectData } from './projectData';
import { filterProjectsByTech, techFacets } from './techUtils';

test('every offered filter returns exactly the number of projects it promises', () => {
  const selections: string[][] = [[], ['React'], ['React', 'TypeScript']];
  for (const selected of selections) {
    const facets = techFacets(projectData, selected);
    assert.equal(new Set(facets.map(f => f.name)).size, facets.length);
    for (const { name, count } of facets) {
      assert.equal(filterProjectsByTech(projectData, [...new Set([...selected, name])]).length, count, `${selected} + ${name}`);
    }
  }
});

test('filters keep their order as others are picked, and none is empty to begin with', () => {
  const names = (selected: string[]) => techFacets(projectData, selected).map(f => f.name);
  assert.deepEqual(names(['React']), names([]));
  assert.ok(techFacets(projectData, []).every(f => f.count > 0));
});
