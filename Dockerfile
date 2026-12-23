FROM node:24-alpine AS frontend
WORKDIR /app/sportsync-frontend
COPY sportsync-frontend/package*.json ./
RUN npm ci
COPY sportsync-frontend/ ./
RUN npm run build

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=frontend /app/sportsync-frontend/dist ./dist
COPY sportsync-frontend/scripts/serve-demo.mjs ./serve-demo.mjs
EXPOSE 4173
CMD ["node", "serve-demo.mjs", "dist", "4173", "0.0.0.0"]
