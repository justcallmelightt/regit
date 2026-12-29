'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { identityCriteriaLabel, identityRarityLabel, type Identity } from '../lib/personal-recap';
import { Mark } from './mark';
import { drawMotif } from './recap-art';

type SceneProps = { en: boolean; reduce: boolean | null };
export function MiracleIntro({ en }: { en: boolean }) {
  const [finished, setFinished] = useState(false);
  const intro = useRef<HTMLDivElement>(null);
  // Turn letters on from the intro's own clock. One short CSS animation per letter
  // could leave a letter unpainted in the browser.
  useEffect(() => {
    const letters = Array.from(intro.current?.querySelectorAll<HTMLElement>('[data-at]') ?? []);
    const clock = intro.current?.getAnimations()[0];
    let frame = 0;
    const type = () => {
      const seconds = clock ? Number(clock.currentTime ?? 0) / 1000 : Infinity;
      let waiting = false;
      letters.forEach(letter => {
        if (seconds >= Number(letter.dataset.at)) letter.style.visibility = 'visible';
        else waiting = true;
      });
      if (waiting) frame = requestAnimationFrame(type);
    };
    type();
    return () => cancelAnimationFrame(frame);
  }, []);
  const messages = [
    { opening: en ? 'Your identity is' : '당신의 유형은', ending: en ? ' special.' : ' 특별합니다.', start: .9, resume: 3.65, end: 4.45, fade: 5.3 },
    { opening: en ? 'You' : '당신은', ending: en ? ' contributed to the world.' : ' 세상에 기여했습니다.', start: 6.25, resume: 9, end: 10.5, fade: 12 },
  ];
  if (finished) return null;
  const finale = messages[messages.length - 1];

  return <div ref={intro} className="miracle-intro" onAnimationEnd={event => {
    if (event.target === event.currentTarget) setFinished(true);
  }}>
    {messages.map(({ opening, ending, start, resume, end, fade }, messageIndex) => (
      <p key={messageIndex} className="miracle-intro-message" aria-label={opening + ' ...' + ending}
        style={{ '--miracle-fade': `${fade}s` } as CSSProperties}>
        {Array.from(opening, (letter, index) => (
          <span key={index} aria-hidden="true" data-at={start + index * .75 / Math.max(opening.length - 1, 1)}>{letter}</span>
        ))}
        {' '}
        {Array.from('...', (dot, index) => (
          <span key={`dot-${index}`} aria-hidden="true" data-at={resume - 1.9 + index * .15}>{dot}</span>
        ))}
        {Array.from(ending, (letter, index) => (
          <span key={opening.length + index} aria-hidden="true" data-at={resume + index * (end - resume) / Math.max(ending.length - 1, 1)}>{letter}</span>
        ))}
        <i aria-hidden="true" style={{ animationDelay: `${start}s` }} />
      </p>
    ))}
    <p className="miracle-intro-message miracle-intro-light" aria-hidden="true" style={{ '--miracle-fade': `${finale.fade}s` } as CSSProperties}>
      {Array.from(finale.opening, (letter, index) => <span key={index}>{letter}</span>)}
      {' '}
      {Array.from('...' + finale.ending, (letter, index) => <span key={`rest-${index}`}>{letter}</span>)}
      <i style={{ background: 'none' }} />
    </p>
    <button className="miracle-intro-skip" onClick={() => setFinished(true)}>
      {en ? 'Skip intro' : '연출 건너뛰기'} <span aria-hidden="true">→</span>
    </button>
  </div>;
}

export function IdentityMotif({id, daily}: {id: Identity['id']; daily: number[]}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) drawMotif(ctx, id, daily, undefined, undefined, true);
  }, [id, daily]);
  return <canvas ref={canvas} width={720} height={540} aria-hidden="true"/>;
}

