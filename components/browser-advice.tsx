import {useEffect, useState} from 'react';

import {browserPlatform, chromeUrl} from '@/lib/browser-handoff';
import {asHandoff, formPath} from '@/lib/recap-link';

export function BrowserAdvice({username, year, en}: {username: string; year: number; en: boolean}) {
  const [platform, setPlatform] = useState<ReturnType<typeof browserPlatform>>();
  const [step, setStep] = useState<'open' | 'opened' | 'copied' | 'manual'>('open');
  useEffect(() => setPlatform(browserPlatform(navigator.userAgent, navigator.maxTouchPoints)), []);
  useEffect(() => setStep('open'), [username, year]);

  if (!platform || platform === 'chrome') return null;
  const href = new URL(formPath(username, year, en), window.location.origin).href;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(href);
      setStep('copied');
    } catch {
      setStep('manual');
    }
  };

  return (
    <div className="browser-advice">
      <p>
        {en ? 'Best experienced in Google Chrome.' : 'Google Chrome에서 가장 쾌적합니다.'}{' '}
        <a href={chromeUrl(asHandoff(href), platform)} onClick={() => setStep('opened')}>
          {en ? 'Open in Chrome' : 'Chrome에서 열기'} <span aria-hidden="true">↗</span>
        </a>
      </p>
      <div role="status">
        {step === 'opened' && (
          <p>
            {en ? 'Didn’t open?' : '열리지 않았나요?'}{' '}
            <button type="button" onClick={copy}>{en ? 'Copy link' : '링크 복사'}</button>
          </p>
        )}
        {step === 'copied' && <p>{en ? 'Copied. Paste it into Chrome.' : '복사했습니다. Chrome 주소창에 붙여넣어 주세요.'}</p>}
      </div>
      {step === 'manual' && (
        <input readOnly value={href} aria-label={en ? 'Link to copy' : '복사할 링크'}
          onFocus={event => event.currentTarget.select()}/>
      )}
    </div>
  );
}
