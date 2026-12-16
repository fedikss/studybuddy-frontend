import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { get, post } from '../api.js';
import { Avatar, Btn, ErrorBox, Field, Icon, Skeleton, Stars, useToast } from '../components/ui.jsx';
import { REVIEW_TAGS } from '../lib.js';

const LABELS = ['', 'Плохо', 'Так себе', 'Нормально', 'Хорошо', 'Отлично!'];

export default function Review() {
  const { meetingId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [meeting, setMeeting] = useState(null);
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState([]);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    get(`/api/meetings/${meetingId}`).then(setMeeting).catch((e) => setError(e.message));
  }, [meetingId]);

  async function submit(e) {
    e.preventDefault();
    if (!stars) return setError('Поставьте оценку от 1 до 5 звёзд');
    setBusy(true);
    setError('');
    try {
      await post('/api/reviews', { meetingId, stars, tags, comment });
      toast.ok('Спасибо! Отзыв отправлен');
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!meeting) return error ? <ErrorBox>{error}</ErrorBox> : <div className="col" style={{ maxWidth: 620, margin: '0 auto' }}><Skeleton h={260} r={20} /></div>;
  if (done) {
    return (
      <div className="card col center" style={{ maxWidth: 520, margin: '40px auto', alignItems: 'center', padding: 36 }}>
        <div className="empty" style={{ padding: 0 }}><div className="ico" style={{ background: 'var(--ok-soft)', color: 'var(--ok)' }}><Icon name="check" size={32} /></div></div>
        <h1>Спасибо за отзыв!</h1>
        <span className="muted">Он поможет другим студентам выбрать партнёра.</span>
        <button className="btn primary lg" onClick={() => navigate(`/calendar/${meeting.partner.id}`)}><Icon name="calendar" size={18} />Запланировать ответное занятие</button>
        <Link className="btn ghost" to="/meetings">К моим занятиям</Link>
      </div>
    );
  }

  return (
    <form className="card col loose" style={{ maxWidth: 640, margin: '0 auto' }} onSubmit={submit} noValidate>
      <div className="row"><Avatar name={meeting.partner?.name} /><div><h1 style={{ fontSize: 24 }}>Как прошло занятие?</h1><span className="muted">{meeting.partner?.name} · {meeting.topic || 'без темы'}</span></div></div>
      <ErrorBox>{error}</ErrorBox>
      <div className="col tight"><Stars value={stars} onChange={(n) => { setStars(n); setError(''); }} /><span className="muted small" aria-live="polite">{stars ? LABELS[stars] : 'Нажмите на звезду, чтобы оценить'}</span></div>
      <div className="col tight">
        <strong>Что понравилось?</strong>
        <div className="row wrap tight">
          {REVIEW_TAGS.map((t) => (
            <button key={t} type="button" aria-pressed={tags.includes(t)} className={`chip btnlike ${tags.includes(t) ? 'on' : ''}`} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>{t}</button>
          ))}
        </div>
      </div>
      <Field label="Комментарий" hint={`${comment.length}/1000`}><textarea rows={4} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Что понравилось, что можно улучшить" /></Field>
      <Btn className="primary lg" loading={busy} icon="send">Отправить отзыв</Btn>
    </form>
  );
}
