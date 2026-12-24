FROM node:22-alpine

RUN apk add --no-cache tzdata

WORKDIR /app

ENV NODE_ENV=production \
    TZ=Europe/Istanbul

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .
RUN mkdir -p /app/uploads

EXPOSE 5000

CMD ["node", "server.js"]