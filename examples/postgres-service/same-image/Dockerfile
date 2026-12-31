# The context holds only this file, web/ and report/. See ../SAME-IMAGE.md.
FROM node:24.24.0-bookworm-slim@sha256:1e2a191da7ef812346099744c3eabe9206ad21fdde53e9c2f5d2eaa76aeb60e0 AS base

FROM base AS report
WORKDIR /opt/reports
COPY --chmod=0444 report/package.json report/package-lock.json ./
RUN npm ci --ignore-scripts --omit=dev --no-fund --no-audit --update-notifier=false
WORKDIR /opt/reports/postgres-worker/server
COPY --chmod=0444 report/input.mjs report/queue.mjs report/report.mts report/service.mjs report/pool.mjs ./

FROM base
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=report /opt/reports /opt/reports
WORKDIR /app
# Next.js can write its cache as the node user.
COPY --chown=node:node web/ ./
USER node
EXPOSE 3000
# No HEALTHCHECK here. The worker shares this image and opens no port.
CMD ["node", "server.js"]
