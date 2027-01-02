import test from 'node:test';
import assert from 'node:assert/strict';

import {browserPlatform, chromeUrl, isIOS} from '../lib/browser-handoff.ts';
import {demo, identityPreviews} from '../lib/demo.ts';
import {asHandoff, formPath, recapPath, withoutQuery} from '../lib/recap-link.ts';

const link = 'https://regit0.vercel.app/en?user=octocat&year=2026';

test('opens the same recap directly in Chrome on each platform', () => {
  assert.equal(chromeUrl(link, 'ios'), 'googlechromes://regit0.vercel.app/en?user=octocat&year=2026');
  assert.equal(chromeUrl(link, 'desktop'), `google-chrome:${link}`);
  // Browsers normalize the address before handing it over, so it must survive parsing unchanged.
  assert.equal(new URL(chromeUrl(link, 'desktop')).href, `google-chrome:${link}`);
  const android = chromeUrl(link, 'android');
  assert.ok(android.startsWith('intent://regit0.vercel.app/en?user=octocat&year=2026#Intent;scheme=https;package=com.android.chrome;'));
  assert.ok(android.includes(`S.browser_fallback_url=${encodeURIComponent(link)};end`));
});

test('recognizes Chrome, other browsers and in-app browsers', () => {
  const chrome = 'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/159.0.0.0 Safari/537.36';
  const safari = 'Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Version/27.0 Safari/605.1.15';
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X)';
  assert.equal(browserPlatform(chrome, 0), 'chrome');
  assert.equal(browserPlatform(`${chrome} Edg/159.0.0.0`, 0), 'desktop');
  assert.equal(browserPlatform(safari, 0), 'desktop');
  assert.equal(browserPlatform(safari, 5), 'ios');
  assert.equal(browserPlatform(`${iphone} CriOS/159.0`, 5), 'chrome');
  assert.equal(browserPlatform(`${iphone} KAKAOTALK 11.0`, 5), 'ios');
  assert.equal(browserPlatform('Linux; Android 16 Chrome/159 Mobile KAKAOTALK/11', 5), 'android');
  assert.equal(isIOS(`${iphone} CriOS/159.0`, 5), true);
});

test('keeps the recap, year and language in the address', () => {
  assert.equal(recapPath({...demo, source: 'github', username: 'octocat', year: 2025}, true), '/en?user=octocat&year=2025');
  assert.equal(recapPath(demo, false), '/?demo=1');
  const [name, example] = Object.entries(identityPreviews)[0];
  assert.equal(recapPath(example, false), `/?identity=${name}`);
  assert.equal(formPath(' octocat ', 2026, true), '/en?user=octocat&year=2026');
  assert.equal(formPath('not a name', 2026, false), '/');
});

test('removes the username before an address reaches analytics', () => {
  assert.equal(withoutQuery(`${link}#top`), 'https://regit0.vercel.app/en');
});

test('marks a handoff only when a recap was entered', () => {
  assert.equal(asHandoff(link), `${link}&from=browser`);
  assert.equal(asHandoff('https://regit0.vercel.app/en'), 'https://regit0.vercel.app/en');
});
