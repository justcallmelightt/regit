'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { identityCriteriaLabel, identityRarityLabel, type Identity } from '../lib/personal-recap';
import { Mark } from './mark';
import { drawMotif } from './recap-art';

type SceneProps = { en: boolean; reduce: boolean | null };
export function MiracleIntro({ en }: { en: boolean }) {
  const [finished, setFinished] = useState(false);
  const messages = [
    { opening: en ? 'Your identity is' : '당신의 유형은', ending: en ? ' special.' : ' 특별합니다.', start: .9, resume: 3.65, end: 4.45, fade: 5.3 },
    { opening: en ? 'You' : '당신은', ending: en ? ' contributed to the world.' : ' 세상에 기여했습니다.', start: 6.25, resume: 9, end: 10.5, fade: 11.4 },
  ];
  if (finished) return null;

  return <div className="miracle-intro" onAnimationEnd={event => {
    if (event.target === event.currentTarget) setFinished(true);
  }}>
    {messages.map(({ opening, ending, start, resume, end, fade }, messageIndex) => (
      <p key={messageIndex} className="miracle-intro-message" aria-label={opening + ' ...' + ending}
        style={{ animationDelay: `${fade}s` }}>
        {Array.from(opening, (letter, index) => (
          <span key={index} aria-hidden="true" style={{ animationDelay: `${start + index * .75 / Math.max(opening.length - 1, 1)}s` }}>{letter}</span>
        ))}
        {' '}
        {Array.from('...', (dot, index) => (
          <span key={`dot-${index}`} aria-hidden="true" style={{ animationDelay: `${resume - 1.9 + index * .15}s` }}>{dot}</span>
        ))}
        {Array.from(ending, (letter, index) => (
          <span key={opening.length + index} aria-hidden="true" style={{ animationDelay: `${resume + index * (end - resume) / Math.max(ending.length - 1, 1)}s` }}>{letter}</span>
        ))}
        <i aria-hidden="true" style={{ animationDelay: `${start}s` }} />
      </p>
    ))}
    <button className="miracle-intro-skip" onClick={() => setFinished(true)}>
      {en ? 'Skip intro' : '연출 건너뛰기'} <span aria-hidden="true">→</span>
    </button>
  </div>;
}

export function IdentityScene({ identity, daily, en, reduce, additional, onSave }: SceneProps & { identity: Identity; daily: number[]; additional?: boolean; onSave: () => void }) {
  const rarity = identityRarityLabel(identity.id, en);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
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
    if (reduce || paused) {
      drawMotif(ctx, identity.id, daily, reduce ? undefined : elapsed.current);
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
  }, [identity.id, daily, paused, reduce]);
  const illuminateFromButton = (button: HTMLButtonElement) => {
    const art = canvas.current?.getBoundingClientRect();
    if (identity.id !== 'steady' || reduce || paused || !art?.width || !art.height) return;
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
    <button type="button" className="identity-art-control" disabled={!!reduce}
      aria-label={en ? 'Pause graphic motion' : '그래픽 움직임 일시 정지'} aria-pressed={paused}
      onPointerMove={event => {
        if (reduce || paused || event.pointerType === 'touch') return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (identity.id === 'steady') return;
        pointerX.set((event.clientX - bounds.left - bounds.width / 2) * .085);
        pointerY.set((event.clientY - bounds.top - bounds.height / 2) * .085);
      }}
      onPointerLeave={resetPointer}
      onClick={() => { lightTarget.current = null; light.current.strength = 0; resetPointer(); setPaused(value => !value); }}>
      <motion.span className="identity-art-pointer" style={reduce ? undefined : { x, y }}>
        <span className="identity-art-loop" data-paused={paused}>
          <canvas width={720} height={540} className={reduce ? 'identity-art' : 'identity-art identity-art-animated'} ref={canvas} aria-hidden="true" />
        </span>
      </motion.span>
      {!reduce && <span className="identity-art-state" aria-hidden="true">{paused ? '▷' : 'Ⅱ'}</span>}
    </button>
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
