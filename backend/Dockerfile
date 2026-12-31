FROM node:24-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN HUSKY=0 npm ci

COPY prisma.config.ts ./
COPY prisma ./prisma
COPY tsconfig*.json ./
COPY src ./src

RUN npx prisma generate && npm run build

FROM node:24-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

COPY --from=build --chown=node:node /app/dist ./dist

USER node

EXPOSE 3333

CMD ["node", "dist/server.js"]
