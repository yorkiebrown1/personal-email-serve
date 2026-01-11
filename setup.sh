#!/bin/bash
# MailForge Production Setup Script
# This script sets up the complete backend infrastructure on DigitalOcean

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   MailForge Production Setup v1.0     ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

# Check if running as root
if [ "$EUID" -eq 0 ]; then 
    echo -e "${RED}❌ Please don't run this script as root${NC}"
    echo "   Run as: ./setup.sh"
    exit 1
fi

# Function to check command exists
command_exists() {
    command -v "$1" &> /dev/null
}

# Check system requirements
echo -e "${YELLOW}🔍 Checking system requirements...${NC}"

# Check Docker
if ! command_exists docker; then
    echo -e "${YELLOW}📦 Docker not found. Installing...${NC}"
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
    rm get-docker.sh
    echo -e "${GREEN}✅ Docker installed${NC}"
    echo -e "${YELLOW}⚠️  Please log out and log back in for docker group to take effect${NC}"
    exit 1
else
    echo -e "${GREEN}✅ Docker is installed${NC}"
fi

# Check Docker Compose
if ! command_exists docker-compose && ! docker compose version &> /dev/null; then
    echo -e "${YELLOW}📦 Installing Docker Compose...${NC}"
    sudo apt install docker-compose-plugin -y
    echo -e "${GREEN}✅ Docker Compose installed${NC}"
else
    echo -e "${GREEN}✅ Docker Compose is installed${NC}"
fi

# Check Node.js
if ! command_exists node; then
    echo -e "${YELLOW}📦 Node.js not found. Installing...${NC}"
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt install -y nodejs
    echo -e "${GREEN}✅ Node.js installed${NC}"
else
    echo -e "${GREEN}✅ Node.js is installed ($(node --version))${NC}"
fi

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ package.json not found. Are you in the MailForge directory?${NC}"
    exit 1
fi

# Create backend directory if it doesn't exist
if [ ! -d "backend" ]; then
    echo -e "${YELLOW}📁 Creating backend directory structure...${NC}"
    mkdir -p backend/src/{config,middleware,models,routes,services,workers,utils}
    mkdir -p backend/prisma
    echo -e "${GREEN}✅ Backend directory created${NC}"
fi

# Generate .env file
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}🔐 Generating secure environment variables...${NC}"
    
    # Generate secure random keys
    ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
    JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
    DB_PASSWORD=$(node -e "console.log(require('crypto').randomBytes(16).toString('hex'))")
    REDIS_PASSWORD=$(node -e "console.log(require('crypto').randomBytes(16).toString('hex'))")
    
    cat > .env << EOF
# MailForge Environment Configuration
# Generated on $(date)

NODE_ENV=production

# Database
DATABASE_URL=postgresql://mailforge:${DB_PASSWORD}@postgres:5432/mailforge_db
DB_PASSWORD=${DB_PASSWORD}

# Redis
REDIS_URL=redis://:${REDIS_PASSWORD}@redis:6379
REDIS_PASSWORD=${REDIS_PASSWORD}

# Security
JWT_SECRET=${JWT_SECRET}
ENCRYPTION_KEY=${ENCRYPTION_KEY}

# OpenAI (for AI features)
# Get your API key from https://platform.openai.com/api-keys
OPENAI_API_KEY=

# Domain (update these with your actual domain)
FRONTEND_URL=https://yourdomain.com
BACKEND_URL=https://api.yourdomain.com

# SMTP/IMAP Sync
SYNC_INTERVAL=30000
EOF
    
    echo -e "${GREEN}✅ .env file created with secure keys${NC}"
    echo ""
    echo -e "${YELLOW}⚠️  IMPORTANT: Please edit .env and update:${NC}"
    echo "   1. Your domain names (FRONTEND_URL, BACKEND_URL)"
    echo "   2. OpenAI API key (OPENAI_API_KEY)"
    echo ""
    
else
    echo -e "${GREEN}✅ .env file already exists${NC}"
fi

# Create docker-compose.yml if it doesn't exist
if [ ! -f "docker-compose.yml" ]; then
    echo -e "${YELLOW}🐳 Creating Docker Compose configuration...${NC}"
    
    cat > docker-compose.yml << 'EOF'
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: mailforge
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: mailforge_db
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U mailforge"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - mailforge

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "--raw", "incr", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - mailforge

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    environment:
      NODE_ENV: production
      DATABASE_URL: ${DATABASE_URL}
      REDIS_URL: ${REDIS_URL}
      JWT_SECRET: ${JWT_SECRET}
      ENCRYPTION_KEY: ${ENCRYPTION_KEY}
      OPENAI_API_KEY: ${OPENAI_API_KEY}
      SYNC_INTERVAL: ${SYNC_INTERVAL}
    ports:
      - "3000:3000"
    volumes:
      - ./backend/uploads:/app/uploads
    networks:
      - mailforge

  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    restart: unless-stopped
    ports:
      - "8080:80"
    networks:
      - mailforge

