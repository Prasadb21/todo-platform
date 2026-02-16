# 📝 Production-Ready Full-Stack Todo Application

A complete, production-ready todo application built with Node.js, Express, PostgreSQL, and Vanilla JavaScript. Fully containerized with Docker and designed for easy Kubernetes deployment.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                            │
│                    (Nginx + HTML/CSS/JS)                    │
│                         Port: 80                            │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP/REST API
┌──────────────────────▼──────────────────────────────────────┐
│                         Backend                             │
│                   (Node.js + Express)                       │
│                        Port: 3000                           │
└──────────────────────┬──────────────────────────────────────┘
                       │ pg connection pool
┌──────────────────────▼──────────────────────────────────────┐
│                       PostgreSQL                            │
│                        Port: 5432                           │
│                    Volume: postgres_data                    │
└─────────────────────────────────────────────────────────────┘
```

## ✨ Features

### Production-Ready Backend

- ✅ Express.js REST API with proper routing
- ✅ PostgreSQL connection pooling with retry logic
- ✅ Environment variable based configuration
- ✅ Graceful shutdown handling (SIGTERM/SIGINT)
- ✅ Request logging with Morgan
- ✅ Error handling middleware
- ✅ Health check endpoints (`/health`, `/ready`)
- ✅ Auto-create database schema on startup
- ✅ CORS enabled for cross-origin requests

### Modern Frontend

- ✅ Clean, responsive UI with modern CSS
- ✅ Vanilla JavaScript (no frameworks)
- ✅ Real-time connection status monitoring
- ✅ Loading states and error handling
- ✅ Optimistic UI updates
- ✅ Stats dashboard (total, active, completed)
- ✅ Human-readable timestamps

### Production Deployment

- ✅ Multi-stage Docker builds
- ✅ Non-root container users
- ✅ Health checks in all services
- ✅ Volume persistence for database
- ✅ Nginx for static file serving
- ✅ Resource limits defined
- ✅ Security headers configured

### Kubernetes-Ready

- ✅ Documented liveness/readiness probes
- ✅ ConfigMap and Secret examples
- ✅ PersistentVolumeClaim guidance
- ✅ Service and Ingress examples

## 📋 Prerequisites

- **Docker** (20.10+) and **Docker Compose** (2.0+)
- **Node.js** (18+) - for local development without Docker
- **PostgreSQL** (15+) - for local development without Docker

## 🚀 Quick Start with Docker

### 1. Clone and Setup

```bash
# Copy environment variables
cp .env.example .env

# (Optional) Edit .env to customize configuration
```

### 2. Start All Services

```bash
docker-compose up --build
```

This will:

- Build the backend and frontend images
- Start PostgreSQL with volume persistence
- Start the backend API (with DB retry logic)
- Start the frontend Nginx server
- Run health checks on all services

### 3. Access the Application

- **Frontend**: http://localhost
- **Backend API**: http://localhost:3000
- **Health Check**: http://localhost:3000/health
- **Readiness Check**: http://localhost:3000/ready

### 4. Stop Services

```bash
# Stop and remove containers
docker-compose down

# Stop and remove containers + volumes (deletes all data)
docker-compose down -v
```

## 🛠️ Local Development (Without Docker)

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Set environment variables
export DB_HOST=localhost
export DB_PORT=5432
export DB_USER=postgres
export DB_PASSWORD=postgres
export DB_NAME=tododb
export PORT=3000

# Start server (with auto-reload)
npm run dev
```

### Frontend Setup

```bash
cd frontend

# Serve with any static server, for example:
npx http-server -p 8080

# Or use VS Code Live Server extension
```

Then update `API_BASE_URL` in [frontend/app.js](frontend/app.js) to `http://localhost:3000`.

### Database Setup

```bash
# Start PostgreSQL
docker run -d \
  --name postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=tododb \
  -p 5432:5432 \
  postgres:15-alpine

# Or use local PostgreSQL installation
psql -U postgres -c "CREATE DATABASE tododb;"
```

## 📚 API Documentation

### Endpoints

| Method | Endpoint     | Description          | Request Body                              | Response                                     |
| ------ | ------------ | -------------------- | ----------------------------------------- | -------------------------------------------- |
| GET    | `/health`    | Liveness check       | -                                         | `{ status: "ok" }`                           |
| GET    | `/ready`     | Readiness check (DB) | -                                         | `{ status: "ready", database: "connected" }` |
| GET    | `/todos`     | List all todos       | -                                         | `[{ id, title, completed, created_at }]`     |
| POST   | `/todos`     | Create new todo      | `{ title: string }`                       | `{ id, title, completed, created_at }`       |
| PUT    | `/todos/:id` | Update todo          | `{ completed?: boolean, title?: string }` | `{ id, title, completed, created_at }`       |
| DELETE | `/todos/:id` | Delete todo          | -                                         | `{ message: "Todo deleted successfully" }`   |

### Example Requests

```bash
# Create a todo
curl -X POST http://localhost:3000/todos \
  -H "Content-Type: application/json" \
  -d '{"title": "Buy groceries"}'

# Get all todos
curl http://localhost:3000/todos

# Mark todo as completed
curl -X PUT http://localhost:3000/todos/1 \
  -H "Content-Type: application/json" \
  -d '{"completed": true}'

# Delete a todo
curl -X DELETE http://localhost:3000/todos/1
```

## 🗄️ Database Schema

