import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { get, post, put } from '../api.js';
import { AvailabilityGrid, Avatar, Btn, Empty, ErrorBox, Field, Icon, PasswordField, SkillPicker, Skeleton, SUBJECTS, useToast } from '../components/ui.jsx';
import { FORMATS, GOALS, LEVELS, formatDate, slotLabel } from '../lib.js';
import { Count } from '../motion.jsx';

export default function Profile() {
  const { id } = useParams();
  const { user, setUser } = useAuth();
  const own = !id || id === user.id;
  return own ? <OwnProfile key={user.id} user={user} setUser={setUser} /> : <PublicProfile key={id} id={id} />;
}

const Rating = ({ value }) => <span className="star"><Icon name="star" size={15} fill />{value || '—'}</span>;

function OwnProfile({ user, setUser }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name, about: user.about || '', goal: user.goal || 'skill', teach: user.teach, learn: user.learn, slots: user.slots, formats: user.formats });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reviews, setReviews] = useState(null);
  const dirty = JSON.stringify(form) !== JSON.stringify({ name: user.name, about: user.about || '', goal: user.goal || 'skill', teach: user.teach, learn: user.learn, slots: user.slots, formats: user.formats });

  useEffect(() => {
    get(`/api/users/${user.id}`).then((d) => setReviews(d.reviews)).catch(() => setReviews([]));
  }, [user.id]);

  async function save(e) {
    e.preventDefault();
    if (!form.name.trim()) return setError('Укажите имя');
    if (form.slots.length === 0) return setError('Отметьте хотя бы один свободный слот');
    if (form.formats.length === 0) return setError('Выберите формат занятий');
    setError('');
    setBusy(true);
    try {
      setUser(await put('/api/me', form));
      toast.ok('Профиль сохранён');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const toggleFormat = (k) => setForm((f) => ({ ...f, formats: f.formats.includes(k) ? f.formats.filter((x) => x !== k) : [...f.formats, k] }));

  return (
    <div className="col loose">
      <div className="profile-head">
        <Avatar name={user.name} size="lg" />
        <div className="who grow"><h1>{user.name}</h1><span className="muted">{user.email}</span></div>
        <div className="stats who" style={{ minWidth: 300 }}>
          <div className="stat"><b><Rating value={user.rating} /></b><span>рейтинг</span></div>
          <div className="stat"><b><Count value={user.teach.length} /></b><span>умею учить</span></div>
          <div className="stat"><b><Count value={user.learn.length} /></b><span>хочу изучить</span></div>
        </div>
      </div>

      <div className="grid2">
        <form className="card col" onSubmit={save} noValidate>
          <h2>Мой профиль</h2>
          <ErrorBox>{error}</ErrorBox>
          <Field label="Имя" icon="user"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="О себе" hint={`${form.about.length}/500`}><textarea rows={3} maxLength={500} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} placeholder="Расскажите, чем вы увлечены и как любите учиться" /></Field>
          <Field label="Цель обучения">
            <select value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })}>
              {Object.entries(GOALS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <SkillPicker label="Могу научить" items={form.teach} onChange={(teach) => setForm({ ...form, teach })} suggestions={SUBJECTS} />
          <SkillPicker label="Хочу изучить" items={form.learn} onChange={(learn) => setForm({ ...form, learn })} suggestions={SUBJECTS} />
          <div className="col tight">
            <strong>Формат занятий</strong>
            <div className="row tight">{Object.entries(FORMATS).map(([k, v]) => <button key={k} type="button" aria-pressed={form.formats.includes(k)} className={`chip btnlike ${form.formats.includes(k) ? 'on' : ''}`} onClick={() => toggleFormat(k)}>{v}</button>)}</div>
          </div>
          <div className="col tight"><strong>Удобное время</strong><AvailabilityGrid value={form.slots} onChange={(update) => setForm((f) => ({ ...f, slots: update(f.slots) }))} /></div>
          <Btn className="primary lg" loading={busy} disabled={!dirty} icon="check">{dirty ? 'Сохранить изменения' : 'Всё сохранено'}</Btn>
        </form>

        <div className="col">
          <PasswordForm />
          <ReviewList reviews={reviews} />
        </div>
      </div>
    </div>
  );
}

