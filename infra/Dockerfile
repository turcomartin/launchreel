# One image for the web and the worker. NOT TESTED in the build workspace (no Docker daemon there).
# Base: Playwright image (Node 22 + Chromium + system libraries). Version = the playwright package.
FROM mcr.microsoft.com/playwright:v1.63.0-noble

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg python3 python3-pip git \
    && rm -rf /var/lib/apt/lists/* \
    && pip3 install --break-system-packages numpy scipy soundfile pyloudnorm pedalboard mido librosa matplotlib pillow
# fluidsynth + fluid-soundfont-gm (141 MB) are not installed: the MVP music engine is numpy.

RUN corepack enable
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/web/package.json apps/web/
COPY apps/worker/package.json apps/worker/
COPY packages/agent/package.json packages/agent/
COPY packages/capture/package.json packages/capture/
COPY packages/db/package.json packages/db/
COPY packages/reel-template/package.json packages/reel-template/
COPY packages/render/package.json packages/render/
COPY packages/storage/package.json packages/storage/
RUN pnpm install --frozen-lockfile
COPY . .
# vendor/ is committed. This check fails the build if it does not match vendor.lock.json.
RUN node scripts/sync-vendor.mjs --check
# Chrome for Remotion + the template bundle, once, at build time.
RUN cd packages/render && pnpm exec remotion browser ensure && pnpm bundle
RUN cd apps/web && pnpm build

ENV NODE_ENV=production DATA_DIR=/data
# Run as the non-root user of the base image. The agent has no shell tool, but defense in depth.
RUN mkdir -p /data && chown -R pwuser:pwuser /data /app
USER pwuser
CMD ["pnpm", "worker"]
