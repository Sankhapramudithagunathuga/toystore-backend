FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

# Packages first: Docker reuses this layer until package-lock.json changes
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src

# Shown by /health, so we can see which version is running
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION

# Do not run as root
USER node
EXPOSE 3000
CMD ["node", "src/index.js"]