/** Смена пароля: нужен текущий пароль, после смены остальные устройства выходят из аккаунта. */
function PasswordForm() {
  const toast = useToast();
  const [form, setForm] = useState({ current: '', next: '', repeat: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!form.current) next.current = 'Введите текущий пароль';
    if (form.next.length < 8) next.next = 'Не короче 8 символов';
    if (form.repeat !== form.next) next.repeat = 'Пароли не совпадают';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await post('/api/auth/password', { current: form.current, next: form.next });
      toast.ok('Пароль изменён, на других устройствах потребуется войти заново');
      setForm({ current: '', next: '', repeat: '' });
    } catch (err) {
      setErrors({ current: err.status === 403 ? 'Текущий пароль неверен' : err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card col" onSubmit={submit} noValidate>
      <h2><Icon name="shieldCheck" size={18} /> Безопасность</h2>
      <PasswordField label="Текущий пароль" autoComplete="current-password" value={form.current} error={errors.current} onChange={(e) => setForm({ ...form, current: e.target.value })} />
      <PasswordField label="Новый пароль" meter autoComplete="new-password" value={form.next} error={errors.next} onChange={(e) => setForm({ ...form, next: e.target.value })} />
      <PasswordField label="Повторите новый пароль" autoComplete="new-password" value={form.repeat} error={errors.repeat} onChange={(e) => setForm({ ...form, repeat: e.target.value })} />
      <Btn loading={busy} icon="key">Сменить пароль</Btn>
    </form>
  );
}

function ReviewList({ reviews }) {
  return (
    <div className="card">
      <h2 style={{ marginBottom: 8 }}>Отзывы</h2>
      {reviews === null && <div className="col"><Skeleton h={48} /><Skeleton h={48} /></div>}
      {reviews && reviews.length === 0 && <Empty icon="star" title="Отзывов пока нет">После занятий здесь появятся отзывы партнёров.</Empty>}
      {reviews && reviews.map((r) => (
        <div key={r.id} className="review">
          <div className="row"><Avatar name={r.fromName} size="sm" /><strong>{r.fromName}</strong><span className="star">{'★'.repeat(r.stars)}</span><span className="muted small right">{formatDate(r.at)}</span></div>
          {r.tags.length > 0 && <div className="row wrap tight" style={{ margin: '8px 0 4px' }}>{r.tags.map((t) => <span key={t} className="chip gray">{t}</span>)}</div>}
          {r.comment && <p style={{ marginTop: 6 }}>{r.comment}</p>}
        </div>
      ))}
    </div>
  );
}

function PublicProfile({ id }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    get(`/api/users/${id}`).then(setData).catch((e) => setError(e.message));
  }, [id]);

  async function sendReport(e) {
    e.preventDefault();
    if (!report.reason?.trim()) return setReport({ ...report, error: 'Укажите причину жалобы' });
    setBusy(true);
    try {
      await post('/api/reports', { targetId: id, reason: report.reason, text: report.text });
      setReport(null);
      toast.ok('Жалоба отправлена модератору');
    } catch (err) {
      setReport({ ...report, error: err.message });
    } finally {
      setBusy(false);
    }
  }

  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!data) return <div className="col"><Skeleton h={150} r={24} /><Skeleton h={220} /></div>;
  return (
    <div className="col loose">
      <div className="profile-head">
        <Avatar name={data.name} size="lg" />
        <div className="who grow"><h1>{data.name}</h1><span className="muted"><Rating value={data.rating} /> · {GOALS[data.goal]}</span></div>
        <div className="who"><Link className="btn primary lg" to={`/calendar/${data.id}`}><Icon name="calendar" size={18} />Записаться на занятие</Link></div>
      </div>
      <div className="grid2">
        <div className="card col">
          {data.about && <p>{data.about}</p>}
          <div className="col tight"><strong>Может научить</strong><div className="row wrap tight">{data.teach.map((t) => <span key={t.subject} className="chip">{t.subject} · {LEVELS[t.level]}</span>)}</div></div>
          <div className="col tight"><strong>Хочет изучить</strong><div className="row wrap tight">{data.learn.map((t) => <span key={t.subject} className="chip gray">{t.subject} · {LEVELS[t.level]}</span>)}</div></div>
          <div className="col tight"><strong>Удобное время</strong><div className="row wrap tight">{data.slots.map((s) => <span key={s} className="chip gray">{slotLabel(s)}</span>)}</div></div>
          {report ? (
            <form className="col" onSubmit={sendReport} noValidate>
              <ErrorBox>{report.error}</ErrorBox>
              <input placeholder="Причина (например, неявка)" aria-label="Причина жалобы" value={report.reason || ''} onChange={(e) => setReport({ ...report, reason: e.target.value })} />
              <textarea rows={3} placeholder="Подробности" aria-label="Подробности жалобы" value={report.text || ''} onChange={(e) => setReport({ ...report, text: e.target.value })} />
              <div className="row"><Btn className="danger sm" loading={busy}>Отправить жалобу</Btn><button type="button" className="btn sm" onClick={() => setReport(null)}>Отмена</button></div>
            </form>
          ) : <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => setReport({})}><Icon name="flag" size={16} />Пожаловаться</button>}
        </div>
        <ReviewList reviews={data.reviews} />
      </div>
    </div>
  );
}
