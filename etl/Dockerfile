FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci || true
COPY fetch_etl.js ./
CMD ["node","fetch_etl.js"]
