# TAM SİQNAL — Node.js runtime (Fly.io / Railway / VPS / Cloudflare Containers)
FROM node:20-alpine

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

# Heç bir xarici npm asılılığı yoxdur — yalnız kod
COPY package.json ./
COPY server.js ./
COPY lib ./lib
COPY public ./public

# Oyun məlumatları üçün kalıcı qovluq (volume bağlaya bilərsiniz)
ENV DATA_DIR=/data
RUN mkdir -p /data && addgroup -S app && adduser -S app -G app && chown -R app:app /app /data
USER app
VOLUME ["/data"]

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server.js"]
