import { useEffect, useState, useCallback } from 'react';
import { get, patch } from '../../api.js';
import { Btn, Empty, ErrorBox, Icon, PageHead, Skeleton, StatusTag, useToast } from '../../components/ui.jsx';
import { formatDate } from '../../lib.js';

const DONE = { reject: 'Жалоба отклонена', warn: 'Пользователю вынесено предупреждение', block: 'Пользователь заблокирован' };

export default function Moderation() {
  const toast = useToast();
  const [reports, setReports] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(() => get('/api/admin/reports').then((d) => {
    setReports(d.reports);
    setSelectedId((id) => id || d.reports.find((r) => r.status === 'open')?.id || d.reports[0]?.id || null);
  }).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const current = reports?.find((r) => r.id === selectedId);

  async function resolve(action) {
    setError('');
    setBusy(action);
    try {
      await patch(`/api/admin/reports/${current.id}`, { action, comment });
      toast.ok(DONE[action]);
      dispatchEvent(new Event('studybuddy:reports'));
      setComment('');
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  return (
    <div className="col loose">
      <PageHead eyebrow="Администрирование" title="Модерация" subtitle="Жалобы пользователей" />
      <ErrorBox>{error}</ErrorBox>
      <div className="search-layout" style={{ gridTemplateColumns: '360px 1fr' }}>
        <div className="col tight">
          {reports === null && <><Skeleton h={64} /><Skeleton h={64} /></>}
          {reports?.length === 0 && <div className="card"><Empty icon="shieldCheck" title="Жалоб нет">Всё спокойно.</Empty></div>}
          {reports?.map((r) => (
            <button key={r.id} onClick={() => { setSelectedId(r.id); setComment(''); }} className={`mod-item ${r.id === selectedId ? 'on' : ''}`} aria-pressed={r.id === selectedId}>
              <div className="row"><strong>{r.targetName}</strong><span className="right"><StatusTag kind="report" status={r.status} /></span></div>
              <div className="muted small">{r.reason} · {formatDate(r.createdAt)}</div>
            </button>
          ))}
        </div>

        <div className="card col">
          {!current ? <Empty icon="flag" title="Выберите жалобу" /> : (
            <>
              <div className="row"><h2>{current.reason}</h2><span className="right"><StatusTag kind="report" status={current.status} /></span></div>
              <div className="muted small">От: <b>{current.reporterName}</b> · На: <b>{current.targetName}</b> (<StatusTag status={current.targetStatus} />) · {formatDate(current.createdAt)}</div>
              <p className="card flat" style={{ background: 'var(--surface-2)', border: 0 }}>{current.text || 'Без описания'}</p>
              {current.status === 'open' ? (
                <>
                  <textarea rows={3} placeholder="Комментарий модератора" aria-label="Комментарий модератора" value={comment} onChange={(e) => setComment(e.target.value)} />
                  <div className="row wrap">
                    <Btn loading={busy === 'reject'} disabled={!!busy} onClick={() => resolve('reject')} icon="x">Отклонить</Btn>
                    <Btn className="warn" loading={busy === 'warn'} disabled={!!busy} onClick={() => resolve('warn')} icon="alert">Предупредить</Btn>
                    <Btn className="danger" loading={busy === 'block'} disabled={!!busy} onClick={() => resolve('block')} icon="shield">Заблокировать</Btn>
                  </div>
                </>
              ) : <div className="ok-alert"><Icon name="check" size={18} /><span>Решение: {current.resolution || 'без комментария'}</span></div>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
