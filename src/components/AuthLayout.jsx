import { Link } from 'react-router-dom';
import { Icon, ThemeToggle } from './ui.jsx';
import { Logo } from './Shell.jsx';
import { SplitText } from '../motion.jsx';

/** Двухколоночный каркас входа и регистрации: слева презентация сервиса, справа форма. */
export default function AuthLayout({ children, wide = false }) {
  return (
    <div className="auth">
      <aside className="hero">
        <div className="grid-lines" />
        <Logo />
        <div>
          <SplitText as="h2" text="Учитесь друг у друга — быстрее и глубже." delay={150} />
          <p>Партнёр, который силён там, где нужна помощь вам, — и которому поможете вы. Видеозвонок, чат и общая доска в одном окне.</p>
        </div>
        <div className="hero-cards">
          <div className="glass tilt"><div className="ico"><Icon name="target" size={18} /></div><div><b>Умный подбор</b><span>Предметы, цели и время совпадают</span></div></div>
          <div className="glass tilt"><div className="ico"><Icon name="video" size={18} /></div><div><b>Звонок прямо в браузере</b><span>P2P-видео без установки программ</span></div></div>
          <div className="glass tilt"><div className="ico"><Icon name="star" size={18} /></div><div><b>Отзывы и рейтинг</b><span>Выбирайте проверенных партнёров</span></div></div>
        </div>
      </aside>
      <section className="auth-side">
        <div className="auth-top">
          <Link to="/" viewTransition className="btn ghost sm back"><Icon name="arrowLeft" size={16} />На главную</Link>
          <ThemeToggle />
        </div>
        <div className={`auth-card ${wide ? 'wide' : ''}`}>{children}</div>
      </section>
    </div>
  );
}
