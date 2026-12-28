import {motion} from 'motion/react';
import type {Recap} from '@/lib/demo';
import type {activityComparison} from '@/lib/story-moments';

type ChapterProps = {en: boolean; reduce: boolean | null};

function reveal(reduce: boolean | null, delay = 0) {
  return {
    initial: {opacity: 0, y: reduce ? 0 : 14},
    animate: {opacity: 1, y: 0},
    transition: reduce ? {duration: .15} : {type: 'spring' as const, stiffness: 280, damping: 34, delay},
  };
}

export function ChangeScene({comparison, en, reduce}: ChapterProps & {
  comparison: NonNullable<ReturnType<typeof activityComparison>>;
}) {
  const monthName = new Intl.DateTimeFormat(en ? 'en' : 'ko', {month: 'long', timeZone: 'UTC'});
  return (
    <div className="story-chapter">
      <p className="scene-overline">{en ? 'My progress' : '나의 변화'}</p>
      <h2>{en ? 'What changed?' : '무엇이 달라졌을까요?'}</h2>
      <div className="change-months">
        {comparison.map(({date, activeDays, average, throughDay}, index) => (
          <motion.section key={date} {...reveal(reduce, index * .1)}>
            <p>{en ? (index ? 'Last active month' : 'First active month') : (index ? '마지막 활동 월' : '첫 활동 월')}</p>
            <h3>
              {monthName.format(date)}
              {throughDay && <small>{en ? `through day ${throughDay}` : `${throughDay}일까지`}</small>}
            </h3>
            <dl>
              <div>
                <dt>{en ? 'Active days' : '활동일'}</dt>
                <dd>{activeDays}{!en && <small>일</small>}</dd>
              </div>
              <div>
                <dt>{en ? 'Contributions per day' : '하루 평균 기여'}</dt>
                <dd>{average.toFixed(1)}{!en && <small>회</small>}</dd>
              </div>
            </dl>
          </motion.section>
        ))}
      </div>
    </div>
  );
}

export function NextChapter({repo, en, reduce}: ChapterProps & {repo?: Recap['repos'][number]}) {
  return (
    <div className="story-chapter">
      <p className="scene-overline">{en ? 'My next chapter' : '나의 다음 이야기'}</p>
      {repo && (
        <motion.div className="next-project" {...reveal(reduce)}>
          <p>{en ? 'The repository you contributed to most' : '올해 가장 많이 기여한 저장소'}</p>
          <strong>{repo.owner && <small>{repo.owner}/</small>}<wbr />{repo.name}</strong>
        </motion.div>
      )}
      <motion.h2 {...reveal(reduce, .12)}>
        {en
          ? (repo ? <>What would you add to<br />this project next year?</> : <>What would you like<br />to build next year?</>)
          : (repo ? <>내년에는 이 프로젝트에<br />무엇을 더하고 싶나요?</> : <>내년에는 무엇을<br />만들고 싶나요?</>)}
      </motion.h2>
    </div>
  );
}
