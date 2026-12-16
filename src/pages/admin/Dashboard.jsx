import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { get } from '../../api.js';
import { ErrorBox, Icon, PageHead, Skeleton, StatusTag } from '../../components/ui.jsx';
import { formatDate } from '../../lib.js';
import { Count } from '../../motion.jsx';

const Kpi = ({ label, value, hint, icon, tone }) => (
  <div className={`card kpi ${tone}`}>
    <div className="ico"><Icon name={icon} /></div>
    <b>{typeof value === 'number' ? <Count value={value} decimals={Number.isInteger(value) ? 0 : 1} /> : value}</b>
    <div className="muted small" style={{ marginTop: 6 }}>{label}</div>
    {hint && <div className="small" style={{ color: 'var(--ok)', fontWeight: 600 }}>{hint}</div>}
  </div>
);

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { get('/api/admin/stats').then(setS).catch((e) => setError(e.message)); }, []);

  if (!s) return error ? <ErrorBox>{error}</ErrorBox> : <div className="col"><Skeleton h={34} w="25%" /><div className="kpis"><Skeleton h={130} r={16} /><Skeleton h={130} r={16} /><Skeleton h={130} r={16} /><Skeleton h={130} r={16} /></div><Skeleton h={260} r={16} /></div>;
  const maxReg = Math.max(1, ...s.registrations.map((r) => r.count));
  const maxSubj = Math.max(1, ...s.topSubjects.map((t) => t.count));

  return (
    <div className="col loose">
      <PageHead eyebrow="Администрирование" title="Дашборд" subtitle="Состояние платформы за последние две недели" />
      <div className="kpis">
        <Kpi tone="c1" icon="users" label="Пользователей" value={s.users} hint={`+${s.newThisWeek} за неделю`} />
        <Kpi tone="c2" icon="calendar" label="Занятий запланировано" value={s.meetings} />
        <Kpi tone="c3" icon="flag" label="Открытых жалоб" value={s.openReports} />
        <Kpi tone="c4" icon="star" label="Средний рейтинг" value={s.avgRating} />
      </div>

      <div className="grid2">
        <div className="card col">
          <h2>Регистрации за 14 дней</h2>
          <div className="bars" role="img" aria-label="График регистраций">
            {s.registrations.map((r) => <div key={r.date} className={r.count ? '' : 'zero'} title={`${formatDate(r.date)}: ${r.count}`} style={{ height: `${Math.max(3, (r.count / maxReg) * 100)}%` }} />)}
          </div>
          <div className="row small muted between"><span>{formatDate(s.registrations[0].date)}</span><span>{formatDate(s.registrations[13].date)}</span></div>
        </div>
        <div className="card col">
          <h2>Популярные предметы</h2>
          {s.topSubjects.map((t) => (
            <div key={t.subject} className="col tight">
              <div className="row small"><span>{t.subject}</span><b className="right">{t.count}</b></div>
              <div className="progress"><i style={{ width: `${(t.count / maxSubj) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="row" style={{ marginBottom: 6 }}><h2>Последние жалобы</h2><Link className="right" to="/admin/moderation">Все жалобы <Icon name="arrowRight" size={14} /></Link></div>
        <table>
          <thead><tr><th>Дата</th><th>На кого</th><th>Причина</th><th>Статус</th></tr></thead>
          <tbody>
            {s.latestReports.map((r) => <tr key={r.id}><td>{formatDate(r.createdAt)}</td><td><b>{r.targetName}</b></td><td>{r.reason}</td><td><StatusTag kind="report" status={r.status} /></td></tr>)}
            {s.latestReports.length === 0 && <tr><td colSpan="4" className="muted">Жалоб нет</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
