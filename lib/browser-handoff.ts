type Platform = 'chrome' | 'ios' | 'android' | 'desktop';

export function isIOS(agent: string, touchPoints: number) {
  // iPadOS reports itself as a Mac, so the touch screen tells them apart.
  return /iPhone|iPad|iPod/.test(agent) || (agent.includes('Macintosh') && touchPoints > 1);
}

export function browserPlatform(agent: string, touchPoints: number): Platform {
  const otherBrowser = /Edg|OPR|SamsungBrowser|DuckDuckGo|Firefox|FBAN|FBAV|Instagram|KAKAOTALK|NAVER|; wv\)/;
  if (/CriOS|Chrome\//.test(agent) && !otherBrowser.test(agent)) return 'chrome';
  if (isIOS(agent, touchPoints)) return 'ios';
  return agent.includes('Android') ? 'android' : 'desktop';
}

export function chromeUrl(href: string, platform: Exclude<Platform, 'chrome'>) {
  const {protocol} = new URL(href);
  if (platform === 'ios') return href.replace(/^http/, 'googlechrome');
  if (platform === 'android') {
    return `intent:${href.slice(protocol.length)}#Intent;scheme=${protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
  }
  // No slashes after the scheme: browsers rewrite "google-chrome://https://" and drop the inner colon.
  return `google-chrome:${href}`;
}