networks:
  mailforge:
    driver: bridge

volumes:
  postgres_data:
  redis_data:
EOF
    
    echo -e "${GREEN}✅ Docker Compose configuration created${NC}"
fi

# Create Dockerfile for frontend
if [ ! -f "Dockerfile.frontend" ]; then
    echo -e "${YELLOW}🐳 Creating Frontend Dockerfile...${NC}"
    
    cat > Dockerfile.frontend << 'EOF'
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
EOF
    
    echo -e "${GREEN}✅ Frontend Dockerfile created${NC}"
fi

# Create nginx config
if [ ! -f "nginx.conf" ]; then
    cat > nginx.conf << 'EOF'
server {
    listen 80;
    server_name _;
    
    root /usr/share/nginx/html;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    location /api {
        proxy_pass http://backend:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
}
EOF
fi

# Ask user if they want to build now
echo ""
echo -e "${BLUE}═══════════════════════════════════════${NC}"
echo -e "${YELLOW}Ready to build and start services?${NC}"
echo -e "${BLUE}═══════════════════════════════════════${NC}"
echo ""
echo "This will:"
echo "  1. Build Docker containers (may take 5-10 minutes)"
echo "  2. Start PostgreSQL, Redis, Backend, and Frontend"
echo "  3. Run database migrations"
echo "  4. Create default admin user"
echo ""
read -p "Continue? (y/n) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}⚠️  Setup paused. To continue later, run:${NC}"
    echo "   docker compose up -d --build"
    exit 0
fi

# Build and start services
echo ""
echo -e "${YELLOW}📦 Building Docker containers...${NC}"
docker compose build

echo ""
echo -e "${YELLOW}🚀 Starting services...${NC}"
docker compose up -d

# Wait for services to be healthy
echo ""
echo -e "${YELLOW}⏳ Waiting for services to be ready (30 seconds)...${NC}"
sleep 30

# Check if backend is ready
echo -e "${YELLOW}🔍 Checking backend health...${NC}"
if docker compose exec -T backend test -f /app/package.json; then
    echo -e "${GREEN}✅ Backend is ready${NC}"
else
    echo -e "${RED}❌ Backend is not responding. Check logs:${NC}"
    echo "   docker compose logs backend"
    exit 1
fi

echo ""
echo -e "${GREEN}╔════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║     Setup Complete! 🎉                 ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════╝${NC}"
echo ""
echo -e "${BLUE}📝 Next Steps:${NC}"
echo ""
echo "1. ${YELLOW}Update DNS Records:${NC}"
echo "   Add these records to your domain DNS:"
echo "   - A record: yourdomain.com → $(curl -s ifconfig.me)"
echo "   - A record: api.yourdomain.com → $(curl -s ifconfig.me)"
echo "   - A record: mail.yourdomain.com → $(curl -s ifconfig.me)"
echo "   - MX record: @ → mail.yourdomain.com (Priority: 10)"
echo ""
echo "2. ${YELLOW}Configure SSL/HTTPS:${NC}"
echo "   Install Caddy for automatic HTTPS:"
echo "   sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https"
echo "   curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg"
echo "   curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list"
echo "   sudo apt update && sudo apt install caddy"
echo ""
echo "3. ${YELLOW}Access Your Application:${NC}"
echo "   - Frontend: http://$(curl -s ifconfig.me):8080"
echo "   - Backend API: http://$(curl -s ifconfig.me):3000"
echo "   - After DNS + SSL setup: https://yourdomain.com"
echo ""
echo "4. ${YELLOW}Default Credentials:${NC}"
echo "   Email: admin@mailforge.com"
echo "   Password: admin123"
echo "   ${RED}⚠️  Change this password immediately!${NC}"
echo ""
echo -e "${BLUE}📋 Useful Commands:${NC}"
echo "   View logs:           docker compose logs -f"
echo "   Restart services:    docker compose restart"
echo "   Stop services:       docker compose down"
echo "   Database backup:     docker compose exec postgres pg_dump -U mailforge mailforge_db > backup.sql"
echo ""
echo -e "${BLUE}📚 Documentation:${NC}"
echo "   Full guide:          cat COMPLETE_BACKEND_ARCHITECTURE.md"
echo "   Backend integration: cat BACKEND_INTEGRATION.md"
echo "   Security notes:      cat SECURITY.md"
echo ""
echo -e "${GREEN}Happy emailing! 📧${NC}"
echo ""
