import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardSrcset, toWebp, toWebpAt } from './webp';

test('toWebp and toWebpAt map raster images to their WebP files', () => {
  assert.equal(toWebp('/images/a.JPG'), '/images/a.webp');
  assert.equal(toWebpAt('/images/a.png', 640), '/images/a-640.webp');
});

test('cardSrcset lists card widths and skips images with no WebP', () => {
  assert.equal(cardSrcset('/images/a.jpg'), '/images/a-320.webp 320w, /images/a-640.webp 640w, /images/a-960.webp 960w, /images/a.webp 1280w');
  assert.equal(cardSrcset('/images/a.svg'), null);
});
