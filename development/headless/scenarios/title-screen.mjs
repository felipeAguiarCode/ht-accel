import assert from 'node:assert/strict';
import { clippedText, withStorage } from '../driver.mjs';

export default async function titleScreen(game, { name = 'TESTE', reduced = 'false' } = {}) {
  if (reduced === 'true') await game.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await withStorage(game, { 'rosso-circuit': 'forja-solar', 'rosso-driver-name': name });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.sleep(1800);
  assert.equal(await game.screen(), 'title');

  const layout = await game.evaluate('(() => { const img = document.querySelector(".cab-logo img"); const bounds = sel => document.querySelector(sel).getBoundingClientRect(); return { width: img.naturalWidth, height: img.naturalHeight, logo: bounds(".cab-logo").bottom, actionTop: bounds(".cab-title-start").top, actionBottom: bounds(".cab-title-start").bottom, foot: bounds(".cab-title-foot").top, text: document.querySelector("#garage").innerText }; })()');
  assert.deepEqual([layout.width, layout.height], [3270, 1399]);
  assert.ok(layout.logo < layout.actionTop && layout.actionBottom < layout.foot, JSON.stringify(layout));
  assert.doesNotMatch(layout.text, /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u);
  assert.deepEqual(await clippedText(game, '#garage', { boxSelector: 'body' }), []);
  await game.shot('title');

  await game.press('Enter', 400);
  const credit = await game.evaluate("document.querySelector('.cab-credit').textContent");
  const label = await game.evaluate("document.querySelector('.cab-press').textContent");
  assert.match(credit, /CREDIT 01/);
  assert.match(label, /TO START/);
  await game.evaluate("document.querySelector('.cab-press').click()");
  await game.sleep(1400);
  assert.equal(await game.screen(), name ? 'mode' : 'license');
  await game.shot('title-next');
}
