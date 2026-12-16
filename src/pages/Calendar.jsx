import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { get, post } from '../api.js';
import { Avatar, Btn, ErrorBox, Field, Icon, PageHead, Skeleton, useToast } from '../components/ui.jsx';
import { DAYS, FORMATS, formatDateTime, formatTimeRange } from '../lib.js';

const plural = (n, [one, few, many]) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);

export default function Calendar() {
  const { partnerId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [week, setWeek] = useState(0);
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ topic: '', format: 'video' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    get(`/api/calendar?partnerId=${partnerId}&week=${week}`).then((d) => { setData(d); setError(''); }).catch((e) => setError(e.message));
  }, [partnerId, week]);
  useEffect(load, [load]);

  async function book(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const m = await post('/api/meetings', { partnerId, start: selected.start, end: selected.end, topic: form.topic, format: form.format });
      toast.ok('Вы записаны на занятие');
      navigate(`/meetings?created=${m.id}`);
    } catch (err) {
      setError(err.message);
      setSelected(null);
      load();
    } finally {
      setBusy(false);
    }
  }

  if (!data) return error ? <ErrorBox>{error}</ErrorBox> : <div className="col"><Skeleton h={40} w="35%" /><Skeleton h={420} r={16} /></div>;
  const cell = (day, hour) => data.cells.find((c) => c.day === day && c.hour === hour);
  const fmt = (iso) => `${iso.slice(8)}.${iso.slice(5, 7)}`;
  const today = new Date().toISOString().slice(0, 10);
  const freeCount = data.cells.filter((c) => c.status === 'free').length;

  return (
    <div className="col loose">
      <PageHead eyebrow="Календарь" title="Запись на занятие" subtitle={<>Партнёр: <Link to={`/profile/${data.partner.id}`}>{data.partner.name}</Link></>}>
        <Link className="btn" to="/search"><Icon name="arrowLeft" size={18} />К поиску</Link>
      </PageHead>
      <div className="search-layout" style={{ gridTemplateColumns: '1fr 320px' }}>
        <div className="card col">
          <div className="row wrap">
            <button className="btn sm icon" aria-label="Предыдущая неделя" onClick={() => setWeek(week - 1)} disabled={week <= -1}><Icon name="chevL" size={18} /></button>
            <strong>{fmt(data.dates[0])} – {fmt(data.dates[6])}</strong>
            <button className="btn sm icon" aria-label="Следующая неделя" onClick={() => setWeek(week + 1)}><Icon name="chevR" size={18} /></button>
            {week !== 0 && <button className="btn ghost sm" onClick={() => setWeek(0)}>Сегодня</button>}
            <span className="chip ok right">{freeCount} {plural(freeCount, ['свободное окно', 'свободных окна', 'свободных окон'])}</span>
          </div>
          <div className="cal">
            <div />
            {data.days.map((d, i) => <div key={d} className={`hd ${data.dates[i] === today ? 'today' : ''}`}>{DAYS[d]}<small>{fmt(data.dates[i])}</small></div>)}
            {data.blocks.map((h) => (
              <Row key={h} hour={h} days={data.days} cell={cell} selected={selected} onPick={(c) => { setSelected(c); setError(''); }} />
            ))}
          </div>
          <div className="legend"><span><i style={{ background: 'var(--ok-soft)', border: '1px solid var(--ok)' }} />Свободно</span><span><i style={{ background: 'var(--danger-soft)' }} />Занято</span><span><i style={{ background: 'var(--grad)' }} />Выбрано</span><span><i style={{ background: 'var(--surface-3)' }} />Не совпадает</span></div>
        </div>

        <form className="card col" onSubmit={book} style={{ position: 'sticky', top: 90 }}>
          <div className="row"><Avatar name={data.partner.name} /><div><h2>Детали занятия</h2><span className="muted small">с {data.partner.name}</span></div></div>
          <ErrorBox>{error}</ErrorBox>
          {selected
            ? <div className="ok-alert"><Icon name="calendar" size={18} /><span>{formatDateTime(selected.start)}<br /><span className="small">{formatTimeRange(selected.start, selected.end)}</span></span></div>
            : <div className="muted small row"><Icon name="info" size={16} />Выберите свободное окно в календаре</div>}
          <Field label="Тема"><input value={form.topic} maxLength={200} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="Например, пределы и производные" /></Field>
          <Field label="Формат">
            <select value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })}>
              {Object.entries(FORMATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <Btn className="primary lg" loading={busy} disabled={!selected} icon="check">Записаться</Btn>
        </form>
      </div>
    </div>
  );
}

function Row({ hour, days, cell, selected, onPick }) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    <>
      <div className="tm">{pad(hour)}–{pad(hour + 2)}</div>
      {days.map((d) => {
        const c = cell(d, hour);
        const isSel = selected && selected.start === c.start;
        const cls = isSel ? 'selected' : c.status;
        return (
          <button key={d} className={`cell ${cls}`} disabled={c.status !== 'free'} aria-pressed={isSel} onClick={() => onPick(c)} aria-label={`${DAYS[d]} ${pad(hour)}:00 — ${isSel ? 'выбрано' : c.status === 'free' ? 'свободно' : c.status === 'busy' ? 'занято' : 'не подходит'}`}>
            {isSel ? <Icon name="check" size={18} /> : c.status === 'free' ? 'Свободно' : c.status === 'busy' ? 'Занято' : ''}
          </button>
        );
      })}
    </>
  );
}
