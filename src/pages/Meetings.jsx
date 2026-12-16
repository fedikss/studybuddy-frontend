import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { get, del } from '../api.js';
import { Avatar, Btn, CardSkeleton, Empty, ErrorBox, Icon, Modal, OkBox, PageHead, Segmented, useToast } from '../components/ui.jsx';
import { FORMATS, dayNum, formatDateTime, formatTimeRange, monthShort, timeUntil } from '../lib.js';

const STATUS = { planned: 'Запланировано', cancelled: 'Отменено', completed: 'Проведено' };

export default function Meetings() {
  const [params] = useSearchParams();
  const toast = useToast();
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('upcoming');
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(() => get('/api/meetings').then((d) => setList(d.meetings)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const groups = useMemo(() => {
    const all = list || [];
    const upcoming = all.filter((m) => m.status === 'planned' && new Date(m.end).getTime() >= now).sort((a, b) => new Date(a.start) - new Date(b.start));
    const past = all.filter((m) => m.status === 'completed' || (m.status === 'planned' && new Date(m.end).getTime() < now)).sort((a, b) => new Date(b.start) - new Date(a.start));
    const cancelled = all.filter((m) => m.status === 'cancelled');
    return { upcoming, past, cancelled };
  }, [list, now]);

  async function cancel() {
    setBusy(true);
    setError('');
    try {
      await del(`/api/meetings/${confirm.id}`);
      toast.ok('Занятие отменено');
      setConfirm(null);
      await load();
    } catch (e) {
      setError(e.message);
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  }

  const shown = groups[tab];
  return (
    <div className="col loose">
      <PageHead eyebrow="Расписание" title="Мои занятия" subtitle="Предстоящие и прошедшие занятия">
        <Link className="btn primary" to="/search"><Icon name="plus" size={18} />Найти партнёра</Link>
      </PageHead>
      {params.get('created') && <OkBox>Вы записаны на занятие. Партнёр увидит его в своём списке.</OkBox>}
      <ErrorBox>{error}</ErrorBox>
      <Segmented label="Фильтр занятий" value={tab} onChange={setTab} options={[
        { value: 'upcoming', label: 'Предстоящие', count: groups.upcoming.length },
        { value: 'past', label: 'Прошедшие', count: groups.past.length },
        { value: 'cancelled', label: 'Отменённые', count: groups.cancelled.length },
      ]} />
      {list === null && !error && <><CardSkeleton /><CardSkeleton /></>}
      {list && shown.length === 0 && (
        <div className="card"><Empty icon="calendar" title={tab === 'upcoming' ? 'Нет предстоящих занятий' : tab === 'past' ? 'Прошедших занятий пока нет' : 'Отменённых занятий нет'}>
          {tab === 'upcoming' && <Link className="btn primary" to="/search">Найти партнёра</Link>}
        </Empty></div>
      )}
      {shown.map((m, i) => {
        const left = m.status === 'planned' ? timeUntil(m.start, m.end, now) : '';
        const kind = m.status === 'cancelled' ? 'cancelled' : tab === 'past' ? 'done' : '';
        return (
          <div key={m.id} className="card hover meeting" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
            <div className={`datebox ${kind}`}><b>{dayNum(m.start)}</b><span>{monthShort(m.start)}</span></div>
            <div className="col tight">
              <div className="row wrap"><strong style={{ fontSize: 16 }}>{m.topic || 'Без темы'}</strong><span className={`tag ${m.status}`}>{STATUS[m.status]}</span>{left && <span className="countdown">{left}</span>}</div>
              <div className="row wrap tight muted small"><Avatar name={m.partner?.name} size="sm" /><span>{m.partner?.name} · {m.myRole === 'teacher' ? 'вы преподаёте' : 'вы учитесь'} · {FORMATS[m.format] || 'Видео'}</span></div>
              <span className="small"><Icon name="clock" size={13} /> {formatDateTime(m.start)} ({formatTimeRange(m.start, m.end)})</span>
            </div>
            <div className="row actions wrap">
              {m.status !== 'cancelled' && <Link className="btn primary sm" to={`/room/${m.id}`}><Icon name="video" size={16} />В комнату</Link>}
              {m.status !== 'cancelled' && <Link className="btn sm" to={`/review/${m.id}`}><Icon name="star" size={16} />Отзыв</Link>}
              {m.status === 'planned' && <button className="btn ghost sm" onClick={() => setConfirm(m)}><Icon name="x" size={16} />Отменить</button>}
            </div>
          </div>
        );
      })}
      {confirm && (
        <Modal title="Отменить занятие?" onClose={() => setConfirm(null)} actions={<><button className="btn" onClick={() => setConfirm(null)}>Не отменять</button><Btn className="danger" loading={busy} onClick={cancel}>Да, отменить</Btn></>}>
          «{confirm.topic || 'Без темы'}» с {confirm.partner?.name}, {formatDateTime(confirm.start)}. Слот снова станет свободным. Отмена менее чем за 2 часа до начала недоступна.
        </Modal>
      )}
    </div>
  );
}
