import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from './escape-html';

test('escapeHtml escapes markup and handles empty values', () => {
  assert.equal(escapeHtml(`<a href="x" onclick='y'>&</a>`), '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;&#x2F;a&gt;');
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(undefined), '');
  assert.equal(escapeHtml(42), '42');
});
