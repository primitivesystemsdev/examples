FROM node:24.24.0-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
WORKDIR /app
COPY server.mjs report.ts sample.json ./
COPY first-job/client.mjs first-job/check-job-input.mjs first-job/worker.mjs first-job/_serve.mjs ./first-job/
COPY first-job/job.json first-job/LICENSE ./first-job/
RUN mkdir -p first-job/state && chown node:node first-job/state && chmod 0700 first-job/state \
  && chmod 0755 first-job && chmod 0644 *.mjs *.ts *.json first-job/*.mjs first-job/job.json first-job/LICENSE
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
