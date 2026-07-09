FROM node:20-alpine

WORKDIR /app/apps/mobile

COPY apps/mobile/package.json apps/mobile/package-lock.json ./
RUN npm ci

COPY apps/mobile /app/apps/mobile
