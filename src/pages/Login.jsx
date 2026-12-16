import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Avatar, Btn, ErrorBox, Field, Icon, PasswordField } from '../components/ui.jsx';
import AuthLayout from '../components/AuthLayout.jsx';

const DEMO = [
  { name: 'Алина Смирнова', email: 'alina@edu.hse.ru', password: 'studybuddy1', note: 'Студент' },
  { name: 'Администратор', email: 'admin@studybuddy.ru', password: 'admin12345', note: 'Админка' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Введите корректный e-mail';
    if (!form.password) next.password = 'Введите пароль';
    setErrors(next);
    if (Object.keys(next).length) return;
    setError('');
    setBusy(true);
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === 'admin' ? '/admin' : '/search', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <form className="col loose" onSubmit={submit} noValidate>
        <div className="col tight">
          <h1>С возвращением 👋</h1>
          <span className="muted">Войдите, чтобы продолжить обучение</span>
        </div>
        <ErrorBox>{error}</ErrorBox>
        <div className="col">
          <Field label="E-mail" icon="mail" error={errors.email}>
            <input type="email" autoComplete="username" placeholder="you@university.ru" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <PasswordField value={form.password} error={errors.password} autoComplete="current-password" placeholder="Ваш пароль" onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <Btn className="primary lg block" loading={busy}>{busy ? 'Входим…' : <>Войти <Icon name="arrowRight" size={18} /></>}</Btn>
        <div className="center muted small">Нет аккаунта? <Link to="/register"><b>Зарегистрироваться</b></Link></div>
        <div className="divider">демо-доступ в один клик</div>
        <div className="demo">
          {DEMO.map((d) => (
            <button key={d.email} type="button" onClick={() => { setForm({ email: d.email, password: d.password }); setErrors({}); setError(''); }}>
              <Avatar name={d.name} size="sm" />
              <span><b>{d.name}</b><br /><span className="muted small">{d.note}</span></span>
            </button>
          ))}
        </div>
      </form>
    </AuthLayout>
  );
}
