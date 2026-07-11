FROM node:20-alpine AS build

WORKDIR /app

ARG UMI_APP_API_ORIGIN=http://localhost:9105
ARG UMI_APP_BLOG_ORIGIN=http://localhost:9102
ENV UMI_APP_API_ORIGIN=$UMI_APP_API_ORIGIN \
    UMI_APP_BLOG_ORIGIN=$UMI_APP_BLOG_ORIGIN

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
