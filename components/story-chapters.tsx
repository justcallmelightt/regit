import {useState} from 'react';
import {motion} from 'motion/react';
import type {Recap} from '@/lib/demo';
import {nextYearForecast, goalRates, type activityComparison} from '@/lib/story-moments';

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

export function NextChapter({recap, en, reduce}: ChapterProps & {recap: Recap}) {
  const forecast = nextYearForecast(recap.daily, recap.year);
  const [goal, setGoal] = useState('');
  const rates = goal ? goalRates(Number(goal), forecast) : null;
  const locale = en ? 'en-US' : 'ko-KR';
  const format = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero',
  });
  const average = (value: number | null | undefined) => value == null ? '—' :
    <>{value.toFixed(1)}{!en && <small>회</small>}</>;

  return (
    <div className="story-chapter next-chapter">
      <p className="scene-overline">{recap.year + 1} · {en ? 'YOUR NEXT CHAPTER' : '나의 다음 이야기'}</p>
      <div className="forecast-layout">
        <motion.div className="forecast-summary" {...reveal(reduce)}>
          <p>{en ? 'If you keep up your recent pace' : '최근 활동 속도를 유지한다면'}</p>
          <h2>{format.format(forecast.projected)}</h2>
          <p>{en ? 'Estimated annual contributions' : '예상 연간 기여 수'}</p>
          <p className="forecast-trend">
            {forecast.trend === null
              ? (en ? 'Not enough data for a trend' : '추세를 비교할 기록이 부족해요.')
              : <>{en ? 'Latest vs. first 90 days' : '첫 90일 대비 최근 90일'} <b>{percent.format(forecast.trend)}</b></>}
          </p>
        </motion.div>
        <motion.div className="forecast-goal" {...reveal(reduce, .1)}>
          <label htmlFor="year-goal">{en ? 'How many contributions do you want to make next year?' : '내년에는 몇 번 기여하고 싶나요?'}</label>
          <div className="forecast-input">
            <input id="year-goal" type="text" inputMode="numeric" autoComplete="off"
              value={goal} placeholder={en ? 'e.g. 8,000' : '예: 8,000'}
              onPointerDownCapture={event => event.stopPropagation()}
              onChange={event => {
                const digits = event.target.value.replaceAll(',', '');
                if (/^\d{0,9}$/.test(digits)) setGoal(digits);
              }}
            />
            <span aria-hidden="true">{en ? 'contributions' : '회'}</span>
          </div>
          <dl aria-live="polite">
            <div>
              <dt>{en ? 'Daily average' : '필요한 하루 평균'}</dt>
              <dd>{average(rates?.daily)}</dd>
            </div>
            <div>
              <dt>{en ? 'Weekly average' : '필요한 주 평균'}</dt>
              <dd>{average(rates?.weekly)}</dd>
            </div>
            <div>
              <dt>{en ? 'Per active day' : '활동일당 기여'}</dt>
              <dd>{average(rates?.perActiveDay)}</dd>
            </div>
            <div>
              <dt>{en ? 'Change from current pace' : '현재 속도 대비 변화'}</dt>
              <dd>{rates?.change == null ? '—' : percent.format(rates.change)}</dd>
            </div>
          </dl>
        </motion.div>
      </div>
      <p className="forecast-note">
        {en
          ? `Recent pace blends the last 30 days (60%) and 90 days (40%). The forecast accounts for the trend. Estimated active days: ${forecast.expectedActiveDays} of ${forecast.days}.`
          : `최근 30일(60%)과 90일(40%)의 하루 평균에 활동 추세를 반영했어요. 예상 활동일은 ${forecast.days}일 중 ${forecast.expectedActiveDays}일이에요.`}
      </p>
    </div>
  );
}
