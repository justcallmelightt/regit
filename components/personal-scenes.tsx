'use client';
import { useEffect, useRef } from 'react';
import type { Identity } from '../lib/personal-recap';
import { Mark } from './mark';
import { drawMotif } from './recap-art';

type SceneProps = { en: boolean; reduce: boolean | null };
export function IdentityScene({ identity, daily, en, reduce, onSave }: SceneProps & { identity: Identity; daily: number[]; onSave: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) drawMotif(ctx, identity.id, daily);
  }, [identity.id, daily]);
  return <article className={`personal-identity identity-${identity.id}`}>
    <canvas width={720} height={540} className={reduce ? 'identity-art' : 'identity-art identity-art-animated'} ref={canvas} aria-hidden="true" />
    <div className="identity-copy">
      <p className="personal-label identity-label"><Mark /><span>Identity</span></p>
      <h2>{en ? identity.en : identity.ko}</h2>
      <p>{identity.evidence[en ? 1 : 0]}</p>
      <p className="identity-note">{en ? 'A playful reading of your GitHub activity.' : 'GitHub 활동 패턴을 가볍게 해석한 결과입니다.'}</p>
      <button type="button" className="identity-save" onClick={onSave}>{en ? 'Save identity poster ↗' : '유형 포스터 저장 ↗'}</button>
    </div>
  </article>;
}
