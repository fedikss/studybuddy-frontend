const TOKEN_KEY = 'studybuddy_token';
const REFRESH_KEY = 'studybuddy_refresh';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getRefreshToken = () => localStorage.getItem(REFRESH_KEY);
export const setToken = (token) => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY));

/** Сохраняет (или очищает) пару токенов: короткий access-JWT и одноразовый refresh-токен. */
export function setSession(data) {
  setToken(data && data.token);
  if (data && data.refreshToken) localStorage.setItem(REFRESH_KEY, data.refreshToken);
  else localStorage.removeItem(REFRESH_KEY);
}

let refreshing = null;
/** Обменивает refresh-токен на новую пару. Параллельные вызовы делят один запрос (токен одноразовый). */
export function refreshSession() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return Promise.resolve(false);
  if (!refreshing) {
    refreshing = fetch('/api/auth/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken }) })
      .then(async (res) => {
        if (!res.ok) {
          setSession(null);
          return false;
        }
        setSession(await res.json());
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

/** Тонкая обёртка над fetch: JSON, токен, ошибки сервера → Error с понятным текстом. */
export async function api(method, path, body, retried = false) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new Error('Нет связи с сервером');
  }
  const data = await res.json().catch(() => ({}));
  // access-токен живёт 15 минут: при 401 один раз обновляем сессию и повторяем запрос
  if (res.status === 401 && !retried && !path.startsWith('/api/auth/') && (await refreshSession())) return api(method, path, body, true);
  if (!res.ok) {
    const err = new Error(data.error || 'Ошибка запроса');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const get = (path) => api('GET', path);
export const post = (path, body) => api('POST', path, body);
export const put = (path, body) => api('PUT', path, body);
export const patch = (path, body) => api('PATCH', path, body);
export const del = (path) => api('DELETE', path);

export const qs = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
  return s ? `?${s}` : '';
};
