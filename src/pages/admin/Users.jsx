import { useEffect, useState, useCallback } from 'react';
import { get, patch, qs } from '../../api.js';
import { Avatar, Btn, Empty, ErrorBox, Icon, Modal, PageHead, Skeleton, StatusTag, useToast } from '../../components/ui.jsx';
import { USER_STATUS, formatDate } from '../../lib.js';

export default function Users() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    get(`/api/admin/users${qs({ q, status })}`).then((d) => { setUsers(d.users); setError(''); }).catch((e) => setError(e.message));
  }, [q, status]);
  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  async function setUserStatus(user, next) {
    setError('');
    setBusy(true);
    try {
      await patch(`/api/admin/users/${user.id}`, { status: next });
      toast.ok(next === 'blocked' ? `${user.name} заблокирован` : `${user.name}: доступ открыт`);
      setConfirm(null);
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="col loose">
      <PageHead eyebrow="Администрирование" title="Пользователи" subtitle="Просмотр и управление аккаунтами" />
      <div className="row wrap">
        <div className="input-wrap has-lead" style={{ flex: '1 1 280px', maxWidth: 360 }}>
          <Icon name="search" className="lead" />
          <input placeholder="Поиск по имени или e-mail" aria-label="Поиск пользователей" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select value={status} aria-label="Статус" onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 240 }}>
          <option value="">Все статусы</option>
          {Object.entries(USER_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {users && <span className="muted small">Всего: <b>{users.length}</b></span>}
      </div>
      <ErrorBox>{error}</ErrorBox>
      <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
        {users === null ? <div className="col" style={{ padding: 12 }}><Skeleton h={44} /><Skeleton h={44} /><Skeleton h={44} /></div> : users.length === 0 ? <Empty icon="users" title="Никого не найдено">Измените запрос или фильтр.</Empty> : (
          <table>
            <thead><tr><th>Пользователь</th><th>Рейтинг</th><th>Регистрация</th><th>Статус</th><th /></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><div className="row"><Avatar name={u.name} size="sm" /><div><b>{u.name}</b><div className="muted small">{u.email}</div></div></div></td>
                  <td>{u.rating ? <span className="star"><Icon name="star" size={14} fill />{u.rating}</span> : '—'}</td>
                  <td className="muted">{formatDate(u.createdAt)}</td>
                  <td><StatusTag status={u.status} /></td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {u.status === 'pending' && <button className="btn sm" onClick={() => setUserStatus(u, 'active')}>Подтвердить</button>}{' '}
                    {u.status !== 'blocked' ? <button className="btn sm" onClick={() => setConfirm(u)}>Заблокировать</button> : <button className="btn sm" onClick={() => setUserStatus(u, 'active')}>Разблокировать</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {confirm && (
        <Modal title="Заблокировать пользователя?" onClose={() => setConfirm(null)} actions={<><button className="btn" onClick={() => setConfirm(null)}>Отмена</button><Btn className="danger" loading={busy} onClick={() => setUserStatus(confirm, 'blocked')}>Заблокировать</Btn></>}>
          {confirm.name} ({confirm.email}) потеряет доступ: вход и все активные сессии перестанут работать. Блокировку можно снять в любой момент.
        </Modal>
      )}
    </div>
  );
}
