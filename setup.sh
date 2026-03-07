#!/bin/bash
# MailForge Development Setup Script
# This script sets up the local development environment

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   MailForge Dev Setup                  ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

# Function to check command exists
command_exists() {
    command -v "$1" &> /dev/null
}

# Check system requirements
echo -e "${YELLOW}🔍 Checking system requirements...${NC}"

# Check Docker
if ! command_exists docker; then
    echo -e "${RED}❌ Docker is required but not installed. Please install Docker first.${NC}"
    echo "   https://docs.docker.com/get-docker/"
    exit 1
else
    echo -e "${GREEN}✅ Docker is installed${NC}"
fi

# Check Docker Compose
if ! command_exists docker-compose && ! docker compose version &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is required but not installed.${NC}"
    exit 1
else
    echo -e "${GREEN}✅ Docker Compose is installed${NC}"
fi

# Check Node.js
if ! command_exists node; then
    echo -e "${RED}❌ Node.js is required but not installed.${NC}"
    echo "   https://nodejs.org/"
    exit 1
else
    echo -e "${GREEN}✅ Node.js is installed ($(node --version))${NC}"
fi

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ package.json not found. Are you in the MailForge directory?${NC}"
    exit 1
fi

# Create .env file with secure generated secrets if it doesn't exist
if [ ! -f ".env" ]; then
    if [ -f ".env.example" ]; then
        echo -e "${YELLOW}📝 Creating .env from .env.example...${NC}"
        cp .env.example .env
    else
        echo -e "${YELLOW}🔐 Generating secure environment variables...${NC}"

        # Generate secure random keys
        ENCRYPTION_KEY=$(openssl rand -hex 32)
        JWT_SECRET=$(openssl rand -hex 64)
        DB_PASSWORD=$(openssl rand -hex 16)
        REDIS_PASSWORD=$(openssl rand -hex 16)

        cat > .env << EOF
# MailForge Environment Configuration
# Generated on $(date)

NODE_ENV=development

# Database
DATABASE_URL=postgresql://mailforge:${DB_PASSWORD}@localhost:5432/mailforge_db
DB_PASSWORD=${DB_PASSWORD}

# Redis
REDIS_URL=redis://:${REDIS_PASSWORD}@localhost:6379
REDIS_PASSWORD=${REDIS_PASSWORD}

# Security
JWT_SECRET=${JWT_SECRET}
ENCRYPTION_KEY=${ENCRYPTION_KEY}

# OpenAI (for AI features)
# Get your API key from https://platform.openai.com/api-keys
OPENAI_API_KEY=

# Domain
FRONTEND_URL=http://localhost:5173
BACKEND_URL=http://localhost:3000

# SMTP/IMAP Sync
SYNC_INTERVAL=30000
EOF
    fi

    echo -e "${GREEN}✅ .env file created${NC}"
    echo ""
    echo -e "${YELLOW}⚠️  IMPORTANT: Please review .env and update:${NC}"
    echo "   1. Your domain names (FRONTEND_URL, BACKEND_URL) for production"
    echo "   2. OpenAI API key (OPENAI_API_KEY)"
    echo ""
else
    echo -e "${GREEN}✅ .env file already exists${NC}"
fi

# Start infrastructure (postgres + redis) via docker-compose
echo ""
echo -e "${YELLOW}🐳 Starting infrastructure (PostgreSQL + Redis)...${NC}"
docker compose up -d postgres redis
echo -e "${GREEN}✅ Infrastructure started${NC}"

# Wait for postgres to be ready
echo -e "${YELLOW}⏳ Waiting for PostgreSQL to be ready...${NC}"
sleep 5

# Install backend dependencies
echo ""
echo -e "${YELLOW}📦 Installing backend dependencies...${NC}"
cd backend
npm install
echo -e "${GREEN}✅ Backend dependencies installed${NC}"

# Generate Prisma client
echo ""
echo -e "${YELLOW}🔧 Generating Prisma client...${NC}"
npx prisma generate
echo -e "${GREEN}✅ Prisma client generated${NC}"

# Run Prisma migrations
echo ""
echo -e "${YELLOW}🗄️  Running Prisma migrations...${NC}"
if ! npx prisma migrate deploy 2>/dev/null; then
    echo -e "${YELLOW}No existing migrations found, running initial migration...${NC}"
    npx prisma migrate dev --name init
fi
echo -e "${GREEN}✅ Database migrations complete${NC}"

cd ..

# Install frontend dependencies
echo ""
echo -e "${YELLOW}📦 Installing frontend dependencies...${NC}"
npm install
echo -e "${GREEN}✅ Frontend dependencies installed${NC}"

echo ""
echo -e "${GREEN}╔════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║     Setup Complete! 🎉                 ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════╝${NC}"
echo ""
echo -e "${BLUE}📝 Next Steps:${NC}"
echo ""
echo "1. ${YELLOW}Start the backend:${NC}"
echo "   cd backend && npm run dev"
echo ""
echo "2. ${YELLOW}Start the frontend (in a new terminal):${NC}"
echo "   npm run dev"
echo ""
echo "3. ${YELLOW}Open the app:${NC}"
echo "   http://localhost:5173"
echo ""
echo -e "${BLUE}📋 Useful Commands:${NC}"
echo "   Stop infrastructure:  docker compose down"
echo "   View DB:              cd backend && npx prisma studio"
echo ""
echo -e "${GREEN}Happy emailing! 📧${NC}"
echo ""