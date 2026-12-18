# Etapa 1: build de React + Vite
FROM node:22-alpine AS builder
WORKDIR /app/Frontend

COPY Frontend/package.json Frontend/package-lock.json* ./
RUN npm ci || npm install

COPY Frontend/ .
RUN npm run build

# Etapa 2: Nginx sirviendo Landing en / y App en /app/
FROM nginx:alpine AS runner
COPY Frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY Landing/ /usr/share/nginx/html/landing/
COPY docker-compose.yml /usr/share/nginx/html/landing/docker-compose.yml
COPY README.md /usr/share/nginx/html/landing/manual.md
COPY --from=builder /app/Frontend/dist /usr/share/nginx/html/app/

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

