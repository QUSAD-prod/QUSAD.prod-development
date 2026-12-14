import { useEffect, useReducer, useRef } from 'react';
import { useLanguage } from '../context/language';
import { caseText } from '../data/raceCopy';
import {
  initialRace, latency, months, raceReducer, type Month,
} from '../utils/requestRace';
import { IconArrowUp } from './icons';
import { ARTICLES_URL } from './navigation';
import './RequestRace.scss';

const example = `let latest = 0;

async function select(month) {
  const id = ++latest;
  const data = await load(month);
  if (id === latest) show(data);
}`;

// Illustrative calendar pages, not an actual timetable.
const calendar = { may: [4, 31], june: [0, 30], july: [2, 31] };

function Calendar({ month, title, loading, wrong }: {
  month: Month; title: string; loading: boolean; wrong: boolean;
}) {
  const { language } = useLanguage();
  const copy = caseText[language];
  const [offset, days] = calendar[month];
  return (
    <div className="race-page" data-state={loading ? 'pending' : wrong ? 'stale' : 'right'}>
      <h3>{title}</h3>
      <strong>{loading ? '···' : copy.months[month]}</strong>
      <div className="race-page__days" aria-hidden="true">
        {Array.from({ length: 35 }, (_, i) => (
          <span key={i} data-active={!loading && i >= offset && i < offset + days} />
        ))}
      </div>
      <p>{loading ? copy.loading : wrong ? copy.stale : copy.ready}</p>
    </div>
  );
}

function Simulation() {
  const { language } = useLanguage();
  const copy = caseText[language];
  const [race, dispatch] = useReducer(raceReducer, initialRace);
  const timers = useRef(new Set<number>());
  const id = useRef(0);

  useEffect(() => {
    const active = timers.current;
    return () => { active.forEach((timer) => window.clearTimeout(timer)); };
  }, []);

  function reset() {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current.clear();
    dispatch({ type: 'reset' });
  }

  function select(month: Month) {
    const query = { month, id: ++id.current };
    dispatch({ type: 'start', query });
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      dispatch({ type: 'finish', query });
    }, latency[month]);
    timers.current.add(timer);
  }

  function run() {
    reset();
    select('may');
    select('june');
  }

  const pending = race.after.id !== race.selected.id;
  const wrong = race.before.month !== race.selected.month;
  const message = !race.selected.id ? copy.start : pending ? copy.waiting :
    race.pending.length ? copy.late : wrong ? copy.received : copy.equal;
  return (
    <section className="race-demo" aria-label={copy.label}>
      <div className="race-demo__controls">
        <p className="race-demo__choice">{copy.selected}: <b>{copy.months[race.selected.month]}</b></p>
        <div className="race-demo__months" role="group" aria-label={copy.choose}>
          {months.map((month) => (
            <button type="button" key={month} onClick={() => select(month)}
              aria-pressed={race.selected.month === month}>{copy.months[month]}</button>
          ))}
        </div>
        <div className="race-demo__actions">
          <button type="button" className="btn btn--primary" onClick={run}>
            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 3 17 10 5 17Z" /></svg>
            {race.selected.id ? copy.replay : copy.run}
          </button>
          <button type="button" className="btn" onClick={reset}>{copy.reset}</button>
        </div>
      </div>
      <div className="race-demo__results">
        <Calendar title={copy.before} month={race.before.month}
          loading={pending && !race.replies.length} wrong={wrong} />
        <Calendar title={copy.after} month={race.after.month} loading={pending} wrong={false} />
      </div>
      <div className="race-demo__status" role="status" aria-atomic="true">
        <p>{copy.replyOrder}: <b>{race.replies.map((q) => copy.months[q.month]).join(' → ') ||
          (pending ? copy.pending : '—')}</b></p>
        <p>{message}</p>
      </div>
    </section>
  );
}

export function RequestRace() {
  const { language } = useLanguage();
  const copy = caseText[language];
  return (
    <article className="race-case container">
      <a className="race-back" href={ARTICLES_URL}><IconArrowUp /> {copy.back}</a>
      <p className="race-case__label">{copy.label}</p>
      <h1 className="section-title">{copy.title}</h1>
      <p className="race-case__lead">{copy.lead}</p>
      <Simulation />
      <p className="race-case__caption">{copy.simulation}</p>
      <div className="race-story">
        <h2>{copy.cause}</h2><p>{copy.explanation}</p>
        <h2>{copy.solution}</h2><p>{copy.guard}</p>
        <pre><code>{example}</code></pre>
        <h2>{copy.check}</h2><p>{copy.followUp}</p>
        <a className="race-back" href={ARTICLES_URL}><IconArrowUp /> {copy.back}</a>
      </div>
    </article>
  );
}
