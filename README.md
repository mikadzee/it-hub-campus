# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.

## Изолированная демонстрация на Railway

Используйте отдельный сервис, один экземпляр приложения и Node.js с поддержкой `node:sqlite`. Подключите постоянный том к `/data` и задайте `ITHUB_DB_PATH=/data/socialnet.sqlite`. Конфигурация запуска и проверки готовности находится в `railway.toml`. Nitro слушает переменную `PORT`, которую передаёт Railway.

Проверьте HTTPS и подготовьте отдельную демонстрационную базу с группами и учётными записями. Локальные учётные записи описаны в `TEST_ACCOUNTS.md`. Скопируйте SQLite штатным резервным копированием и проверьте восстановление на отдельной базе. После тестового запуска проверьте вход, переписку между двумя участниками, сохранность после перезапуска, переподключение SSE и отказ в доступе третьему аккаунту.

### Статус V3

Работают каталог людей, тематические категории и ветки обсуждений, базовая модерация комментариев, вступление в городские тематические сообщества и уведомления о непрочитанных личных сообщениях. Ветки обсуждений обновляются периодическим запросом, личные чаты используют SSE.

Остаются медиа в публикациях, реакции, подписки, упоминания, жалобы и уведомления в тематических ветках, отдельные обложки сообществ, календари, серверные регистрации на события, полноценная модель проектных команд и распределённые роли модерации. Конфигурация Railway подготовлена, фактическое развёртывание и проверка восстановления тома ещё не выполнены.
