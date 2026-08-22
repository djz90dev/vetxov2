# Deploy — Vetxo en DigitalOcean

## Arquitectura

```
Opción 1: Todo en un mismo droplet
───────────────────────────────────
Usuario → Nginx (SSL) ─→ /api/* → NestJS (3001) ─→ PostgreSQL (5432)
                       ─→ /*     → Next.js (3000)

Opción 2: Separado (recomendado)
─────────────────────────────────
Usuario → Nginx (SSL) ─→ /*     → Next.js (3000) ─→ Internet ─→ NestJS (3001) ─→ Managed DB
                                                                     (otro droplet)    (DO)
```

---

## Requisitos

| Recurso | Mínimo | Recomendado | Costo aprox |
|---------|--------|-------------|-------------|
| Droplet API | 1 vCPU, 1GB RAM ($6/mes) | 2 vCPU, 2GB ($12/mes) | $6–12 |
| Droplet Frontend | — | Mismo droplet que API | — |
| Managed DB | — | 1 vCPU, 1GB ($15/mes) | $15 |
| Dominio | api.tudominio.com + tudominio.com | — | ~$10/año |

**Total estimado:** $6–27/mes + dominio.

---

## 1. Provisionar el Droplet

### 1.1 Crear droplet
- Ubuntu 24.04 LTS
- Plan: Basic ($6–12/mes)
- Añadir SSH key
- Hostname: `vetxo-api` (o `vetxo` si todo junto)

### 1.2 Primeros pasos

```bash
ssh root@<IP_DROPLET>

apt update && apt upgrade -y
apt install -y nginx git curl

# Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs

# Pnpm (o usa npm si prefieres)
corepack enable && corepack prepare pnpm@latest --activate

# PM2
npm install -g pm2
```

---

## 2. Base de Datos

### Opción A: PostgreSQL en el mismo droplet

```bash
apt install -y postgresql postgresql-client

sudo -u postgres psql <<'SQL'
CREATE DATABASE vetxosaas;
CREATE USER vetxosaas WITH PASSWORD 'generar-contraseña-segura';
GRANT ALL PRIVILEGES ON DATABASE vetxosaas TO vetxosaas;
\c vetxosaas
GRANT ALL ON SCHEMA public TO vetxosaas;
SQL

# Verificar conexión
PGPASSWORD='generar-contraseña-segura' psql -h localhost -U vetxosaas -d vetxosaas -c '\l'
```

La `DATABASE_URL` será:
```
postgresql://vetxosaas:generar-contraseña-segura@localhost:5432/vetxosaas
```

### Opción B: Managed DB de DigitalOcean (recomendado)

1. En el panel de DO: **Databases → Create Database → PostgreSQL**
2. Plan: $15/mes (suficiente para empezar)
3. Elegir la misma región que el droplet
4. En **Trusted Sources**, agregar la IP del droplet
5. Anotar: host, puerto, database, user, password

La `DATABASE_URL` será:
```
postgresql://<user>:<password>@<host>:<port>/<database>?sslmode=require
```

---

## 3. Backend (NestJS)

### 3.1 Subir código

```bash
mkdir -p /opt/vetxo-api
cd /opt/vetxo-api

# Opción A: Desde GitHub
git clone <repo-url> .

# Opción B: Desde tu máquina local (scp)
# rsync -avz --exclude node_modules --exclude .git ./vetxo-api root@<IP>:/opt/vetxo-api
```

### 3.2 Configurar entorno

```bash
cp .env.example .env
nano .env
```

```
NODE_ENV=production
PORT=3001

DATABASE_URL=postgresql://vetxosaas:password@localhost:5432/vetxosaas

JWT_SECRET=<openssl rand -hex 32>
JWT_REFRESH_SECRET=<openssl rand -hex 32>
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
```

Generar secrets:
```bash
echo "JWT_SECRET=$(openssl rand -hex 32)"
echo "JWT_REFRESH_SECRET=$(openssl rand -hex 32)"
```

