# ⚡ Quick Start Guide - MailForge

This guide will get you from zero to a working MailForge email service in 30 minutes.

## Choose Your Path

### Path A: Frontend Only (5 minutes)
Perfect for testing or if you just want the UI with local storage.

### Path B: Full Production Stack (30 minutes)
Complete email service with real SMTP/IMAP on your DigitalOcean server.

---

## Path A: Frontend Only

### Requirements
- Node.js 20+ installed
- Modern web browser

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Open in browser
# Visit: http://localhost:5173
```

That's it! You now have a fully functional email client interface with:
- ✅ Email management (compose, read, organize)
- ✅ Labels and filters
- ✅ AI-powered smart labels (using Spark runtime)
- ✅ Local persistence (data saved in browser)
- ✅ All settings and preferences

**Limitations:**
- No real email sending/receiving
- Data stored locally in browser only
- AI features use Spark runtime (limited)

**Next Steps:**
- Click "Generate Samples" to create test emails
- Try the AI categorization features
- Configure settings and themes
- Test filters and labels

---

## Path B: Full Production Stack

### Requirements
- DigitalOcean account
- Domain name
- 30 minutes of time
- Basic command-line knowledge

### Step 1: Create DigitalOcean Droplet (5 min)

1. Log into DigitalOcean
2. Create new Droplet
   - **Image**: Ubuntu 22.04 LTS
   - **Plan**: Basic (2 vCPU, 4GB RAM, $24/month)
   - **Datacenter**: Choose nearest to you
   - **Authentication**: SSH keys (recommended) or password
3. Wait for creation (2-3 minutes)
4. Note your Droplet's IP address

### Step 2: Configure DNS (10 min)

Go to your domain registrar's DNS settings and add:

```
Type    Name    Value                   TTL
A       @       YOUR_DROPLET_IP         300
A       api     YOUR_DROPLET_IP         300
A       mail    YOUR_DROPLET_IP         300
MX      @       mail.yourdomain.com     300 (Priority: 10)
TXT     @       v=spf1 mx ~all          300
TXT     _dmarc  v=DMARC1; p=none        300
```

**Wait 5-10 minutes for DNS propagation**

### Step 3: Connect to Server (2 min)

```bash
# SSH into your droplet
ssh root@YOUR_DROPLET_IP

# Update system
apt update && apt upgrade -y

# Create non-root user
adduser mailforge
usermod -aG sudo mailforge
su - mailforge
```

### Step 4: Clone and Setup (10 min)

```bash
# Install git
sudo apt install -y git

# Clone repository
git clone https://github.com/yourusername/mailforge.git
cd mailforge

# Run automated setup script
chmod +x setup.sh
./setup.sh
```

The setup script will:
- ✅ Install Docker & Docker Compose
- ✅ Install Node.js
- ✅ Generate secure encryption keys
- ✅ Create `.env` file
- ✅ Build Docker containers
- ✅ Start PostgreSQL, Redis, Backend, Frontend
- ✅ Run database migrations
- ✅ Create admin user

**Expected output:**
```
✅ Docker installed
✅ Docker Compose installed
✅ Node.js installed
✅ .env file created with secure keys
📦 Building Docker containers...
🚀 Starting services...
✅ Setup complete!
```

### Step 5: Configure Environment (2 min)

```bash
# Edit .env file
nano .env
```

Update these values:
```bash
# Update with your actual domain
FRONTEND_URL=https://yourdomain.com
BACKEND_URL=https://api.yourdomain.com

# Add your OpenAI key (for AI features)
OPENAI_API_KEY=sk-your-key-here
```

Save and exit (Ctrl+X, Y, Enter)

```bash
# Restart services to apply changes
docker compose restart
```

### Step 6: Setup HTTPS (3 min)

```bash
# Install Caddy
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update
sudo apt install caddy

# Create Caddyfile
sudo nano /etc/caddy/Caddyfile
```

Paste this (replace with your domain):
```
yourdomain.com {
    reverse_proxy localhost:8080
}

