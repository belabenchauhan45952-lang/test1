FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
RUN mkdir -p data
EXPOSE 4000
# Run migrations + seed on boot, then start. Safe to re-run (idempotent).
CMD ["sh","-c","node src/db/seed.js && node src/index.js"]
