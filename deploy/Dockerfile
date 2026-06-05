FROM node:22-alpine AS builder

ARG NUXT_PUBLIC_API_BASE_URL
ENV NUXT_PUBLIC_API_BASE_URL=$NUXT_PUBLIC_API_BASE_URL

WORKDIR /app

RUN npm install -g pnpm@9

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY .env .env
RUN sed -i "s|^NUXT_PUBLIC_API_BASE_URL=.*|NUXT_PUBLIC_API_BASE_URL=${NUXT_PUBLIC_API_BASE_URL}|" .env

COPY app ./app
COPY i18n ./i18n
COPY public ./public
COPY server ./server
COPY nuxt.config.ts tsconfig.json ./

RUN pnpm build


FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV="production"
ENV HOST="0.0.0.0"
ENV PORT="80"
ENV NITRO_HOST="0.0.0.0"
ENV NITRO_PORT="80"

COPY --from=builder /app/.output ./.output

EXPOSE 80

CMD ["node", ".output/server/index.mjs"]