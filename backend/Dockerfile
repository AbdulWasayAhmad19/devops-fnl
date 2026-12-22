# Backend API - Node.js / Express
FROM node:20-alpine

WORKDIR /app

# Install production dependencies first so this layer is cached
COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

ENV NODE_ENV=production \
    PORT=5000

EXPOSE 5000

# Run as the unprivileged user that ships with the image
USER node

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD wget -qO- http://localhost:5000/api/health || exit 1

CMD ["node", "src/server.js"]
