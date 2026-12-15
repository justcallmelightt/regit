'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import type { Identity } from '../lib/personal-recap';
import { Mark } from './mark';
import { drawMotif } from './recap-art';

type SceneProps = { en: boolean; reduce: boolean | null };
export function IdentityScene({ identity, daily, en, reduce, onSave }: SceneProps & { identity: Identity; daily: number[]; onSave: () => void }) {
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
      drawMotif(ctx!, identity.id, daily, elapsed.current);
      frame = requestAnimationFrame(render);
    }
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [identity.id, daily, paused, reduce]);
  return <article className={`personal-identity identity-${identity.id}`}>
    <button type="button" className="identity-art-control" disabled={!!reduce}
      aria-label={en ? 'Pause graphic motion' : '그래픽 움직임 일시 정지'} aria-pressed={paused}
      onPointerMove={event => {
        if (reduce || paused || event.pointerType === 'touch') return;
        const bounds = event.currentTarget.getBoundingClientRect();
        pointerX.set((event.clientX - bounds.left - bounds.width / 2) * .085);
        pointerY.set((event.clientY - bounds.top - bounds.height / 2) * .085);
      }}
      onPointerLeave={resetPointer}
      onClick={() => { resetPointer(); setPaused(value => !value); }}>
      <motion.span className="identity-art-pointer" style={reduce ? undefined : { x, y }}>
        <span className="identity-art-loop" data-paused={paused}>
          <canvas width={720} height={540} className={reduce ? 'identity-art' : 'identity-art identity-art-animated'} ref={canvas} aria-hidden="true" />
        </span>
      </motion.span>
      {!reduce && <span className="identity-art-state" aria-hidden="true">{paused ? '▷' : 'Ⅱ'}</span>}
    </button>
    <div className="identity-copy">
      <p className="personal-label identity-label"><Mark /><span>Identity</span></p>
      <h2>{en ? identity.en : identity.ko}</h2>
      <p>{identity.evidence[en ? 1 : 0]}</p>
      <p className="identity-note">{en ? 'A playful reading of your GitHub activity.' : 'GitHub 활동 패턴을 가볍게 해석한 결과입니다.'}</p>
      <button type="button" className="identity-save" onClick={onSave}>{en ? 'Save identity poster ↗' : '유형 포스터 저장 ↗'}</button>
    </div>
  </article>;
}
