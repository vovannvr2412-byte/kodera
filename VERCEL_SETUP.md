# Настройка ARELT на Vercel

## Параметры проекта

- Framework Preset: `Other`
- Root Directory: корень репозитория
- Build Command: оставить пустым
- Output Directory: оставить пустым

Каталог `api` должен находиться в корне проекта: Vercel автоматически опубликует `api/lead.js` как функцию `/api/lead`.

## Приём заявок

Для прямой отправки в Vordo следуйте [инструкции по подключению формы](NETRUN_SETUP.md#подключение-заявок-к-vordo). В опубликованной версии нужен публичный HTTPS-адрес скрипта. Главная форма работает только через скрипт VORDO. Почтовый API существует отдельно и не заменяет доставку в CRM.

## Отправка заявок через Resend

1. Подключить Resend в Vercel Marketplace либо создать ключ с правом отправки в кабинете Resend.
2. В Vercel открыть **Project → Settings → Environment Variables**.
3. Добавить переменные для Production и Preview:

| Переменная | Значение |
| --- | --- |
| `RESEND_API_KEY` | ключ Resend вида `re_...` |
| `LEAD_TO_EMAIL` | `volodimirnedosekin@yandex.ru` |
| `LEAD_FROM_EMAIL` | `ARELT <onboarding@resend.dev>` |

4. Выполнить Redeploy последнего деплоя.

Тестовый отправитель `onboarding@resend.dev` позволяет отправлять письма только на email владельца аккаунта Resend. Для отправки без этого ограничения нужно подтвердить собственный домен в Resend и заменить `LEAD_FROM_EMAIL`, например на `ARELT <site@ваш-домен.ru>`.

API-ключ нельзя добавлять в репозиторий, HTML или клиентский JavaScript.