api.yourdomain.com {
    reverse_proxy localhost:3000
}
```

Save and restart Caddy:
```bash
sudo systemctl restart caddy
```

### Step 7: Verify Deployment (2 min)

```bash
# Check all services are running
docker compose ps

# Should see:
# postgres - Up (healthy)
# redis    - Up (healthy)
# backend  - Up
# frontend - Up

# Check logs
docker compose logs -f backend
```

Visit your site: `https://yourdomain.com`

**Default login:**
- Email: `admin@mailforge.com`
- Password: `admin123`

🔒 **Change this password immediately!**

### Step 8: Configure Your Mail Server (5 min)

1. Log into MailForge at `https://yourdomain.com`
2. Click Settings (gear icon)
3. Go to "Domain" tab
4. Enable custom domain
5. Enter your mail server details:

**Example for Gmail:**
```
Domain: gmail.com
Display Name: Your Name

SMTP:
  Host: smtp.gmail.com
  Port: 587
  Username: your-email@gmail.com
  Password: [App Password - not your regular password!]
  Encryption: TLS
  Auth Method: Basic

IMAP:
  Host: imap.gmail.com
  Port: 993
  Username: your-email@gmail.com
  Password: [App Password]
  Encryption: SSL
```

6. Click "Test Connection"
7. Verify both SMTP and IMAP show green ✓
8. Click "Done"

### Step 9: Generate Test Data (optional)

1. Click "Generate Samples" in sidebar
2. Choose categories and quantity
3. Click "Generate"
4. Wait for AI to create realistic test emails

### Step 10: Test Everything

- ✅ Send a test email (Compose button)
- ✅ Check it arrives in recipient's inbox
- ✅ Configure a filter (Settings → Filters)
- ✅ Create labels (Settings → Labels)
- ✅ Try AI categorization (AI Smart Labels)
- ✅ Test undo send (compose and watch the timer)
- ✅ Import/export backup (Settings → Backup)

---

## Troubleshooting

### Services Won't Start

```bash
# Check Docker status
docker compose ps

# View logs for errors
docker compose logs backend
docker compose logs postgres

# Restart all services
docker compose down
docker compose up -d
```

### Can't Access Website

1. **Check DNS**: `dig yourdomain.com` should return your Droplet IP
2. **Check Caddy**: `sudo systemctl status caddy`
3. **Check firewall**: `sudo ufw status` (ports 80, 443 should be open)
4. **Check containers**: `docker compose ps` (all should be "Up")

### Email Not Sending