export function IdentityScene({ identity, daily, en, reduce, additional, onSave }: SceneProps & { identity: Identity; daily: number[]; additional?: boolean; onSave: () => void }) {
  const rarity = identityRarityLabel(identity.id, en);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, { stiffness: 220, damping: 30 });
  const y = useSpring(pointerY, { stiffness: 220, damping: 30 });
  const resetPointer = () => {
    pointerX.set(0);
    pointerY.set(0);
  };
  const elapsed = useRef(0);
  const lightTarget = useRef<{ x: number; y: number } | null>(null);
  const light = useRef({ x: 360, y: 270, strength: 0, startedAt: 0 });
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    if (reduce) {
      drawMotif(ctx, identity.id, daily);
      return;
    }
    let frame = 0;
    let previous: number | undefined;
    function render(timestamp: number) {
      if (previous !== undefined) elapsed.current += Math.min(timestamp - previous, 50) / 1000;
      previous = timestamp;
      const target = lightTarget.current;
      const current = light.current;
      current.strength += ((target ? 1 : 0) - current.strength) * .16;
      drawMotif(ctx!, identity.id, daily, elapsed.current, current);
      frame = requestAnimationFrame(render);
    }
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [identity.id, daily, reduce]);
  const illuminateFromButton = (button: HTMLButtonElement) => {
    const art = canvas.current?.getBoundingClientRect();
    if (identity.id !== 'steady' || reduce || !art?.width || !art.height) return;
    const bounds = button.getBoundingClientRect();
    const origin = {
      x: (bounds.left + bounds.width / 2 - art.left) * 720 / art.width,
      y: (bounds.top + bounds.height / 2 - art.top) * 540 / art.height,
    };
    lightTarget.current = origin;
    Object.assign(light.current, origin, { startedAt: elapsed.current });
  };
  const clearButtonLight = () => { lightTarget.current = null; };
  return <article className={`personal-identity identity-${identity.id}`}>
    <div className="identity-art-region"
      onPointerMove={event => {
        if (reduce || event.pointerType === 'touch') return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (identity.id === 'steady') return;
        pointerX.set((event.clientX - bounds.left - bounds.width / 2) * .085);
        pointerY.set((event.clientY - bounds.top - bounds.height / 2) * .085);
      }}
      onPointerLeave={resetPointer}>
      <motion.span className="identity-art-pointer" style={reduce ? undefined : { x, y }}>
        <span className="identity-art-loop">
          <canvas width={720} height={540} className={reduce ? 'identity-art' : 'identity-art identity-art-animated'} ref={canvas} aria-hidden="true" />
        </span>
      </motion.span>
    </div>
    <div className="identity-copy">
      <p className="personal-label identity-label"><Mark /><span>{additional ? (en ? 'Also reflected in your year' : '함께 나타난 유형') : 'Identity'}</span>{rarity && <span className="identity-rarity">{rarity}</span>}</p>
      <h2>{en ? identity.en : identity.ko}</h2>
      <p>{identity.evidence[en ? 1 : 0]}</p>
      <details className="identity-criteria">
        <summary>{en ? 'Qualification criteria' : '선정 조건'}</summary>
        <p>{identityCriteriaLabel(identity.id, en)}</p>
      </details>
      <p className="identity-note">{en ? 'A playful reading of your GitHub activity.' : 'GitHub 활동 패턴을 가볍게 해석한 결과입니다.'}</p>
      <div className="identity-actions"><button type="button" className="identity-save" onClick={onSave}
        onPointerEnter={event => { if (event.pointerType !== 'touch') illuminateFromButton(event.currentTarget); }}
        onPointerLeave={event => { if (!event.currentTarget.matches(':focus-visible')) clearButtonLight(); }}
        onFocus={event => illuminateFromButton(event.currentTarget)}
        onBlur={event => { if (!event.currentTarget.matches(':hover')) clearButtonLight(); }}>{en ? 'Save identity poster ↗' : '유형 포스터 저장 ↗'}</button>
        <a className="identity-explore-link" href="/identity-preview">{en ? 'Explore all identities ↗' : '다른 유형 둘러보기 ↗'}</a>
      </div>
    </div>
  </article>;
}
