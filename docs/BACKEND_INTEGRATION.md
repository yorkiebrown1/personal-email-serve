# Backend Integration Guide

This file documents how to integrate the MailForge frontend with your DigitalOcean backend server.

## API Endpoints

### POST /api/settings

Save user email settings with encrypted passwords.

**Request:**
```json
{
  "customDomain": {
    "enabled": true,
    "domain": "example.com",
    "displayName": "John Doe",
    "smtp": {
      "host": "smtp.example.com",
      "port": 587,
      "username": "user@example.com",
      "password": "app-password-here",
      "encryption": "tls",
      "authMethod": "basic"
    },
    "imap": {
      "host": "imap.example.com",
      "port": 993,
      "username": "user@example.com",
      "password": "app-password-here",
      "encryption": "ssl"
    }
  },
  "timestamp": 1234567890
}
```

**Response:**
```json
{
  "success": true,
  "message": "Settings saved successfully"
}
```

## Security Best Practices

### 1. Password Encryption

Never store passwords in plaintext. Use industry-standard encryption:

**Node.js Example (using crypto):**
```javascript
const crypto = require('crypto');

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY; // Must be 32 bytes
const IV_LENGTH = 16;

function encrypt(text) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decrypt(text) {
  const parts = text.split(':');
  const iv = Buffer.from(parts.shift(), 'hex');
  const encryptedText = Buffer.from(parts.join(':'), 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}
```

### 2. Environment Variables

Store sensitive configuration in environment variables:

**.env file:**
```
ENCRYPTION_KEY=your-32-byte-encryption-key-here
DATABASE_URL=postgresql://user:pass@localhost/mailforge
JWT_SECRET=your-jwt-secret-for-auth
```

### 3. Database Schema

**PostgreSQL Example:**
```sql
CREATE TABLE user_settings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  domain VARCHAR(255),
  display_name VARCHAR(255),
  smtp_host VARCHAR(255),
  smtp_port INTEGER,
  smtp_username VARCHAR(255),
  smtp_password_encrypted TEXT, -- Encrypted password
  smtp_encryption VARCHAR(10),
  smtp_auth_method VARCHAR(20),
  imap_host VARCHAR(255),
  imap_port INTEGER,
  imap_username VARCHAR(255),
  imap_password_encrypted TEXT, -- Encrypted password
  imap_encryption VARCHAR(10),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_settings_user_id ON user_settings(user_id);
```

### 4. Express.js Backend Example