```sql
CREATE TABLE todos (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🔒 Security Features

- Non-root users in containers
- Security headers (X-Frame-Options, X-Content-Type-Options, X-XSS-Protection)
- CORS configured
- SQL injection protection via parameterized queries
- Input validation and sanitization
- Error messages without stack traces in production

## 📊 Monitoring & Health Checks

### Docker Compose Health Checks

All services have health checks configured:

```yaml
# Backend health check
test: ["CMD", "node", "-e", "require('http').get(...)"]
interval: 30s
timeout: 10s
retries: 3

# Frontend health check
test: ["CMD", "curl", "-f", "http://localhost/health"]

# Database health check
test: ["CMD-SHELL", "pg_isready -U postgres"]
```

### Kubernetes Health Probes

For Kubernetes deployment, use these probes:

```yaml
# Liveness Probe (restarts if fails)
livenessProbe:
  httpGet:
    path: /health
    port: 3000
  initialDelaySeconds: 30
  periodSeconds: 10
  timeoutSeconds: 5
  failureThreshold: 3

# Readiness Probe (removes from service if fails)
readinessProbe:
  httpGet:
    path: /ready
    port: 3000
  initialDelaySeconds: 10
  periodSeconds: 5
  timeoutSeconds: 3
  failureThreshold: 2
```

## ☸️ Kubernetes Deployment

### 1. Create Secrets

```bash
kubectl create secret generic todo-secrets \
  --from-literal=DB_USER=postgres \
  --from-literal=DB_PASSWORD=your-secure-password \
  --from-literal=DB_NAME=tododb
```

### 2. Create ConfigMap

```bash
kubectl create configmap todo-config \
  --from-literal=NODE_ENV=production \
  --from-literal=DB_HOST=postgres-service \
  --from-literal=DB_PORT=5432
```

### 3. Apply Manifests

Create deployment manifests based on the examples in [docker-compose.yml](docker-compose.yml) comments:

- `postgres-statefulset.yaml` - Database with PVC
- `backend-deployment.yaml` - API service
- `frontend-deployment.yaml` - Web server
- `services.yaml` - ClusterIP/LoadBalancer services
- `ingress.yaml` - External access

```bash
kubectl apply -f k8s/
```

### 4. Example PersistentVolumeClaim

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: postgres-pvc
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
  storageClassName: standard
```

## 🧪 Testing

### Manual Testing

```bash
# Test backend health
curl http://localhost:3000/health

# Test backend readiness
curl http://localhost:3000/ready

# Test frontend
curl http://localhost/

# Test API endpoints
curl http://localhost:3000/todos
```

### Load Testing (Optional)

```bash
# Install Apache Bench
sudo apt-get install apache2-utils

# Test API performance
ab -n 1000 -c 10 http://localhost:3000/todos
```

## 🐛 Troubleshooting

### Backend can't connect to database

```bash
# Check if PostgreSQL is running
docker-compose ps postgres

# View backend logs
docker-compose logs backend

# Check database connection
docker-compose exec postgres psql -U postgres -d tododb -c "SELECT NOW();"
```

### Frontend can't reach backend

```bash
# Check backend health
curl http://localhost:3000/health

# Check Docker network
docker network inspect new_todo-network

# View frontend logs
docker-compose logs frontend
```

### Port already in use

```bash
# Check what's using the port
netstat -ano | findstr :3000  # Windows
lsof -i :3000                 # Linux/Mac

# Change port in .env file
BACKEND_PORT=3001
FRONTEND_PORT=8080
```

## 📁 Project Structure

```
.
├── backend/
│   ├── Dockerfile          # Production backend image
│   ├── package.json        # Node.js dependencies
│   ├── server.js           # Express server with API routes
│   └── .dockerignore       # Files to exclude from image
│
├── frontend/
│   ├── Dockerfile          # Nginx-based frontend image
│   ├── nginx.conf          # Nginx configuration
│   ├── index.html          # Main HTML file
│   ├── style.css           # Styles
│   ├── app.js              # Frontend logic
│   └── .dockerignore       # Files to exclude from image
│
├── docker-compose.yml      # Multi-container orchestration
├── .env.example            # Environment variable template
└── README.md               # This file
```

## 🔧 Configuration

### Environment Variables

| Variable        | Default      | Description              |
| --------------- | ------------ | ------------------------ |
| `DB_HOST`       | `postgres`   | PostgreSQL host          |
| `DB_PORT`       | `5432`       | PostgreSQL port          |
| `DB_USER`       | `postgres`   | Database user            |
| `DB_PASSWORD`   | `postgres`   | Database password        |
| `DB_NAME`       | `tododb`     | Database name            |
| `BACKEND_PORT`  | `3000`       | Backend API port         |
| `FRONTEND_PORT` | `80`         | Frontend web server port |
| `NODE_ENV`      | `production` | Node environment         |

## 📈 Performance Considerations

- Connection pooling: Max 20 connections, 30s idle timeout
- Nginx gzip compression enabled
- Static asset caching (1 year)
- Resource limits defined in docker-compose
- Database indexes on `id` (primary key)

## 🔐 Production Checklist

- [ ] Change default database password
- [ ] Use secrets management (Vault, AWS Secrets Manager, etc.)
- [ ] Enable HTTPS/TLS with valid certificates
- [ ] Set up monitoring (Prometheus, Grafana)
- [ ] Configure log aggregation (ELK, Loki)
- [ ] Set up automated backups for PostgreSQL
- [ ] Implement rate limiting
- [ ] Add authentication/authorization
- [ ] Set up CI/CD pipeline
- [ ] Configure alerting

## 📝 License

ISC

## 🤝 Contributing

Feel free to submit issues and pull requests!

## 👨‍💻 Author

Built with ❤️ using Node.js, Express, PostgreSQL, and Vanilla JavaScript

---

**Need Help?** Check the troubleshooting section or open an issue.
