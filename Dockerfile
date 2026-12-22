FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund

COPY tsconfig.json ./
COPY src ./src
RUN npm run typecheck

ENV NODE_ENV=production
USER node

CMD ["node", "--import", "tsx", "src/Bot.ts"]
