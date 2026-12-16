import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { post } from '../api.js';
import { AvailabilityGrid, Btn, ErrorBox, Field, Icon, PasswordField, SkillPicker, SUBJECTS } from '../components/ui.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import { FORMATS, GOALS, validateAccount } from '../lib.js';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [account, setAccount] = useState({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [profile, setProfile] = useState({ teach: [], learn: [], goal: 'exam', formats: ['video'], slots: [] });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function next(e) {
    e.preventDefault();
    const errors = validateAccount(account);
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    setBusy(true);
    setError('');
    try {
      await post('/api/auth/register', { ...account, step: 1 });
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function finish(e) {
    e.preventDefault();
    if (profile.teach.length === 0 || profile.learn.length === 0) return setError('Добавьте хотя бы один предмет в каждый список');
    if (profile.formats.length === 0) return setError('Выберите хотя бы один формат занятий');
    if (profile.slots.length === 0) return setError('Отметьте удобное время — по нему подбираются партнёры');
    setBusy(true);
    setError('');
    try {
      await register({ ...account, ...profile });
      navigate('/search', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const toggle = (key, value) =>
    setProfile((p) => ({ ...p, [key]: p[key].includes(value) ? p[key].filter((x) => x !== value) : [...p[key], value] }));

  return (
    <AuthLayout wide={step === 2}>
      <div className="col loose">
        <div className="steps" aria-label={`Шаг ${step} из 2`}><span className="on" /><span className={step === 2 ? 'on' : ''} /></div>
        <ErrorBox>{error}</ErrorBox>

        {step === 1 ? (
          <form className="col loose" onSubmit={next} noValidate>
            <div className="col tight"><h1>Создайте аккаунт</h1><span className="muted">Шаг 1 из 2 · Это займёт минуту</span></div>
            <div className="col">
              <Field label="Имя и фамилия" icon="user" error={fieldErrors.name}>
                <input autoComplete="name" placeholder="Анна Петрова" value={account.name} onChange={(e) => setAccount({ ...account, name: e.target.value })} />
              </Field>
              <Field label="E-mail" icon="mail" error={fieldErrors.email}>
                <input type="email" autoComplete="email" placeholder="you@university.ru" value={account.email} onChange={(e) => setAccount({ ...account, email: e.target.value })} />
              </Field>
              <PasswordField meter autoComplete="new-password" placeholder="Не короче 8 символов" value={account.password} error={fieldErrors.password} onChange={(e) => setAccount({ ...account, password: e.target.value })} />
            </div>
            <Btn className="primary lg block" loading={busy}>Далее <Icon name="arrowRight" size={18} /></Btn>
            <div className="center muted small">Уже есть аккаунт? <Link to="/login"><b>Войти</b></Link></div>
          </form>
        ) : (
          <form className="col loose" onSubmit={finish}>
            <div className="col tight"><h1>Ваши предметы</h1><span className="muted">Шаг 2 из 2 · Чему учите и что хотите изучить</span></div>
            <SkillPicker label="Могу научить" items={profile.teach} onChange={(teach) => setProfile({ ...profile, teach })} suggestions={SUBJECTS} />
            <SkillPicker label="Хочу изучить" items={profile.learn} onChange={(learn) => setProfile({ ...profile, learn })} suggestions={SUBJECTS} />
            <Field label="Цель обучения">
              <select value={profile.goal} onChange={(e) => setProfile({ ...profile, goal: e.target.value })}>
                {Object.entries(GOALS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <div className="col tight">
              <strong>Формат занятий</strong>
              <div className="row tight">
                {Object.entries(FORMATS).map(([k, v]) => (
                  <button key={k} type="button" aria-pressed={profile.formats.includes(k)} className={`chip btnlike ${profile.formats.includes(k) ? 'on' : ''}`} onClick={() => toggle('formats', k)}>{v}</button>
                ))}
              </div>
            </div>
            <div className="col tight">
              <strong>Удобное время <span className="muted small">(нажмите на нужные часы)</span></strong>
              <AvailabilityGrid value={profile.slots} onChange={(update) => setProfile((p) => ({ ...p, slots: update(p.slots) }))} />
            </div>
            <div className="row">
              <button type="button" className="btn" onClick={() => { setStep(1); setError(''); }}><Icon name="arrowLeft" size={18} />Назад</button>
              <Btn className="primary right lg" loading={busy}>{busy ? 'Создаём…' : 'Завершить регистрацию'}</Btn>
            </div>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
