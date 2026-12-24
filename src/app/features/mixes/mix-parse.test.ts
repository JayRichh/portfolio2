import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanTitle, formatTime, parseTracklist, ridge, RIDGE_POINTS, splitTitle } from './mix-parse';

test('parseTracklist reads each time format used on SoundCloud, and drops headings and repeats', () => {
  const tracks = parseTracklist('TRACKLIST:\n00:00 - Breathe - Wallabee\n\n  1:15:09 Keepsakes - Wot\n1:15:09 Keepsakes - Wot\nBicep – Chroma');
  assert.deepEqual(tracks, [
    { at: 0, name: 'Breathe - Wallabee' },
    { at: 4509, name: 'Keepsakes - Wot' },
    { at: null, name: 'Bicep – Chroma' }
  ]);
});

test('ridge has a fixed length and stays inside 0..1', () => {
  const r = ridge(Array.from({ length: 1800 }, (_, i) => 70 + 60 * Math.sin(i / 90)), 140);
  assert.equal(r.length, RIDGE_POINTS);
  assert.ok(Math.min(...r) === 0 && Math.max(...r) === 1);
  assert.ok(ridge([5, 5, 5], 140).every(v => v >= 0 && v <= 1));
});

test('titles and times', () => {
  assert.equal(cleanTitle('boppin #11 - jungle \\ dnb \\breakcore mix'), 'boppin #11 - jungle / dnb / breakcore mix');
  assert.deepEqual(splitTitle('Vol.2: Meditations (Organic House / Dub)', 'Electronic'), { name: 'Vol.2: Meditations', style: 'Organic House / Dub' });
  assert.deepEqual(splitTitle('after hours - deep minimal', 'Electronic'), { name: 'after hours', style: 'deep minimal' });
  assert.deepEqual(splitTitle('haus', 'Deep House'), { name: 'haus', style: 'Deep House' });
  assert.equal(formatTime(4509), '1:15:09');
  assert.equal(formatTime(167), '2:47');
});
