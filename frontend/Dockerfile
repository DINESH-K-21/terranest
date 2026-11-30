FROM node:24-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build


FROM nginx:stable-alpine

copy --from=builder /app/dist  /var/www/html
COPY nginx.conf /etc/nginx/templates/default.conf.template
ENV BACKEND_URL=http://backend:3000
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]