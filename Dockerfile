# ---- Build frontend ----
FROM node:22-slim AS build
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run typecheck && npm test && npm run build

# ---- Node/Express runtime ----
FROM node:22-slim AS production
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV NEXSUS_DATA_DIR=/app/data/nexsus

COPY package.json ./
RUN npm install --omit=dev
COPY server.ts ./server.ts
COPY src ./src
COPY --from=build /app/dist ./dist

# Persist this mount outside the container lifecycle.
VOLUME ["/app/data"]
EXPOSE 3000
CMD ["npm", "start"]