1. **Test SMTP connection** in Settings → Domain → Test Connection
2. **Check credentials** - Gmail requires App Password, not regular password
3. **View backend logs**: `docker compose logs -f backend | grep -i smtp`
4. **Verify SPF/DKIM** at [MXToolbox](https://mxtoolbox.com/)

### Email Not Receiving (IMAP)

1. **Test IMAP connection** in Settings → Domain → Test Connection
2. **Check sync status** in Mail Server dialog
3. **View worker logs**: `docker compose logs -f backend | grep -i imap`
4. **Manually trigger sync** in Mail Server → Sync tab

### Database Connection Failed

```bash
# Check PostgreSQL is running
docker compose exec postgres pg_isready -U mailforge

# View database logs
docker compose logs postgres

# Restart database
docker compose restart postgres

# Wait 10 seconds
sleep 10

# Restart backend
docker compose restart backend
```

### Out of Disk Space

```bash
# Check disk usage
df -h

# Clean Docker images
docker system prune -a

# Remove old logs
docker compose logs --tail=0 -f > /dev/null

# Compact database (if needed)
docker compose exec postgres psql -U mailforge -d mailforge_db -c "VACUUM FULL;"
```

---

## Gmail Setup Guide

### Creating an App Password for Gmail

1. Go to your [Google Account](https://myaccount.google.com/)
2. Click "Security" in the left sidebar
3. Enable "2-Step Verification" (if not already enabled)
4. Scroll to "2-Step Verification"
5. Scroll down to "App passwords"
6. Click "App passwords"
7. Select "Mail" and "Other (custom name)"
8. Enter "MailForge"
9. Click "Generate"
10. Copy the 16-character password
11. Use this password in MailForge settings (not your regular Gmail password)

**Important:** Keep this password secure! Anyone with it can access your email.

---

## Next Steps After Deployment

### Security Hardening
1. Change default admin password
2. Review `DEPLOYMENT_CHECKLIST.md`
3. Set up monitoring (UptimeRobot, Sentry)
4. Configure automated backups
5. Enable fail2ban for SSH protection

### Customization
1. Update email signature in Settings
2. Create your label system
3. Set up filters for automatic organization
4. Configure AI smart labels
5. Customize vacation responder

### Optimization
1. Monitor server resources
2. Optimize database queries
3. Set up CDN for static assets (optional)
4. Configure Redis caching
5. Tune worker sync intervals

### Documentation
1. Document your configuration
2. Save backup restoration procedure
3. Note admin credentials (securely!)
4. Create runbook for common issues

---

## Useful Commands Reference

```bash
# View all services
docker compose ps

# View logs (live)
docker compose logs -f

# Restart a service
docker compose restart backend

# Stop all services
docker compose down

# Start all services
docker compose up -d

# Rebuild after code changes
docker compose up -d --build

# Database backup
docker compose exec postgres pg_dump -U mailforge mailforge_db > backup.sql

# Database restore
cat backup.sql | docker compose exec -T postgres psql -U mailforge mailforge_db

# Check disk space
df -h

# Check memory usage
free -h

# Check CPU usage
top

# View backend logs only
docker compose logs -f backend

# View last 100 lines
docker compose logs --tail=100 backend

# SSH to server
ssh mailforge@your-droplet-ip

# Update application
cd ~/mailforge
git pull
docker compose up -d --build
```

---

## Getting Help

### Documentation
- **[Complete Architecture](./COMPLETE_BACKEND_ARCHITECTURE.md)** - Comprehensive backend guide
- **[Deployment Checklist](./DEPLOYMENT_CHECKLIST.md)** - Step-by-step deployment verification
- **[PRD](./PRD.md)** - Full feature specifications
- **[Backend Integration](./BACKEND_INTEGRATION.md)** - API and security details

### Common Issues
- DNS not resolving → Wait 10-30 minutes for propagation
- SSL certificate error → Check Caddy logs: `sudo journalctl -u caddy -f`
- Database connection failed → Check PostgreSQL health: `docker compose exec postgres pg_isready`
- Email marked as spam → Verify SPF/DKIM/DMARC at MXToolbox.com

### Support Resources
- DigitalOcean Community: community.digitalocean.com
- Docker Documentation: docs.docker.com
- Caddy Documentation: caddyserver.com/docs
- PostgreSQL Documentation: postgresql.org/docs

---

## Success Checklist

After completing this guide, you should have:

- ✅ Working MailForge instance at your domain
- ✅ HTTPS enabled with valid SSL certificate
- ✅ Email sending working (SMTP)
- ✅ Email receiving working (IMAP)
- ✅ Admin account created and password changed
- ✅ Test emails sent and received successfully
- ✅ Filters and labels configured
- ✅ AI categorization tested
- ✅ Backups configured
- ✅ Monitoring set up

**🎉 Congratulations! You now have your own personal email service!**

---

## What's Next?

1. **Set up your iOS app** - Follow iOS development guide in `COMPLETE_BACKEND_ARCHITECTURE.md`
2. **Invite team members** - Create additional user accounts (if multi-user)
3. **Customize branding** - Update logo, colors, and theme
4. **Optimize performance** - Review performance guide in documentation
5. **Scale up** - When needed, upgrade Droplet or add read replicas

---

**Questions?** Review the full documentation in `COMPLETE_BACKEND_ARCHITECTURE.md` or open an issue.

**Enjoying MailForge?** ⭐ Star the repo and share with others!
