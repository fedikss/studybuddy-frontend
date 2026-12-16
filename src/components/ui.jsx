import { cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { DAYS, LEVELS, initials, passwordStrength, slotKey, USER_STATUS, REPORT_STATUS } from '../lib.js';
import Icon from './Icon.jsx';
import { useTheme } from '../theme.jsx';
import { SplitText } from '../motion.jsx';

export { Icon };

/** Оттенок аватара зависит от имени — у каждого человека свой стабильный цвет. */
const hue = (name = '') => [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
export const Avatar = ({ name, size = '' }) => (
  <div className={`avatar ${size}`} style={{ '--h': hue(name) }} aria-hidden="true">{initials(name) || '?'}</div>
);

export const StatusTag = ({ status, kind = 'user' }) => (
  <span className={`tag ${status}`}>{(kind === 'user' ? USER_STATUS : REPORT_STATUS)[status] || status}</span>
);

export const ErrorBox = ({ children }) =>
  children ? <div className="alert" role="alert"><Icon name="alert" size={18} /><span>{children}</span></div> : null;

export const OkBox = ({ children }) =>
  children ? <div className="ok-alert" role="status"><Icon name="check" size={18} /><span>{children}</span></div> : null;

/** Подпись + поле + ошибка; ошибка привязана к полю через aria-describedby. */
export function Field({ label, error, hint, icon, trail, children }) {
  const id = useId();
  const child = isValidElement(children) ? cloneElement(children, { id, 'aria-invalid': error ? 'true' : undefined, 'aria-describedby': error ? `${id}-e` : undefined }) : children;
  return (
    <div className="field" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 13 }}>
      <label htmlFor={id}>{label}</label>
      {icon || trail ? (
        <div className={`input-wrap ${icon ? 'has-lead' : ''} ${trail ? 'has-trail' : ''}`}>
          {icon && <Icon name={icon} className="lead" />}
          {child}
          {trail && <div className="trail">{trail}</div>}
        </div>
      ) : child}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span className="err" id={`${id}-e`}>{error}</span>}
    </div>
  );
}

/** Поле пароля с кнопкой «показать» и необязательным индикатором надёжности. */
export function PasswordField({ label = 'Пароль', value, onChange, error, autoComplete, meter = false, placeholder, required }) {
  const [shown, setShown] = useState(false);
  const level = passwordStrength(value);
  return (
    <div className="col tight">
      <Field label={label} error={error} icon="lock" trail={<button type="button" className="btn ghost icon sm" onClick={() => setShown(!shown)} aria-label={shown ? 'Скрыть пароль' : 'Показать пароль'}><Icon name={shown ? 'eyeOff' : 'eye'} size={18} /></button>}>
        <input type={shown ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} placeholder={placeholder} required={required} />
      </Field>
      {meter && value && (
        <div className="col tight" aria-live="polite">
          <div className="meter" data-level={level}><i /><i /><i /><i /></div>
          <span className="hint">{['', 'Слабый пароль', 'Можно надёжнее', 'Хороший пароль', 'Отличный пароль'][level]}</span>
        </div>
      )}
    </div>
  );
}

/** Кнопка с индикатором загрузки. */
export function Btn({ loading, children, icon, className = '', ...rest }) {
  return (
    <button className={`btn ${className}`} disabled={loading || rest.disabled} {...rest}>
      {loading ? <span className="spin" /> : icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  );
}

export function Stars({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="stars" role="radiogroup" aria-label="Оценка" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={n === value} className={n <= shown ? 'on' : ''} onMouseEnter={() => setHover(n)} onClick={() => onChange(n)} aria-label={`${n} из 5`}>
          <Icon name="star" fill size={40} />
        </button>
      ))}
    </div>
  );
}

/** Круговой индикатор процента совпадения. */
export function MatchRing({ percent }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const cls = percent >= 70 ? '' : percent >= 40 ? 'mid' : 'low';
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setShown(percent), 60);
    return () => clearTimeout(t);
  }, [percent]);
  return (
    <div className={`ring ${cls}`} role="img" aria-label={`Совпадение ${percent}%`}>
      <svg width="72" height="72" viewBox="0 0 72 72">
        <circle className="track" cx="36" cy="36" r={r} fill="none" strokeWidth="7" />
        <circle className="val" cx="36" cy="36" r={r} fill="none" strokeWidth="7" strokeDasharray={c} strokeDashoffset={c * (1 - shown / 100)} />
      </svg>
      <b>{percent}%</b>
    </div>
  );
}

export const Skeleton = ({ h = 16, w = '100%', r }) => <div className="sk" style={{ height: h, width: w, borderRadius: r }} />;

export function CardSkeleton() {
  return (
    <div className="card row" style={{ gap: 16 }}>
      <Skeleton h={56} w={56} r={16} />
      <div className="col tight grow"><Skeleton h={18} w="40%" /><Skeleton h={14} w="70%" /><Skeleton h={14} w="55%" /></div>
    </div>
  );
}

export const Empty = ({ icon = 'inbox', title, children }) => (
  <div className="empty">
    <div className="ico"><Icon name={icon} size={30} /></div>
    <h3>{title}</h3>
    {children && <div>{children}</div>}
  </div>
);

