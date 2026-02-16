# ---- Base Image ----
FROM node:18-alpine

# Create app directory
WORKDIR /app

# Copy only package files first (better caching)
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production

# Copy app source
COPY . .

# Set environment
ENV NODE_ENV=production

# Use non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

# Expose app port
EXPOSE 5000

# Start app
CMD ["node", "server.js"]
