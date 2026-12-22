FROM node:22-bookworm-slim

# yt-dlp searches YouTube and downloads audio. It needs Python.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ADD --chmod=755 https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp /usr/local/bin/yt-dlp

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund

COPY tsconfig.json ./
COPY src ./src
RUN npm run typecheck

ENV NODE_ENV=production
USER node

CMD ["node", "--import", "tsx", "src/Bot.ts"]
