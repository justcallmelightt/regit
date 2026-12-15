'use client';
import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import type { Recap } from '../lib/demo';
import type { Identity, peakMoment } from '../lib/personal-recap';
import { drawMotif } from './recap-art';

type SceneProps = { en: boolean; reduce: boolean | null };
const ease = [.22, 1, .36, 1] as const;

export function MainCharacter({ repos, en, reduce }: SceneProps & { repos: Recap['repos'] }) {
  const [winner, ...others] = repos;
  if (!winner) return null;
  const tied = others.some(repo => repo.count === winner.count);
  return <article className="personal-project">
    <p className="personal-label">{en ? (tied ? 'JOINT TOP PROJECT' : 'PROJECT OF THE YEAR') : (tied ? '공동 최다 기여 프로젝트' : '올해의 대표 프로젝트')}</p>
    <motion.div className="project-reveal"
      initial={reduce ? false : { scale: .86, y: 22 }}
      animate={{ scale: 1, y: 0 }}
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 210, damping: 29, delay: .38 }}>
      {!reduce && others.map((repo, i) => <motion.span key={i} aria-hidden="true" className="project-candidate"
        initial={{ x: i % 2 ? '22%' : '-22%', y: i % 2 ? 58 : -58, opacity: .8 }}
        animate={{ x: i % 2 ? '105%' : '-105%', opacity: 0 }}
        transition={{ duration: .72, delay: .28 + i * .08, ease }}>{repo.name}</motion.span>)}
      <h2 className={winner.name.length > 28 ? 'project-name project-name-long' : 'project-name'}>{winner.name}</h2>
    </motion.div>
    <div className="project-facts">
      <strong>{winner.count.toLocaleString(en ? 'en-US' : 'ko-KR')} <small>{en ? 'commit contributions' : '커밋 기여'}</small></strong>
      <p>{winner.description}</p>
    </div>
  </article>;
}

export function ExtraordinaryDay({ peak, activeDays, en, reduce }: SceneProps & { peak: ReturnType<typeof peakMoment>; activeDays: number }) {
  const dateLabel = peak && new Date(peak.date + 'T12:00:00Z').toLocaleDateString(
    en ? 'en-US' : 'ko-KR', { month: 'long', day: 'numeric', timeZone: 'UTC' },
  );
  return <article className={peak ? "personal-peak personal-peak-dated" : "personal-peak"}>
    <motion.div className="peak-backdrop" aria-hidden="true" initial={reduce ? false : { clipPath: 'inset(48% 49% round 4px)' }}
      animate={{ clipPath: 'inset(0% 0% round 0px)' }} transition={{ duration: reduce ? 0 : 1, ease }} />
    <div className="peak-copy">
      <p className="personal-label">{peak ? (en ? 'EXTRAORDINARY DAY' : '유난했던 하루') : (en ? 'DAYS IN CODE' : '기록을 남긴 날')}</p>
      <h2>{peak ? <time dateTime={peak.date}>{dateLabel}</time> : <>{activeDays}<small>{en ? ' days' : '일'}</small></>}</h2>
      {peak ? <>
        <p>{en ? 'Compared with your average on days you contributed.' : '기여한 날의 평균과 비교한 기록입니다.'}</p>
        <p className="peak-detail"><strong>{peak.ratio.toFixed(1)}{en ? '×' : '배'}</strong> <span>{peak.count} {en ? 'contributions' : '기여'} / {en ? 'active-day average' : '활동일 평균'} {peak.average.toFixed(1)}</span></p>
      </> : <p>{en ? (activeDays ? 'Days with at least one recorded contribution.' : 'No contributions were recorded in this period.') : (activeDays ? '기여가 한 번 이상 기록된 날입니다.' : '선택한 기간에 기록된 기여가 없습니다.')}</p>}
    </div>
  </article>;
}

export function IdentityScene({ identity, daily, en, reduce, onSave }: SceneProps & { identity: Identity; daily: number[]; onSave: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) drawMotif(ctx, identity.id, daily);
  }, [identity.id, daily]);
  return <article className={`personal-identity identity-${identity.id}`}>
    <canvas width={720} height={540} className={reduce ? 'identity-art' : 'identity-art identity-art-animated'} ref={canvas} aria-hidden="true" />
    <div className="identity-copy">
      <p className="personal-label">RE:GIT IDENTITY</p>
      <h2>{en ? identity.en : identity.ko}</h2>
      <p>{identity.evidence[en ? 1 : 0]}</p>
      <p className="identity-note">{en ? 'A playful reading of your GitHub activity.' : 'GitHub 활동 패턴을 가볍게 해석한 결과입니다.'}</p>
      <button type="button" className="identity-save" onClick={onSave}>{en ? 'Save identity poster ↗' : '유형 포스터 저장 ↗'}</button>
    </div>
  </article>;
}
