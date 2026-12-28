import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const css = readFileSync(new URL('../src/styles/cabinet.css', import.meta.url), 'utf8');
const menu = readFileSync(new URL('../src/ui/arcadeMenu.ts', import.meta.url), 'utf8');
const rule = (selector: string) => {
  const at = css.indexOf(`${selector} {`);
  assert.ok(at >= 0, selector);
  return css.slice(at, css.indexOf('}', at));
};

// Found by the menus scenario of the headless harness (R286): two lines the menus cut at the edge.

test('the prompt band wraps long text onto more lines instead of cutting it', () => {
  const span = rule('.cab-prompt span');
  assert.match(span, /line-clamp: 3/);
  // The band grows upward from just over the carousel instead of having a fixed height.
  const band = rule('.cab-prompt');
  assert.match(band, /bottom: calc\(var\(--u\) \* 35\)/);
  assert.match(band, /min-height:/);
  assert.doesNotMatch(span, /white-space: nowrap/);
  assert.doesNotMatch(span, /text-overflow: ellipsis/);
});
