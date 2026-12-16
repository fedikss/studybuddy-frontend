import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, Icon, MatchRing, ThemeToggle } from '../components/ui.jsx';
import { Logo } from '../components/Shell.jsx';
import { Count, SplitText, useSectionProgress } from '../motion.jsx';

const SUBJECTS = ['Математический анализ', 'Python', 'Алгоритмы', 'SQL', 'Английский', 'Статистика', 'Машинное обучение', 'Физика', 'Линейная алгебра', 'Дискретная математика'];
const MANIFESTO = 'Каждый знает что-то, чего не знаете вы. StudyBuddy находит этого человека, совпадает с ним по времени и превращает обмен знаниями в привычку — без репетиторов, без денег, без лишнего шума.';

/** Насколько элемент прошёл через экран: 0 — только появился снизу, 1 — дошёл до верхней трети. */
function useViewProgress() {
  const ref = useRef(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf;
    const update = () => {
      raf = null;
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      setP(Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * 0.75 + r.height * 0.5))));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    addEventListener('scroll', on, { passive: true });
    update();
    return () => { removeEventListener('scroll', on); cancelAnimationFrame(raf); };
  }, []);
  return [ref, p];
}

function Hero() {
  return (
    <section className="lp-hero">
      <div className="grid-lines" />
      <div className="orb" />
      <div className="lp-float a"><div className="wrap-in"><div className="card"><Avatar name="Максим Орлов" size="sm" /><div><b>Максим Орлов</b><div className="muted small">научит матанализу</div></div><MatchRing percent={95} /></div></div></div>
      <div className="lp-float b"><div className="wrap-in"><div className="card"><Icon name="calendar" size={18} /><div><b>Пн, 18:00</b><div className="muted small">окно совпало у обоих</div></div></div></div></div>
      <div className="lp-float c"><div className="wrap-in"><div className="card"><Icon name="chat" size={18} /><div className="small">«Разобрали ряды за час — спасибо!»</div></div></div></div>
      <div className="lp-float d"><div className="wrap-in"><div className="card"><span className="star"><Icon name="star" size={16} fill />4.9</span><div className="muted small">средняя оценка занятий</div></div></div></div>

      <div className="lp-hero-in">
        <span className="lp-badge"><i />Взаимное обучение студентов</span>
        <h1 className="lp-title">
          <SplitText text="Учитесь" delay={100} /> <SplitText text="у тех," delay={220} /><br />
          <SplitText text="кому" delay={340} /> <em><SplitText text="поможете" delay={460} /></em> <SplitText text="вы." delay={580} />
        </h1>
        <p className="lp-sub">StudyBuddy подбирает партнёра по предметам, целям и свободному времени. Вы учите тому, в чём сильны, — и получаете то, чего не хватает.</p>
        <div className="lp-cta">
          <Link to="/register" viewTransition className="btn primary lg magnetic">Начать бесплатно <Icon name="arrowRight" size={18} /></Link>
          <Link to="/login" viewTransition className="btn lg magnetic">У меня есть аккаунт</Link>
        </div>
      </div>
      <a className="lp-scroll" href="#manifesto">листайте<span /></a>
    </section>
  );
}

function Marquee() {
  const row = [...SUBJECTS, ...SUBJECTS];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="track">{row.map((s, i) => <span key={i}>{s}</span>)}</div>
    </div>
  );
}

/** Манифест: слова «зажигаются» по мере прокрутки. */
function Manifesto() {
  const [ref, p] = useViewProgress();
  const words = MANIFESTO.split(' ');
  const lit = Math.round(p * words.length * 1.15);
  return (
    <section className="lp-section" id="manifesto">
      <div className="eyebrow">Идея</div>
      <p ref={ref} className="lp-h scrub" aria-label={MANIFESTO}>
        {words.map((w, i) => <span key={i} aria-hidden="true" className={`sw ${i < lit ? 'lit' : ''}`}>{w} </span>)}
      </p>
    </section>
  );
}

const STEPS = [
  { k: 'Найдите', title: 'Подбор за секунды', text: 'Указываете, что знаете и чему хотите научиться. Алгоритм ищет взаимное совпадение и показывает процент.' },
  { k: 'Запишитесь', title: 'Общее свободное окно', text: 'Календарь сам подсвечивает часы, когда свободны оба. Один клик — и занятие в расписании у обоих.' },
  { k: 'Созвонитесь', title: 'Комната занятия', text: 'Видеозвонок напрямую между браузерами, чат и общая доска. После — короткий отзыв.' },
];

