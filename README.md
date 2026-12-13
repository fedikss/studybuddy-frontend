# studybuddy-frontend

Веб-интерфейс StudyBuddy: **React 19 + Vite**, 11 экранов по макетам Figma (ЛР5).

Экраны: вход, регистрация (2 шага), профиль, поиск партнёров, календарь и запись, мои занятия, комната занятия, отзыв, админ-панель (дашборд, пользователи, модерация).

## Запуск

```bash
npm install
npm run dev      # http://localhost:5173, запросы /api уходят на gateway (localhost:3000)
npm test
npm run build
docker build -t studybuddy-frontend .
```

## Переменные окружения

Своих переменных нет: адрес API — относительный `/api` (в разработке его проксирует Vite, в Docker — nginx на хост `gateway:3000`).

## Ветки и слияние в прод

Репозиторий — отдельный проект. `main` — прод. Работаем только в личных ветках `sandbox/<роль>-<номер>`:

- `sandbox/frontend-1`, `sandbox/frontend-2` — личные ветки двух фронтенд-разработчиков.

```bash
git switch sandbox/frontend-1
git fetch origin && git merge origin/main     # подтянуть свежий main
# ... работа, небольшие коммиты (Conventional Commits, ключ Jira в конце) ...
npm test && npm run build
git push
```

Затем Pull Request **`sandbox/<роль>-<номер>` → `main`**. Проверки CI и «Политика веток» должны быть зелёными, нужен Approve другого участника. После слияния «CD (прод)» публикует образ `ghcr.io/fedikss/studybuddy-frontend`. Прямые коммиты и force-push в `main` запрещены. Общая схема системы — в репозитории [studybuddy](https://github.com/fedikss/studybuddy).
