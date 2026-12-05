# Deployment Guide — JSON Translator Studio

Complete production deployment documentation covering **VPS setup**, **PM2**, **Nginx**, **DNS**, **Cloudflare**, and **SSL/TLS**.

---

## 1. Prerequisites
- **Server**: Ubuntu 22.04 / 24.04 LTS VPS with root or `sudo` access
- **Node.js**: v20+ (`node -v`)
- **Database**: MongoDB Atlas or self-hosted MongoDB
- **Domain**: Registered domain name (e.g., `yourdomain.com`)
- **Cloudflare Account**: Free or Pro plan

---

## 2. Server Preparation

Update packages and install Node.js 20+, Git, and Nginx:

```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs git nginx
```

Install **PM2** globally to keep the Next.js process running in the background:

```bash
sudo npm install -g pm2
```

---

## 3. Clone, Configure & Build the App

```bash
cd /var/www
sudo git clone <your-repo-url> json-translator
sudo chown -R $USER:$USER /var/www/json-translator
cd /var/www/json-translator

npm install
```

Create `.env.local` with your production environment variables:

```env
# MongoDB
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/json_translator

# Auth
JWT_SECRET=<strong-random-64-char-secret>
NEXT_PUBLIC_APP_URL=https://yourdomain.com

# AI
GEMINI_API_KEY=<your-gemini-api-key>

# Email (Resend SMTP)
SMTP_HOST=smtp.resend.com
SMTP_PORT=587
SMTP_USER=resend
SMTP_PASS=<your-resend-api-key>
SMTP_FROM=no-reply@yourdomain.com
```

Build the production bundle and start with PM2:

```bash
npm run build
pm2 start npm --name "json-translator" -- start
pm2 save
pm2 startup
```

Verify the app is listening on port `3000`:

```bash
curl -I http://localhost:3000
```

---

## 4. Configure Nginx Reverse Proxy

Create an Nginx server block:

```bash
sudo nano /etc/nginx/sites-available/json-translator
```

Add the following configuration:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site, test the config, and reload Nginx:

```bash
sudo ln -s /etc/nginx/sites-available/json-translator /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

---

## 5. Firewall Setup (UFW)

Allow SSH, HTTP, and HTTPS traffic:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

---

## 6. DNS & Cloudflare Setup

### 6.1 Point Domain Nameservers to Cloudflare
1. Log in to **Cloudflare** → **Add a Site** → enter `yourdomain.com`.
2. Select the **Free** plan.
3. Copy the two Cloudflare nameservers shown.
4. Log in to your domain registrar and replace the existing nameservers with Cloudflare's nameservers.

### 6.2 Configure DNS Records
In Cloudflare → **DNS → Records**, add:

| Type | Name | Content (IPv4) | Proxy Status |
| :--- | :--- | :--- | :--- |
| `A` | `@` | `<YOUR_VPS_IP>` | **Proxied** (Orange cloud) |
| `A` | `www` | `<YOUR_VPS_IP>` | **Proxied** (Orange cloud) |

*(Optional)* For Resend email domain verification, add the `TXT` (SPF/DKIM) and `MX` records provided in the Resend **Domains** dashboard with **DNS only** (grey cloud).

---

## 7. SSL/TLS (HTTPS)

### 7.1 Install Let's Encrypt Certificate on VPS
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

### 7.2 Cloudflare SSL Settings
1. In Cloudflare → **SSL/TLS → Overview**, set encryption mode to **Full (strict)**.
2. In **SSL/TLS → Edge Certificates**, enable:
   - **Always Use HTTPS**
   - **Automatic HTTPS Rewrites**

---

## 8. Updating the App (Zero-Downtime Redeploy)

Whenever you push new code:

```bash
cd /var/www/json-translator
git pull origin main
npm install
npm run build
pm2 reload json-translator
```

---

## 9. Useful PM2 & Nginx Commands

```bash
# View app logs
pm2 logs json-translator

# Check app status
pm2 status

# Restart app
pm2 restart json-translator

# Check Nginx error logs
sudo tail -f /var/nginx/error.log
```
