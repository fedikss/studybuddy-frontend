export const LEVELS = { beginner: 'Начальный', intermediate: 'Средний', advanced: 'Продвинутый' };
export const GOALS = { exam: 'Подготовка к экзамену', skill: 'Освоить навык', project: 'Проект', interview: 'Собеседование', hobby: 'Для себя' };
export const FORMATS = { video: 'Видео', chat: 'Чат' };
export const DAYS = { Mon: 'Пн', Tue: 'Вт', Wed: 'Ср', Thu: 'Чт', Fri: 'Пт', Sat: 'Сб', Sun: 'Вс' };
export const USER_STATUS = { active: 'Активен', pending: 'Ожидает верификации', blocked: 'Заблокирован' };
export const REPORT_STATUS = { open: 'Открыта', rejected: 'Отклонена', warned: 'Предупреждение', blocked: 'Заблокирован' };
export const REVIEW_TAGS = ['Понятно объясняет', 'Пунктуален', 'Хорошо подготовился', 'Дружелюбный', 'Полезные материалы'];

/** "Mon-18" → "Пн 18:00" */
export function slotLabel(slot) {
  const [day, hour] = String(slot).split('-');
  return `${DAYS[day] || day} ${hour}:00`;
}

/** Обратное преобразование: ("Mon", 18) → "Mon-18" */
export const slotKey = (day, hour) => `${day}-${String(hour).padStart(2, '0')}`;

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

export function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export const formatTimeRange = (start, end) => {
  const t = (iso) => new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  return `${t(start)}–${t(end)}`;
};

/** "mm:ss" для таймера занятия */
export function formatTimer(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

/** Проверка шага 1 регистрации на клиенте (дублирует серверные правила) */
export function validateAccount({ name, email, password }) {
  const errors = {};
  if (!name || !name.trim()) errors.name = 'Укажите имя';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) errors.email = 'Некорректный e-mail';
  if (!password || password.length < 8) errors.password = 'Не короче 8 символов';
  return errors;
}

/** Надёжность пароля 0–4: длина, регистр, цифры, символы (подсказка на форме, сервер требует только длину). */
export function passwordStrength(password = '') {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-zа-я]/.test(password) && /[A-ZА-Я]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^\w\s]/.test(password)) score += 1;
  else if (/\d/.test(password)) score += 0.5;
  return Math.max(1, Math.min(4, Math.floor(score)));
}

/** «через 3 ч», «через 2 дн.», «идёт сейчас» — для списка занятий */
export function timeUntil(startIso, endIso, now = Date.now()) {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (now >= start && now <= end) return 'идёт сейчас';
  if (now > end) return '';
  const min = Math.round((start - now) / 60000);
  if (min < 60) return `через ${min} мин`;
  if (min < 24 * 60) return `через ${Math.round(min / 60)} ч`;
  return `через ${Math.round(min / 1440)} дн.`;
}

export const dayNum = (iso) => new Date(iso).getDate();
export const monthShort = (iso) => new Date(iso).toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '');
