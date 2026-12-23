FROM node:22-alpine AS builder
WORKDIR /workspace

# 1. Copy root lockfiles
COPY *.json ./

# 2. Match your actual 'apps/' directory structure
COPY ./apps/web/package.json ./apps/web/package.json
COPY ./apps/api/package.json ./apps/api/package.json

# 3. Install dependencies cleanly
RUN npm ci

# 4. Copy all project files
COPY . .

# 5. Build specifically the web workspace
ARG VITE_API_URL=http://localhost:4000
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build --workspace=@orbit/web

# --- Production Stage ---
FROM nginx:1.28-alpine AS runner

# 6. Copy from /workspace/apps/web/dist/
COPY --from=builder /workspace/apps/web/dist/ /usr/share/nginx/html/

# 7. Copy nginx.conf from apps/web/
COPY ./apps/web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
