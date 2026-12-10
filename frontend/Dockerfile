# build the static site
FROM node:24.24.0-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# baked in at build time
ARG VITE_API_URL=http://localhost:8000
RUN npm run build

FROM nginx:1.31.11-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
