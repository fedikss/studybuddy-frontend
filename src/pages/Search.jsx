import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { get, qs } from '../api.js';
import { Avatar, CardSkeleton, Empty, ErrorBox, Icon, MatchRing, PageHead, SUBJECTS } from '../components/ui.jsx';
import { FORMATS, GOALS, LEVELS, slotLabel } from '../lib.js';

const TIMES = { morning: 'Утро (до 12:00)', day: 'День (12–18)', evening: 'Вечер (после 18:00)' };
const EMPTY = { subject: '', level: '', goal: '', time: '', format: '', minRating: '' };

export default function Search() {
  const [filters, setFilters] = useState(EMPTY);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      get(`/api/search${qs(filters)}`)
        .then((d) => { setResults(d.results); setError(''); })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [filters]);

  const set = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });
  const select = (key, options, any, label) => (
    <select aria-label={label} value={filters[key]} onChange={set(key)}>
      <option value="">{any}</option>
      {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select>
  );
  const active = Object.values(filters).filter(Boolean).length;

  return (
    <div className="col loose">
      <PageHead eyebrow="Подбор" title="Поиск партнёров" subtitle="Подбираем тех, кто может научить вас и кому можете помочь вы" />
      <div className="search-layout">
        <aside className="card col filters" aria-label="Фильтры">
          <div className="row"><h3><Icon name="filter" size={16} /> Фильтры {active > 0 && <span className="chip">{active}</span>}</h3></div>
          <label className="field">Предмет
            <input list="subjects" placeholder="Любой (по моим целям)" value={filters.subject} onChange={set('subject')} />
            <datalist id="subjects">{SUBJECTS.map((s) => <option key={s} value={s} />)}</datalist>
          </label>
          <div className="quick">
            {SUBJECTS.slice(0, 5).map((s) => (
              <button key={s} type="button" className={`chip btnlike ${filters.subject === s ? 'on' : ''}`} onClick={() => setFilters({ ...filters, subject: filters.subject === s ? '' : s })}>{s}</button>
            ))}
          </div>
          <label className="field">Уровень партнёра{select('level', LEVELS, 'Любой', 'Уровень партнёра')}</label>
          <label className="field">Цель{select('goal', GOALS, 'Любая', 'Цель')}</label>
          <label className="field">Время{select('time', TIMES, 'Любое', 'Время')}</label>
          <label className="field">Формат{select('format', FORMATS, 'Любой', 'Формат')}</label>
          <label className="field">Рейтинг от
            <select value={filters.minRating} onChange={set('minRating')}>
              <option value="">Любой</option><option value="4">4.0+</option><option value="4.5">4.5+</option><option value="4.8">4.8+</option>
            </select>
          </label>
          <button className="btn" disabled={!active} onClick={() => setFilters(EMPTY)}>Сбросить</button>
        </aside>

        <section className="col" aria-live="polite">
          <ErrorBox>{error}</ErrorBox>
          {loading && results === null && <><CardSkeleton /><CardSkeleton /><CardSkeleton /></>}
          {results && !loading && <div className="muted small">Найдено: <b>{results.length}</b></div>}
          {results && results.length === 0 && !loading && (
            <div className="card"><Empty icon="search" title="Никого не нашли">Попробуйте ослабить фильтры или добавить свободные слоты в профиле.</Empty></div>
          )}
          {results && results.map((r, i) => (
            <div key={r.id} className="card hover match" style={{ animationDelay: `${Math.min(i, 8) * 50}ms`, opacity: loading ? 0.6 : 1 }}>
              <Avatar name={r.name} />
              <div className="col tight">
                <div className="row wrap tight"><Link to={`/profile/${r.id}`}><strong style={{ fontSize: 16 }}>{r.name}</strong></Link><span className="star"><Icon name="star" size={14} fill />{r.rating}</span><span className="muted small">· {GOALS[r.goal]}</span></div>
                <div className="row wrap tight">
                  <span className="muted small">Научит:</span>
                  {(r.teaches.length ? r.teaches : r.teach).map((t) => <span key={t.subject} className="chip">{t.subject} · {LEVELS[t.level]}</span>)}
                </div>
                <div className="row wrap tight">
                  <Icon name="clock" size={14} className="muted" />
                  {r.commonSlots.length
                    ? r.commonSlots.map((s) => <span key={s} className="chip gray">{slotLabel(s)}</span>)
                    : <span className="muted small">Нет общего свободного времени</span>}
                </div>
              </div>
              <div className="col side-col" style={{ alignItems: 'center', gap: 10 }}>
                <MatchRing percent={r.percent} />
                <Link className="btn primary sm" to={`/calendar/${r.id}`}>Записаться</Link>
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
