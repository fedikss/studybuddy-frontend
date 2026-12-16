import { Icon, ThemeToggle } from './ui.jsx';
import { Logo } from './Shell.jsx';

/** Двухколоночный каркас входа и регистрации: слева презентация сервиса, справа форма. */
export default function AuthLayout({ children, wide = false }) {
  return (
    <div className="auth">
      <aside className="hero">
        <Logo />
        <div>
          <h2>Учитесь друг у друга — быстрее и интереснее</h2>
          <p>Находите партнёров, которые сильны там, где вам нужна помощь, и делитесь знаниями в ответ. Видеозвонок, чат и общая доска — в одном месте.</p>
        </div>
        <div className="hero-cards">
          <div className="glass"><div className="ico"><Icon name="target" /></div><div><b>Умный подбор</b><span>Совпадение по предметам, целям и времени</span></div></div>
          <div className="glass"><div className="ico"><Icon name="video" /></div><div><b>Видеозвонок в браузере</b><span>Без установки программ, зашифрованно</span></div></div>
          <div className="glass"><div className="ico"><Icon name="star" /></div><div><b>Отзывы и рейтинг</b><span>Выбирайте проверенных партнёров</span></div></div>
        </div>
      </aside>
      <section className="auth-side">
        <div className="auth-top"><ThemeToggle /></div>
        <div className={`auth-card ${wide ? 'wide' : ''}`}>{children}</div>
      </section>
    </div>
  );
}