function StepPanel({ i }) {
  if (i === 0) {
    return (
      <>
        {[['Максим Орлов', 95], ['Елена Лебедева', 82], ['Игорь Петров', 64]].map(([n, v]) => (
          <div key={n} className="mini-row"><Avatar name={n} size="sm" /><b className="small" style={{ width: 130 }}>{n}</b><div className="mini-bar"><i style={{ width: `${v}%` }} /></div><b className="small">{v}%</b></div>
        ))}
      </>
    );
  }
  if (i === 1) {
    const cells = Array.from({ length: 28 }, (_, n) => (n === 9 ? 's' : [3, 12, 17, 23].includes(n) ? 'f' : ''));
    return <div className="mini-cal">{cells.map((c, n) => <i key={n} className={c} />)}</div>;
  }
  return (
    <div className="mini-call">
      <div className="col" style={{ alignItems: 'center', gap: 8 }}><Avatar name="Максим Орлов" size="lg" /><span className="small" style={{ opacity: 0.7 }}>Связь установлена</span></div>
      <div className="pip" />
    </div>
  );
}

function Steps() {
  const [ref, p] = useSectionProgress();
  const active = Math.min(STEPS.length - 1, Math.floor(p * STEPS.length * 0.999));
  return (
    <section className="lp-steps" ref={ref}>
      <div className="sticky">
        <div>
          <div className="eyebrow">Как это работает</div>
          <div className="num" aria-hidden="true">
            {STEPS.map((_, i) => <span key={i} style={{ transform: `translateY(${-active * 100}%)` }}>0{i + 1}</span>)}
          </div>
          <div className="rail"><i style={{ transform: `scaleX(${p})` }} /></div>
          <div className="labels">{STEPS.map((s, i) => <b key={s.k} className={i === active ? 'on' : ''}>{s.k}</b>)}</div>
        </div>
        <div className="lp-stage">
          {STEPS.map((s, i) => (
            <div key={s.k} className={`lp-panel ${i < active ? 'past' : i > active ? 'next' : ''}`} aria-hidden={i !== active}>
              <div className="eyebrow">Шаг {i + 1}</div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <StepPanel i={i} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Bento() {
  return (
    <section className="lp-section" style={{ paddingTop: 60 }}>
      <div className="eyebrow">Возможности</div>
      <h2 className="lp-h">Всё для занятия — <span className="dim">в одной вкладке браузера.</span></h2>
      <div className="bento">
        <div className="card s4 tilt" data-reveal>
          <div><h3>Видеозвонок без посредников</h3><p>WebRTC соединяет браузеры напрямую. Сервер только помогает найти друг друга и не видит ваш видеопоток.</p></div>
          <div className="wave">{Array.from({ length: 48 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 12) * -0.1}s` }} />)}</div>
        </div>
        <div className="card s2 ink tilt" data-reveal>
          <div className="big"><Count value={15} suffix=" мин" /></div>
          <div><h3>Короткие токены</h3><p>JWT живёт 15 минут, обновление — одноразовое.</p></div>
        </div>
        <div className="card s2 tilt" data-reveal>
          <div className="lock-anim"><div className="ring2" /><div className="ring2 b" /><Icon name="lock" size={28} /></div>
          <div><h3>Пароли под scrypt</h3><p>Соль, медленный хеш, защита от перебора.</p></div>
        </div>
        <div className="card s2 tilt" data-reveal>
          <Icon name="pen" size={26} />
          <div><h3>Общая доска</h3><p>Рисуете вы — партнёр видит сразу же.</p></div>
        </div>
        <div className="card s2 tilt" data-reveal>
          <Icon name="star" size={26} />
          <div><h3>Честный рейтинг</h3><p>Отзыв можно оставить только после занятия.</p></div>
        </div>
      </div>
    </section>
  );
}

const SHOTS = [
  { k: 'Поиск', title: 'Партнёры с процентом совпадения', rows: [['Максим Орлов', 95], ['Елена Лебедева', 82], ['Артём Волков', 71]] },
  { k: 'Календарь', title: 'Окна, удобные обоим', cal: true },
  { k: 'Занятия', title: 'Расписание с обратным отсчётом', list: ['Ряды и интегралы · через 2 ч', 'SQL: оконные функции · завтра', 'Английский · через 3 дн.'] },
  { k: 'Отзывы', title: 'Оценка после каждой встречи', stars: true },
];

function Gallery() {
  const [ref, p] = useSectionProgress();
  const track = useRef(null);
  const [shift, setShift] = useState(0);
  useEffect(() => {
    const el = track.current;
    if (el) setShift(p * Math.max(0, el.scrollWidth - innerWidth));
  }, [p]);
  return (
    <section className="lp-h-scroll" ref={ref}>
      <div className="sticky">
        <div className="head">
          <div><div className="eyebrow">Экраны</div><h2 className="lp-h" style={{ fontSize: 'clamp(30px,4vw,54px)' }}>Спокойный интерфейс,<br /><span className="dim">который не мешает учиться.</span></h2></div>
          <span className="muted small">{String(Math.min(SHOTS.length, Math.floor(p * SHOTS.length) + 1)).padStart(2, '0')} / {String(SHOTS.length).padStart(2, '0')}</span>
        </div>
        <div className="track" ref={track} style={{ transform: `translateX(${-shift}px)` }}>
          {SHOTS.map((s) => (
            <div key={s.k} className="shot">
              <span className="k">{s.k}</span>
              <h3>{s.title}</h3>
              <div className="body">
                {s.rows && s.rows.map(([n, v]) => <div key={n} className="mini-row" style={{ background: 'var(--surface)' }}><Avatar name={n} size="sm" /><b className="small grow">{n}</b><b className="small">{v}%</b></div>)}
                {s.cal && <div className="mini-cal">{Array.from({ length: 35 }, (_, n) => <i key={n} className={n === 16 ? 's' : [2, 8, 11, 22, 26, 31].includes(n) ? 'f' : ''} />)}</div>}
                {s.list && s.list.map((t) => <div key={t} className="mini-row" style={{ background: 'var(--surface)' }}><Icon name="clock" size={16} /><span className="small">{t}</span></div>)}
                {s.stars && <div className="col" style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}><div className="row tight star">{[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" size={30} fill />)}</div><span className="muted small">«Понятно объясняет» · «Пунктуален»</span></div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stats() {
  return (
    <section className="lp-section" style={{ paddingTop: 40 }}>
      <div className="eyebrow">Под капотом</div>
      <h2 className="lp-h">Микросервисы, <span className="dim">а не монолит.</span></h2>
      <div className="lp-stats">
        <div data-reveal><b><Count value={3} /></b><span>сервиса: auth, core и шлюз</span></div>
        <div data-reveal><b><Count value={2} /></b><span>участника в комнате, P2P-связь</span></div>
        <div data-reveal><b><Count value={14} /></b><span>дней живёт сессия с ротацией</span></div>
        <div data-reveal><b><Count value={0} suffix=" ₽" /></b><span>стоит обмен знаниями</span></div>
      </div>
    </section>
  );
}

function Final() {
  const [ref, p] = useViewProgress();
  return (
    <section className="lp-final" ref={ref}>
      <div className="col" style={{ alignItems: 'center', gap: 34 }}>
        <h2 style={{ transform: `scale(${0.82 + p * 0.18})`, opacity: 0.25 + p * 0.75 }}>Начните<br /><em style={{ fontFamily: 'Georgia, serif', fontWeight: 400 }}>сегодня.</em></h2>
        <div className="lp-cta" style={{ marginTop: 0 }}>
          <Link to="/register" viewTransition className="btn primary lg magnetic">Создать аккаунт <Icon name="arrowRight" size={18} /></Link>
          <Link to="/login" viewTransition className="btn lg magnetic">Войти</Link>
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  return (
    <div className="landing">
      <header className="topbar">
        <div className="topbar-in">
          <Logo />
          <nav className="nav" aria-label="Разделы">
            <a href="#manifesto">Идея</a>
          </nav>
          <div className="userbox right">
            <ThemeToggle />
            <Link to="/login" viewTransition className="btn ghost sm">Войти</Link>
            <Link to="/register" viewTransition className="btn primary sm">Начать</Link>
          </div>
        </div>
      </header>
      <Hero />
      <Marquee />
      <Manifesto />
      <Steps />
      <Bento />
      <Gallery />
      <Stats />
      <Final />
      <footer className="lp-foot"><span>© {new Date().getFullYear()} StudyBuddy · учебный проект ВятГУ</span><span>Сделано на React, Node.js, WebRTC и SQLite</span></footer>
    </div>
  );
}