### 3.3 Build

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
```

Si es primera vez, hacer seed:
```bash
# Seed solo si la DB está vacía
DATABASE_URL=... npx prisma db seed
```

### 3.4 Iniciar con PM2

```bash
pm2 start dist/main.js --name vetxo-api
pm2 save
pm2 startup  # Ejecutar el comando que te muestra
```

### 3.5 Health check

```bash
curl http://localhost:3001/api/health
# → {"status":"ok"}
```

---

## 4. Frontend (Next.js)

### 4.1 Subir código

```bash
mkdir -p /opt/vetxo
cd /opt/vetxo
git clone <repo-url> .
# o rsync desde local
```

### 4.2 Configurar entorno

```bash
nano .env.local
```

```
NEXT_PUBLIC_API_URL=https://api.tudominio.com
NEXT_PUBLIC_PAYPAL_CLIENT_ID=<tu-paypal-client-id>
```

> `NEXT_PUBLIC_API_URL` se usa en dos lugares:
> - **Client-side:** `apiClient` en `src/lib/api-client.ts` → `baseURL: "${NEXT_PUBLIC_API_URL}/api"`
> - **Server-side:** `next.config.ts` rewrites proxy `/api/*` al backend

### 4.3 Build

```bash
npm ci
npm run build
```

### 4.4 Iniciar con PM2

```bash
pm2 start npm --name vetxo-web -- start
pm2 save
```

### 4.5 Verificar

```bash
curl http://localhost:3000
# → HTML del frontend
```

---

## 5. Nginx + SSL (Certbot)

### 5.1 Configuración para un solo droplet (API + Frontend juntos)

Archivo `/etc/nginx/sites-available/vetxo`:

```nginx
server {
    listen 80;
    server_name tudominio.com api.tudominio.com;

    # Frontend (Next.js)
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Backend API (NestJS)
    location /api/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 5.2 Configuración para droplets separados

**Archivo `/etc/nginx/sites-available/vetxo-web`** (en el droplet del frontend):

```nginx
server {
    listen 80;
    server_name tudominio.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location /api/ {
        proxy_pass http://<IP_DROPLET_API>:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

**Archivo `/etc/nginx/sites-available/vetxo-api`** (en el droplet del backend):

```nginx
server {
    listen 80;
    server_name api.tudominio.com;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 5.3 Activar sitio y SSL

```bash
ln -s /etc/nginx/sites-available/vetxo /etc/nginx/sites-enabled/
rm /etc/nginx/sites-enabled/default  # opcional
nginx -t
systemctl restart nginx

# SSL con Certbot
apt install -y certbot python3-certbot-nginx
certbot --nginx -d tudominio.com -d api.tudominio.com
# Renovación automática (certbot agrega el cron automático)
```

---

## 6. GitHub Actions (deploy automático)

### 6.1 Secrets en GitHub

| Secret | Valor |
|--------|-------|
| `DROPLET_HOST` | IP del droplet |
| `DROPLET_USER` | `root` |
| `DROPLET_SSH_KEY` | Private SSH key |
| `DATABASE_URL` | URL de PostgreSQL |
| `JWT_SECRET` | Secret de JWT |
| `JWT_REFRESH_SECRET` | Refresh secret |
| `NEXT_PUBLIC_API_URL` | `https://api.tudominio.com` |
| `NEXT_PUBLIC_PAYPAL_CLIENT_ID` | PayPal Client ID |

### 6.2 Workflow: Backend

`.github/workflows/deploy-api.yml`:

```yaml
name: Deploy API
on:
  push:
    branches: [main]
    paths: ["vetxo-api/**"]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Deploy via rsync
        uses: easingthemes/ssh-deploy@main
        with:
          SSH_PRIVATE_KEY: ${{ secrets.DROPLET_SSH_KEY }}
          REMOTE_HOST: ${{ secrets.DROPLET_HOST }}
          REMOTE_USER: ${{ secrets.DROPLET_USER }}
          SOURCE: "vetxo-api/"
          TARGET: "/opt/vetxo-api"
          EXCLUDE: "node_modules/, .git/"
      - name: Build & restart
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.DROPLET_HOST }}
          username: ${{ secrets.DROPLET_USER }}
          key: ${{ secrets.DROPLET_SSH_KEY }}
          script: |
            cd /opt/vetxo-api
            export DATABASE_URL="${{ secrets.DATABASE_URL }}"
            npm ci
            npx prisma generate
            npx prisma migrate deploy
            npm run build
            pm2 restart vetxo-api
```

### 6.3 Workflow: Frontend

`.github/workflows/deploy-web.yml`:

```yaml
name: Deploy Web
on:
  push:
    branches: [main]
    paths: ["vetxo/**"]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Deploy via rsync
        uses: easingthemes/ssh-deploy@main
        with:
          SSH_PRIVATE_KEY: ${{ secrets.DROPLET_SSH_KEY }}
          REMOTE_HOST: ${{ secrets.DROPLET_HOST }}
          REMOTE_USER: ${{ secrets.DROPLET_USER }}
          SOURCE: "vetxo/"
          TARGET: "/opt/vetxo"
          EXCLUDE: "node_modules/, .next/, .git/"
      - name: Build & restart
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.DROPLET_HOST }}
          username: ${{ secrets.DROPLET_USER }}
          key: ${{ secrets.DROPLET_SSH_KEY }}
          script: |
            cd /opt/vetxo
            export NEXT_PUBLIC_API_URL="${{ secrets.NEXT_PUBLIC_API_URL }}"
            export NEXT_PUBLIC_PAYPAL_CLIENT_ID="${{ secrets.NEXT_PUBLIC_PAYPAL_CLIENT_ID }}"
            npm ci
            npm run build
            pm2 restart vetxo-web
```

---

## 7. Comandos útiles

```bash
# Ver logs
pm2 logs vetxo-api
pm2 logs vetxo-web

# Status
pm2 status

# Reiniciar
pm2 restart vetxo-api
pm2 restart vetxo-web

# Ver DB (solo dev, tunel SSH)
# Desde tu máquina local:
ssh -L 5432:localhost:5432 root@<DROPLET>  # tunel si la DB está en el droplet
npx prisma studio  # en local apuntando a la DB remota
```

---

## 8. Backup de la base de datos

### Con Managed DB de DO
- Backups automáticos diarios (7 días de retención)
- Se restauran desde el panel

### Con PostgreSQL en el droplet

```bash
# Backup diario con cron
0 3 * * * pg_dump -U vetxosaas -h localhost vetxosaas > /backups/vetxo-$(date +\%Y\%m\%d).sql

# Restaurar
psql -U vetxosaas -h localhost vetxosaas < backup.sql
```

---

## 9. Resumen de puertos

| Servicio | Puerto | Acceso |
|----------|--------|--------|
| Nginx | 80 / 443 | Público |
| Next.js | 3000 | Localhost |
| NestJS | 3001 | Localhost |
| PostgreSQL | 5432 | Localhost (o privado si Managed DB) |
| Prisma Studio | 5555 | Solo dev por SSH tunnel |
