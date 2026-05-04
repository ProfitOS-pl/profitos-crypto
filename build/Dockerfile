# Pinned at 2026-05-04 from Docker Hub manifest history:
# https://hub.docker.com/_/node/tags?name=22.11.0-bookworm-slim
FROM node:22.11.0-bookworm-slim@sha256:f035ba7ffee18f67200e2eb8018e0f13c954ec16338f264940f701997e3c12da

ENV SOURCE_DATE_EPOCH=1700000000
ENV TZ=UTC
ENV LC_ALL=C.UTF-8

WORKDIR /w

COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund

COPY . .
RUN npm run build:dist

CMD ["sh", "build/build.sh"]
