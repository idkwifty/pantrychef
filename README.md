# PantryChef

## Запуск

Нужны **Node.js 22.13+** и телефон с Expo Go (SDK 58).

```bash
cd pantrychef
npm install
npx expo start
```

Отсканируйте QR в Expo Go (Android / iOS).

## Что уже есть

- Стартовый опросник: аллергии, рацион, любимые кухни, острота, нелюбимые продукты
- Холодильник: ручной ввод ингредиентов
- Генерация персональных рецептов через OpenAI по продуктам и предпочтениям
- Распознавание продуктов на фото через серверный API
- Вход и регистрация по электронной почте и паролю через Supabase Auth

## Вход и регистрация

Создайте проект в Supabase и скопируйте Project URL и publishable key. В окне **Connect to your project** можно выбрать Framework → Expo, если он доступен; значения также есть в **Project Settings → API**. Создайте локальный `.env` в корне этого репозитория (рядом с `package.json`) по образцу `.env.example` и задайте `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SUPABASE_URL` и `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. `EXPO_PUBLIC_API_URL` должен указывать на полный production-адрес функции `/api/openai`. Названия `NEXT_PUBLIC_...` из примера Next.js не подходят для Expo — используйте именно `EXPO_PUBLIC_...`. Затем перезапустите Expo с очисткой кеша: `npx expo start -c`. Публичный ключ предназначен для приложения; никогда не добавляйте `service_role` key в приложение. Старый ключ `EXPO_PUBLIC_SUPABASE_ANON_KEY` тоже поддерживается.

В Supabase включите **Authentication → Providers → Email**. По умолчанию Supabase может требовать подтверждение почты: после регистрации откройте письмо, подтвердите адрес и войдите в приложение. Для веб-деплоя задайте те же две `EXPO_PUBLIC_` переменные в настройках Vercel и пересоберите приложение. Сессия сохраняется на устройстве; данные PantryChef пока остаются локальными и не синхронизируются между пользователями или устройствами.

Для защищённых API-запросов сервер проверяет access token Supabase. Для работы генерации и распознавания API в Vercel должны быть заданы URL Supabase и публичный ключ (`EXPO_PUBLIC_SUPABASE_URL` и `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, либо серверные `SUPABASE_URL` и `SUPABASE_PUBLISHABLE_KEY`). Поддерживаются также текущие переменные интеграции с префиксом `IDKWIFTY_`/`NEXT_PUBLIC_IDKWIFTY_`. Для удаления аккаунта дополнительно нужен Vercel Secret `SUPABASE_SERVICE_ROLE_KEY` или `IDKWIFTY_SUPABASE_SERVICE_ROLE_KEY` из **Supabase → Project Settings → API Keys**. Это привилегированный ключ: добавляйте его только как Secret в Vercel, никогда в мобильное приложение, Git или переменную с префиксом `EXPO_PUBLIC_`. После изменения переменных пересоберите и задеплойте API.

В разделе настроек пользователь может удалить Supabase-аккаунт. Успешное удаление также очищает локальные данные PantryChef на этом устройстве. Уже переданные сторонним провайдерам данные регулируются их собственными сроками хранения.

## Популярные рецепты по регионам

Пользователь может добровольно нажать **«Рекомендувати у своєму регіоні»** под сгенерированным рецептом. Для региональной подборки отправляются рецепт и двухбуквенный код страны из региональных настроек устройства. В подборке рецепт появляется только после голосов двух разных аккаунтов; прямой доступ к таблице закрыт, запросы идут через авторизованную серверную функцию. На устройстве не запрашивается геолокация.

Перед запуском функции примените `supabase/migrations/202612170001_regional_recipe_recommendations.sql` в **Supabase → SQL Editor**. В Vercel должен быть задан серверный Secret `SUPABASE_SERVICE_ROLE_KEY` (или `IDKWIFTY_SUPABASE_SERVICE_ROLE_KEY`); этот ключ нельзя добавлять в приложение или `EXPO_PUBLIC_` переменные. После применения миграции разверните приложение и API. Пользователи старой iOS-сборки получат функцию только после установки новой сборки.

## Генерация рецептов

Подбор рецептов отправляет продукты, язык приложения и предпочтения на `/api/openai`, который генерирует рецепты с учётом аллергий, диеты, любимых кухонь и уровня остроты. API в папке `api/` — серверная функция Vercel; простой статический хостинг её не запускает. Размещайте проект на Vercel и задайте `OPENAI_API_KEY` в Project Settings → Environment Variables. Ключ хранится только на сервере, а не в приложении.

Для production API также необходим Upstash Redis: создайте базу Redis через интеграцию Vercel или в консоли Upstash и подключите её к Vercel-проекту. API принимает `UPSTASH_REDIS_REST_URL` и `UPSTASH_REDIS_REST_TOKEN`, а также имена `KV_REST_API_URL` / `KV_REST_API_TOKEN` или `STORAGE_URL` / `STORAGE_TOKEN`, которые задаёт интеграция Vercel в зависимости от выбранного префикса. Нужен именно write token; read-only token не подходит. Без URL и write token API намеренно отвечает `503`, чтобы не работать без общего rate limit. Сейчас настроено не более 30 запросов в час на IP; идентификатор IP хешируется перед сохранением счётчика. API отклоняет слишком большие запросы и проверяет формат и размеры входных данных. После подключения базы пересоберите и задеплойте приложение.

Публичная политика приватности для App Store Connect: https://pantrychef-chi-seven.vercel.app/privacy
Публичная страница поддержки для App Store Connect: https://pantrychef-chi-seven.vercel.app/support

Проверить доступность серверной функции можно, открыв `https://<домен-приложения>/api/openai`: ответ должен быть JSON `{"ok":true,"service":"pantrychef-api"}`. Если приложение и API размещены на разных доменах, задайте `EXPO_PUBLIC_API_URL` как полный адрес API до сборки приложения.

## Сканирование фото

Вкладка **Скан** отправляет фото в тот же серверный API, что и генератор рецептов. Пользователям не нужен собственный ключ: настройте `OPENAI_API_KEY` на сервере Vercel. Не добавляйте этот ключ в приложение или `EXPO_PUBLIC_*` переменные.

## Сборка iOS для TestFlight и App Store

Для iOS-релиза нужен аккаунт Apple Developer Program и настроенный Expo EAS. Перед первой сборкой проверьте владельца проекта `owner` в `app.json`, переменные окружения EAS (`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) и секрет `SUPABASE_SERVICE_ROLE_KEY` в Vercel. Добавьте три публичные переменные в EAS Environment для профиля сборки (Expo Dashboard → Project → Environment variables); `EXPO_PUBLIC_API_URL` должен указывать на полный адрес функции `/api/openai` на production-домене. Секрет service role нужен только серверу Vercel.

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform ios --profile preview
```

После установки и проверки preview-сборки на iPhone загрузите production-сборку в App Store Connect и распространяйте её через TestFlight:

```bash
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios --profile production
```

В `app.json` сейчас включена поддержка iPad; перед релизом проверьте интерфейс на iPad и добавьте соответствующий скриншот. Иконка приложения находится в `assets/icon.png`. Splash-изображение пока не настроено: установка совместимого `expo-splash-screen` пакета не завершилась, потому что сетевой доступ к npm в среде разработки отключён.