```javascript
const express = require('express');
const { Pool } = require('pg');
const app = express();

app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Middleware to verify JWT token (implement your auth)
const authenticateUser = (req, res, next) => {
  // Your authentication logic here
  req.userId = extractUserIdFromToken(req.headers.authorization);
  next();
};

app.post('/api/settings', authenticateUser, async (req, res) => {
  try {
    const { customDomain } = req.body;
    const userId = req.userId;

    // Encrypt passwords before storing
    const encryptedSmtpPassword = encrypt(customDomain.smtp.password);
    const encryptedImapPassword = encrypt(customDomain.imap.password);

    // Store in database
    await pool.query(`
      INSERT INTO user_settings (
        user_id, domain, display_name,
        smtp_host, smtp_port, smtp_username, smtp_password_encrypted,
        smtp_encryption, smtp_auth_method,
        imap_host, imap_port, imap_username, imap_password_encrypted,
        imap_encryption
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      ON CONFLICT (user_id) DO UPDATE SET
        domain = EXCLUDED.domain,
        display_name = EXCLUDED.display_name,
        smtp_host = EXCLUDED.smtp_host,
        smtp_port = EXCLUDED.smtp_port,
        smtp_username = EXCLUDED.smtp_username,
        smtp_password_encrypted = EXCLUDED.smtp_password_encrypted,
        smtp_encryption = EXCLUDED.smtp_encryption,
        smtp_auth_method = EXCLUDED.smtp_auth_method,
        imap_host = EXCLUDED.imap_host,
        imap_port = EXCLUDED.imap_port,
        imap_username = EXCLUDED.imap_username,
        imap_password_encrypted = EXCLUDED.imap_password_encrypted,
        imap_encryption = EXCLUDED.imap_encryption,
        updated_at = CURRENT_TIMESTAMP
    `, [
      userId,
      customDomain.domain,
      customDomain.displayName,
      customDomain.smtp.host,
      customDomain.smtp.port,
      customDomain.smtp.username,
      encryptedSmtpPassword,
      customDomain.smtp.encryption,
      customDomain.smtp.authMethod,
      customDomain.imap.host,
      customDomain.imap.port,
      customDomain.imap.username,
      encryptedImapPassword,
      customDomain.imap.encryption
    ]);

    res.json({ success: true, message: 'Settings saved successfully' });
  } catch (error) {
    console.error('Error saving settings:', error);
    res.status(500).json({ success: false, error: 'Failed to save settings' });
  }
});

app.get('/api/settings', authenticateUser, async (req, res) => {
  try {
    const userId = req.userId;

    const result = await pool.query(
      'SELECT * FROM user_settings WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.json({ success: true, data: null });
    }

    const row = result.rows[0];

    // Decrypt passwords before sending (only for backend use, not to client!)
    const settings = {
      customDomain: {
        enabled: true,
        domain: row.domain,
        displayName: row.display_name,
        smtp: {
          host: row.smtp_host,
          port: row.smtp_port,
          username: row.smtp_username,
          // Never send decrypted password to client
          password: '********',
          encryption: row.smtp_encryption,
          authMethod: row.smtp_auth_method
        },
        imap: {
          host: row.imap_host,
          port: row.imap_port,
          username: row.imap_username,
          // Never send decrypted password to client
          password: '********',
          encryption: row.imap_encryption
        }
      }
    };

    res.json({ success: true, data: settings });
  } catch (error) {
    console.error('Error loading settings:', error);
    res.status(500).json({ success: false, error: 'Failed to load settings' });
  }
});

app.listen(3000, () => {
  console.log('API server running on port 3000');
});
```

## Alternative: Using Credential Managers

For even better security, consider using dedicated credential management solutions:

### HashiCorp Vault
```bash
# Store credentials
vault kv put secret/mailforge/smtp password="your-password"

# Retrieve in your app
const smtpPassword = await vaultClient.read('secret/mailforge/smtp');
```

### AWS Secrets Manager
```javascript
const AWS = require('aws-sdk');
const secretsManager = new AWS.SecretsManager();

async function getSecret(secretName) {
  const data = await secretsManager.getSecretValue({ SecretId: secretName }).promise();
  return JSON.parse(data.SecretString);
}
```

## SMTP/IMAP Connection Testing

When implementing real connection testing, use libraries like `nodemailer`:

```javascript
const nodemailer = require('nodemailer');
const Imap = require('imap');

// Test SMTP
async function testSmtpConnection(config) {
  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.encryption === 'ssl',
      auth: {
        user: config.username,
        pass: config.password
      }
    });

    await transporter.verify();
    return { success: true, message: 'SMTP connection successful' };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

// Test IMAP
async function testImapConnection(config) {
  return new Promise((resolve) => {
    const imap = new Imap({
      user: config.username,
      password: config.password,
      host: config.host,
      port: config.port,
      tls: config.encryption === 'ssl'
    });

    imap.once('ready', () => {
      imap.end();
      resolve({ success: true, message: 'IMAP connection successful' });
    });

    imap.once('error', (err) => {
      resolve({ success: false, message: err.message });
    });

    imap.connect();
  });
}
```

## Deployment on DigitalOcean

### Using App Platform
1. Push your code to GitHub
2. Create a new App in DigitalOcean App Platform
3. Connect your repository
4. Add environment variables in the App settings
5. Deploy

### Using Droplet
1. Set up a Droplet with Node.js
2. Install PM2 for process management: `npm install -g pm2`
3. Clone your repository
4. Set up environment variables in `.env`
5. Start with PM2: `pm2 start server.js`
6. Set up Nginx as reverse proxy
7. Configure SSL with Let's Encrypt

## OAuth2 Implementation (Gmail)

For Gmail OAuth2, you'll need to:

1. Create a project in Google Cloud Console
2. Enable Gmail API
3. Create OAuth 2.0 credentials
4. Implement the OAuth flow in your backend
5. Store refresh tokens securely

Example using `googleapis`:
```javascript
const { google } = require('googleapis');

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.REDIRECT_URI
);

// Generate auth URL
const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: ['https://mail.google.com/']
});

// Exchange code for tokens
const { tokens } = await oauth2Client.getToken(code);
oauth2Client.setCredentials(tokens);

// Store refresh_token in database
```

## Security Checklist

- [ ] Passwords encrypted in database
- [ ] HTTPS/TLS enabled
- [ ] Environment variables used for secrets
- [ ] Input validation on all endpoints
- [ ] Rate limiting implemented
- [ ] CORS configured properly
- [ ] Authentication/authorization required
- [ ] SQL injection prevention (parameterized queries)
- [ ] Regular security audits
- [ ] Backup strategy in place
