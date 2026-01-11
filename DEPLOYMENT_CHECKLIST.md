# 🚀 MailForge Deployment Checklist

Use this checklist to ensure your production deployment is complete and secure.

## Pre-Deployment

### Infrastructure Setup
- [ ] DigitalOcean Droplet created (2 vCPU, 4GB RAM minimum)
- [ ] Domain name purchased and accessible
- [ ] SSH access to server configured
- [ ] Firewall configured (ports 80, 443, 22, 25, 587, 993)
- [ ] Server updated (`apt update && apt upgrade -y`)

### DNS Configuration
- [ ] A record: `yourdomain.com` → Droplet IP
- [ ] A record: `api.yourdomain.com` → Droplet IP
- [ ] A record: `mail.yourdomain.com` → Droplet IP
- [ ] MX record: `@` → `mail.yourdomain.com` (Priority: 10)
- [ ] SPF TXT record: `v=spf1 mx ~all`
- [ ] DMARC TXT record: `v=DMARC1; p=none; rua=mailto:admin@yourdomain.com`
- [ ] DKIM keys generated and TXT record added

### Prerequisites Installed
- [ ] Docker installed
- [ ] Docker Compose installed
- [ ] Node.js 20+ installed
- [ ] Git installed
- [ ] Text editor (vim/nano) available

## Setup Phase

### Repository & Code
- [ ] Repository cloned to server
- [ ] Branch checked out (main/production)
- [ ] Dependencies installed (`npm install`)
- [ ] Frontend built successfully (`npm run build`)

### Environment Configuration
- [ ] `.env` file created from template
- [ ] `ENCRYPTION_KEY` generated (32-byte hex)
- [ ] `JWT_SECRET` generated (64-byte hex)
- [ ] `DB_PASSWORD` set (strong password)
- [ ] `REDIS_PASSWORD` set (strong password)
- [ ] `OPENAI_API_KEY` configured (if using AI features)
- [ ] `FRONTEND_URL` updated with your domain
- [ ] `BACKEND_URL` updated with your API subdomain

### Database Setup
- [ ] PostgreSQL container started
- [ ] Database created successfully
- [ ] Prisma migrations run (`npx prisma migrate deploy`)
- [ ] Database connection tested
- [ ] Backup strategy configured

### Services Configuration
- [ ] Redis container started and accessible
- [ ] Backend API container built
- [ ] Frontend container built
- [ ] All containers starting successfully
- [ ] Health checks passing

