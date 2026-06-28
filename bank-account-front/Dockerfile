# Stage 1: Build Angular SPA
FROM node:22 AS builder
WORKDIR /app

# Install dependencies (cached layer)
COPY package*.json ./
RUN npm install --legacy-peer-deps

# Copy source and compile production bundle
COPY . .
RUN npm run build -- --configuration=production

# Stage 2: Serve using Nginx
FROM nginx:alpine

# Copy built Angular files to Nginx public folder
COPY --from=builder /app/dist/angular-hello/browser /usr/share/nginx/html

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
