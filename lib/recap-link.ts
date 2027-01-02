import {identityPreviews, type Recap} from './demo.ts';

export const usernamePattern = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i;

export function homePath(en: boolean) {
  return en ? '/en' : '/';
}

export function recapPath(recap: Recap, en: boolean) {
  const params = new URLSearchParams();
  if (recap.source === 'sample') {
    const preview = Object.entries(identityPreviews).find(([, example]) => example === recap)?.[0];
    if (preview) params.set('identity', preview);
    else params.set('demo', '1');
  } else {
    params.set('user', recap.username);
    params.set('year', String(recap.year));
  }
  return `${homePath(en)}?${params}`;
}

// The link opened in Chrome carries whatever has been typed so far.
export function formPath(username: string, year: number, en: boolean) {
  const login = username.trim();
  return usernamePattern.test(login)
    ? `${homePath(en)}?${new URLSearchParams({user: login, year: String(year)})}`
    : homePath(en);
}

// Marks a recap opened from another browser, so the page can say where it came from.
export function asHandoff(href: string) {
  const url = new URL(href);
  if (url.searchParams.has('user')) url.searchParams.set('from', 'browser');
  return url.href;
}

export function withoutQuery(href: string) {
  const url = new URL(href);
  url.search = '';
  url.hash = '';
  return url.href;
}