### SSL/HTTPS Setup
- [ ] Caddy installed or Nginx configured
- [ ] SSL certificates obtained (Let's Encrypt)
- [ ] HTTPS redirects working
- [ ] Certificate auto-renewal configured
- [ ] Mixed content warnings resolved

## Testing Phase

### Functional Testing
- [ ] Frontend loads at `https://yourdomain.com`
- [ ] Backend API responds at `https://api.yourdomain.com/health`
- [ ] User registration works
- [ ] User login works
- [ ] JWT tokens generated and validated
- [ ] Email composition saves drafts
- [ ] Email sending works (test email)
- [ ] Email receiving works (IMAP sync)
- [ ] Labels can be created and applied
- [ ] Filters execute correctly
- [ ] Search returns accurate results
- [ ] AI categorization works (if configured)
- [ ] Settings save and persist
- [ ] Import/export functions work

### Security Testing
- [ ] HTTPS enforced (no HTTP access)
- [ ] Passwords encrypted in database (not plaintext)
- [ ] JWT tokens expire correctly
- [ ] Invalid tokens rejected
- [ ] SQL injection tests passed
- [ ] XSS protection verified
- [ ] CORS configured correctly
- [ ] Rate limiting working
- [ ] Security headers present (CSP, HSTS, X-Frame-Options)

### Performance Testing
- [ ] Page load time < 2 seconds
- [ ] API response time < 500ms
- [ ] Email list loads quickly (100+ emails)
- [ ] Search returns results in < 1 second
- [ ] IMAP sync completes within expected time
- [ ] No memory leaks detected
- [ ] Database queries optimized (indexes verified)

### Mobile Testing
- [ ] Responsive design works on mobile
- [ ] Touch targets properly sized (44px minimum)
- [ ] Mobile navigation accessible
- [ ] Email composition works on mobile
- [ ] Attachments upload on mobile
- [ ] No horizontal scrolling issues

## Production Deployment

### Domain & Email Setup
- [ ] SPF, DKIM, DMARC verified at [MXToolbox](https://mxtoolbox.com/)
- [ ] Email deliverability tested (sent to Gmail, Outlook, Yahoo)
- [ ] Not marked as spam
- [ ] Reverse DNS (PTR) record configured
- [ ] Domain reputation monitored

### Monitoring Setup
- [ ] Application logs configured
- [ ] Error tracking service integrated (Sentry)
- [ ] Uptime monitoring configured (UptimeRobot, Pingdom)
- [ ] Performance monitoring (optional: New Relic, DataDog)
- [ ] Disk space alerts configured
- [ ] Email alerts for critical errors

### Backup Configuration
- [ ] Daily database backups automated
- [ ] Backup retention policy set (30 days recommended)
- [ ] Backup restoration tested
- [ ] Off-site backup storage configured
- [ ] Email data backup strategy implemented

### Documentation
- [ ] Admin credentials documented (secure location)
- [ ] API endpoints documented
- [ ] Deployment process documented
- [ ] Rollback procedure documented
- [ ] Disaster recovery plan created
- [ ] Team access documented

### User Setup
- [ ] Default admin user created
- [ ] Admin password changed from default
- [ ] Test user account created
- [ ] User onboarding guide prepared
- [ ] Support email configured

## Post-Deployment

### Week 1 Monitoring
- [ ] Check logs daily for errors
- [ ] Monitor server resource usage (CPU, RAM, disk)
- [ ] Verify email sync working correctly
- [ ] Monitor email deliverability
- [ ] Track user feedback
- [ ] Fix any reported bugs
- [ ] Optimize any slow queries

### Week 2-4 Optimization
- [ ] Database performance analyzed
- [ ] Slow queries optimized
- [ ] Cache hit rate reviewed
- [ ] Email sync interval optimized
- [ ] Background worker performance reviewed
- [ ] Frontend bundle size optimized

### Ongoing Maintenance
- [ ] Weekly server updates scheduled
- [ ] Monthly security patches applied
- [ ] Quarterly dependency updates
- [ ] SSL certificate renewal monitored
- [ ] Backup restoration tested quarterly
- [ ] Disaster recovery drill performed

## Security Hardening

### Server Security
- [ ] SSH key-only authentication enabled
- [ ] Root login disabled
- [ ] Fail2ban installed and configured
- [ ] UFW firewall enabled with minimal rules
- [ ] Automatic security updates enabled
- [ ] Server audit logs enabled

### Application Security
- [ ] All secrets in environment variables
- [ ] No credentials in code or logs
- [ ] API rate limiting enforced
- [ ] Input validation on all endpoints
- [ ] Output encoding prevents XSS
- [ ] SQL injection prevented (parameterized queries)
- [ ] CSRF tokens implemented
- [ ] Secure session management

### Database Security
- [ ] Database not publicly accessible
- [ ] Strong database password set
- [ ] Database user has minimal privileges
- [ ] Connection pooling configured
- [ ] Query logging enabled (for debugging)
- [ ] Encryption at rest configured (optional)

### Email Security
- [ ] SMTP authentication required
- [ ] TLS/SSL encryption enforced
- [ ] SPF alignment checked
- [ ] DKIM signatures validated
- [ ] DMARC policy enforced
- [ ] Email attachments scanned (optional: ClamAV)

## Performance Optimization

### Frontend
- [ ] Static assets served via CDN (optional)
- [ ] Images optimized (WebP format)
- [ ] Lazy loading implemented
- [ ] Code splitting enabled
- [ ] Gzip compression enabled
- [ ] Browser caching configured
- [ ] Service worker for offline support (optional)

### Backend
- [ ] Database connection pooling
- [ ] Redis caching for frequent queries
- [ ] API response caching (where applicable)
- [ ] Async operations for slow tasks
- [ ] Worker queues for background jobs
- [ ] Database indexes on frequently queried columns

### Database
- [ ] EXPLAIN ANALYZE run on slow queries
- [ ] Indexes created for foreign keys
- [ ] Full-text search indexes configured
- [ ] VACUUM run regularly (PostgreSQL)
- [ ] Query plan cache monitored
- [ ] Connection pool size optimized

## Compliance & Legal

### Data Protection
- [ ] Privacy policy published
- [ ] Terms of service published
- [ ] GDPR compliance reviewed (if applicable)
- [ ] Data retention policy defined
- [ ] User data export functionality working
- [ ] User data deletion functionality working

### Email Compliance
- [ ] CAN-SPAM Act compliance (if US-based)
- [ ] Unsubscribe mechanism implemented (newsletters)
- [ ] Physical mailing address in email footer (if required)
- [ ] Email records retained per regulations

## Scaling Considerations (Future)

### When to Scale Up
- [ ] Monitor CPU usage consistently > 80%
- [ ] Monitor RAM usage consistently > 85%
- [ ] Monitor disk I/O wait times
- [ ] Monitor email processing lag
- [ ] Monitor user growth rate

### Scaling Options
- [ ] Vertical scaling (larger Droplet)
- [ ] Horizontal scaling (multiple backend instances)
- [ ] Database read replicas
- [ ] Separate worker servers
- [ ] CDN for static assets
- [ ] Load balancer for multiple backends

## Quick Reference

### Essential Commands

```bash
# View all services status
docker compose ps

# View logs
docker compose logs -f backend
docker compose logs -f postgres

# Restart a service
docker compose restart backend

# Stop all services
docker compose down

# Start all services
docker compose up -d

# Rebuild and restart
docker compose up -d --build

# Database backup
docker compose exec postgres pg_dump -U mailforge mailforge_db > backup-$(date +%Y%m%d).sql

# Database restore
cat backup.sql | docker compose exec -T postgres psql -U mailforge mailforge_db

# View resource usage
docker stats

# Clean up unused Docker resources
docker system prune -a
```

### Important File Locations

```
/home/mailforge/                  # Application directory
  ├── .env                        # Environment variables
  ├── docker-compose.yml          # Container orchestration
  ├── backend/                    # Backend code
  ├── dist/                       # Built frontend
  └── uploads/                    # User uploads

/var/lib/docker/volumes/          # Docker volumes
  ├── mailforge_postgres_data/    # Database data
  └── mailforge_redis_data/       # Redis data

/var/log/                         # System logs
```

### Emergency Contacts

- Domain registrar support: _________________
- DigitalOcean support: support.digitalocean.com
- Email deliverability issues: Check MXToolbox, contact mail provider
- SSL certificate issues: Let's Encrypt community forum

### Key URLs

- Frontend: https://yourdomain.com
- Backend API: https://api.yourdomain.com
- Database: localhost:5432 (not public)
- Redis: localhost:6379 (not public)

---

## Sign-Off

Deployment completed by: ___________________

Date: ___________________

Production URL: ___________________

Initial admin email: ___________________

Notes:
___________________________________________________
___________________________________________________
___________________________________________________

---

**🎉 Congratulations! Your MailForge instance is now in production!**

Remember to:
- Monitor logs regularly
- Apply security updates promptly
- Test backups periodically
- Review performance metrics
- Keep documentation current

For issues or questions, refer to `COMPLETE_BACKEND_ARCHITECTURE.md`.