export const PageHead = ({ title, subtitle, eyebrow, children }) => (
  <div className="page-head">
    <div className="grow">
      {eyebrow && <div className="eyebrow">{eyebrow}</div>}
      {typeof title === 'string' ? <SplitText as="h1" text={title} /> : <h1>{title}</h1>}
      {subtitle && <p>{subtitle}</p>}
    </div>
    {children}
  </div>
);

export const Segmented = ({ options, value, onChange, label }) => (
  <div className="seg" role="tablist" aria-label={label}>
    {options.map((o) => (
      <button key={o.value} type="button" role="tab" aria-selected={value === o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
        {o.label}{o.count !== undefined && <span className="cnt">{o.count}</span>}
      </button>
    ))}
  </div>
);

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button type="button" className="btn ghost icon" onClick={(e) => toggle(e)} aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'} title="Тема оформления">
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  );
}

// ---------- Уведомления ----------
const ToastContext = createContext({ push: () => {} });
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((message, kind = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setItems((list) => [...list, { id, message, kind }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 4200);
  }, []);
  const value = useMemo(() => ({ push, ok: (m) => push(m, 'ok'), error: (m) => push(m, 'error') }), [push]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`} role={t.kind === 'error' ? 'alert' : 'status'}>
            <Icon name={t.kind === 'error' ? 'alert' : 'check'} size={20} /><span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** Модальное окно подтверждения. Закрывается по Esc и клику на фон. */
export function Modal({ title, children, onClose, actions }) {
  const ref = useRef(null);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal col" role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1}>
        <h2>{title}</h2>
        <div className="muted">{children}</div>
        <div className="row" style={{ justifyContent: 'flex-end' }}>{actions}</div>
      </div>
    </div>
  );
}

// ---------- Предметы и доступное время ----------
/** Предметы с уровнем: чипы, быстрые подсказки и строка добавления (регистрация и профиль). */
export function SkillPicker({ label, items, onChange, suggestions = [] }) {
  const [subject, setSubject] = useState('');
  const [level, setLevel] = useState('intermediate');
  const listId = useId();
  const add = (name = subject) => {
    const value = name.trim();
    if (!value || items.some((i) => i.subject.toLowerCase() === value.toLowerCase())) return;
    onChange([...items, { subject: value, level }]);
    setSubject('');
  };
  const rest = suggestions.filter((s) => !items.some((i) => i.subject === s)).slice(0, 6);
  return (
    <div className="col tight">
      <strong>{label}</strong>
      <div className="row wrap tight">
        {items.length === 0 && <span className="muted small">Пока ничего не добавлено</span>}
        {items.map((it) => (
          <span key={it.subject} className="chip">
            {it.subject} · {LEVELS[it.level]}
            <button type="button" aria-label={`Удалить ${it.subject}`} onClick={() => onChange(items.filter((x) => x !== it))}><Icon name="x" size={14} /></button>
          </span>
        ))}
      </div>
      <div className="row">
        <input list={listId} aria-label={`${label}: предмет`} placeholder="Предмет, например Python" value={subject} onChange={(e) => setSubject(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} />
        <datalist id={listId}>{suggestions.map((s) => <option key={s} value={s} />)}</datalist>
        <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Уровень" style={{ width: 160, flex: 'none' }}>
          {Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button type="button" className="btn primary icon" onClick={() => add()} aria-label="Добавить предмет"><Icon name="plus" /></button>
      </div>
      {rest.length > 0 && (
        <div className="row wrap tight">
          <span className="hint">Быстро:</span>
          {rest.map((s) => <button key={s} type="button" className="chip btnlike" onClick={() => add(s)}>+ {s}</button>)}
        </div>
      )}
    </div>
  );
}

/** Сетка доступного времени: дни недели × двухчасовые блоки. */
export const SLOT_HOURS = Array.from({ length: 13 }, (_, i) => 9 + i); // 09:00 … 21:00, по часу
export function AvailabilityGrid({ value, onChange }) {
  // onChange получает функцию-обновитель, чтобы быстрые клики не затирали друг друга
  const toggle = (key) => onChange((cur) => (cur.includes(key) ? cur.filter((x) => x !== key) : [...cur, key]));
  const pad = (n) => String(n).padStart(2, '0');
  return (
    <div className="slotgrid" role="group" aria-label="Удобное время">
      <div />
      {Object.entries(DAYS).map(([d, label]) => <div key={d} className="hd">{label}</div>)}
      {SLOT_HOURS.map((h) => (
        <FragmentRow key={h} hour={h} pad={pad} value={value} toggle={toggle} />
      ))}
    </div>
  );
}

function FragmentRow({ hour, pad, value, toggle }) {
  return (
    <>
      <div className="tm">{pad(hour)}:00</div>
      {Object.keys(DAYS).map((d) => {
        const key = slotKey(d, hour);
        const on = value.includes(key);
        return (
          <button key={key} type="button" className={`slotbtn ${on ? 'on' : ''}`} aria-pressed={on} aria-label={`${DAYS[d]} ${pad(hour)}:00`} onClick={() => toggle(key)}>
            {on && <Icon name="check" size={16} />}
          </button>
        );
      })}
    </>
  );
}

export const SUBJECTS = ['Python', 'Математический анализ', 'Алгоритмы', 'SQL', 'Английский', 'Статистика', 'Машинное обучение', 'Физика'];
