import {useEffect} from 'react';

export type Handoff = {username: string; year: number; ready: boolean};

export function HandoffNotice({handoff, en, onDone}: {handoff?: Handoff; en: boolean; onDone: () => void}) {
  const ready = handoff?.ready;
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(onDone, 6000);
    return () => window.clearTimeout(timer);
  }, [ready]);

  return (
    <div role="status">
      {handoff && (
        <p className="handoff-notice">
          {ready
            ? (en
              ? `Picked up where you left off: @${handoff.username}’s ${handoff.year} recap.`
              : `이전 브라우저에서 입력한 @${handoff.username}님의 ${handoff.year}년 결산으로 바로 이동했어요.`)
            : (en
              ? `Opening @${handoff.username}’s ${handoff.year} recap from your other browser.`
              : `이전 브라우저에서 입력한 @${handoff.username}님의 ${handoff.year}년 결산을 불러오고 있어요.`)}
        </p>
      )}
    </div>
  );
}
