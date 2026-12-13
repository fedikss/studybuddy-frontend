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

## Ветки (Git Flow)

| Ветка | Назначение |
|---|---|
| `main` | прод: только выпущенные версии (`release/*`, `hotfix/*`) |
| `develop` | интеграция готовых задач, источник для тестового сервера (образ `staging`) |
| `feature/*`, `sandbox/<роль>-<номер>` | задачи и личные ветки разработчиков (``sandbox/frontend-1`, `sandbox/frontend-2``) → PR в `develop` |
| `release/X.Y.Z` | подготовка релиза (версия, CHANGELOG), PR в `main`, затем `main` → `develop` |
| `hotfix/X.Y.Z` | срочное исправление прода: от `main`, PR в `main` и в `develop` |

```bash
git switch sandbox/frontend-1
git fetch origin && git merge origin/develop   # подтянуть свежий develop
# ... работа, небольшие коммиты (Conventional Commits, ключ Jira в конце) ...
npm test && npm run build
git push
```

Затем Pull Request `sandbox/frontend-1` → `develop`: CI (линтер, тесты на Node 20 и 22 или сборка фронтенда, сборка Docker-образа) и «Политика веток» должны быть зелёными, нужен Approve другого участника. После слияния в `develop` «CD» публикует образ `ghcr.io/fedikss/studybuddy-frontend:staging`; после слияния `release/*` в `main` — `:latest`. Прямые коммиты и force-push в `main` и `develop` запрещены. Полный регламент и схема системы — в репозитории [studybuddy](https://github.com/fedikss/studybuddy) (`docs/GIT_FLOW.md`).
