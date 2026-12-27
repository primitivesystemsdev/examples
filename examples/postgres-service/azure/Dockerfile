FROM node:24.24.0-bookworm-slim@sha256:1e2a191da7ef812346099744c3eabe9206ad21fdde53e9c2f5d2eaa76aeb60e0
WORKDIR /opt/reports
COPY --chmod=0444 package.json package-lock.json ./
RUN npm ci --ignore-scripts --omit=dev --no-fund --no-audit --update-notifier=false
WORKDIR /opt/reports/postgres-worker/server
COPY --chmod=0444 input.mjs queue.mjs report.mts service.mjs pool.mjs ./
WORKDIR /opt/reports
USER node
CMD ["node", "postgres-worker/server/service.mjs", "--once"]
