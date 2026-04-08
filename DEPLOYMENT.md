# Deployment Guide – Safra AI

## Deployment Options

### Quick Comparison

| Option | Cost/Month | Setup Time | Scalability | Best For |
|--------|-----------|------------|-------------|----------|
| **Vercel + Supabase** | $0-25 | 10 min | Auto | MVP/Demo |
| **Netlify + Supabase** | $0-20 | 15 min | Auto | Static sites |
| **AWS ECS + RDS** | $50-200 | 2-4 hours | High | Production |
| **Self-hosted Docker** | $5-40 | 1 hour | Manual | Full control |

---

## Option 1: Vercel + Supabase (Recommended)

**Best for**: MVP, demo, small-medium scale

### Cost Breakdown

**Free Tier** (< 100 users):
- Vercel Hobby: $0
- Supabase Free: $0
- Mapbox (50K requests): $0
- **Total: $0/month**

**Production** (1K users):
- Vercel Pro: $20/month
- Supabase Pro: $25/month
- Mapbox: $5/month
- **Total: $50/month**

### Deployment Steps

1. **Build the app**

```bash
npm run build
```

2. **Deploy to Vercel**

```bash
npm i -g vercel
vercel login
vercel --prod
```

3. **Configure environment variables**

In Vercel dashboard → Settings → Environment Variables:

```
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbG...
VITE_MAPBOX_TOKEN=pk.eyJ1... (optional)
```

4. **Set up custom domain** (optional)

```bash
vercel domains add safra.ai
```

5. **Enable analytics** (optional)

Vercel dashboard → Analytics → Enable

### Scaling

- Vercel auto-scales based on traffic
- Supabase: Upgrade to Team plan ($599/mo) for dedicated resources
- Edge Functions: Auto-scale, $2 per 1M invocations

---

## Option 2: Netlify + Supabase

**Best for**: Static site hosting with JAMstack

### Deployment Steps

1. **Build and deploy**

```bash
npm run build
npm i -g netlify-cli
netlify login
netlify deploy --prod --dir=dist
```

2. **Configure environment**

`netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[context.production.environment]
  VITE_SUPABASE_URL = "https://xxx.supabase.co"
  VITE_SUPABASE_ANON_KEY = "eyJhbG..."
```

3. **Deploy**

```bash
netlify deploy --prod
```

### Cost

- Netlify Pro: $19/month
- Supabase Pro: $25/month
- **Total: $44/month**

---

## Option 3: AWS ECS + RDS

**Best for**: Enterprise production with high customization needs

### Architecture

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│ CloudFront   │────→│  ECS Fargate │────→│  RDS PG +    │
│   (CDN)      │     │  (Containers)│     │  PostGIS     │
└──────────────┘     └──────────────┘     └──────────────┘
                            │
                     ┌──────▼──────┐
                     │ Elasticache │
                     │   (Redis)   │
                     └─────────────┘
```

### Deployment Steps

1. **Create VPC and Security Groups**

```bash
aws cloudformation deploy \
  --template-file infra/vpc.yaml \
  --stack-name safra-vpc
```

2. **Provision RDS PostgreSQL with PostGIS**

```bash
aws rds create-db-instance \
  --db-instance-identifier safra-db \
  --db-instance-class db.t3.medium \
  --engine postgres \
  --engine-version 15.3 \
  --master-username admin \
  --master-user-password <secure-password> \
  --allocated-storage 50 \
  --vpc-security-group-ids sg-xxx

# Install PostGIS extension
psql -h safra-db.xxx.rds.amazonaws.com -U admin -d safra \
  -c "CREATE EXTENSION postgis;"
```

3. **Build and push Docker image**

```bash
docker build -t safra-ai:latest .
aws ecr create-repository --repository-name safra-ai

docker tag safra-ai:latest <account>.dkr.ecr.us-east-1.amazonaws.com/safra-ai:latest
docker push <account>.dkr.ecr.us-east-1.amazonaws.com/safra-ai:latest
```

4. **Deploy ECS Fargate**

`ecs-task-definition.json`:

```json
{
  "family": "safra-ai",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [
    {
      "name": "safra-web",
      "image": "<account>.dkr.ecr.us-east-1.amazonaws.com/safra-ai:latest",
      "portMappings": [{ "containerPort": 3000 }],
      "environment": [
        { "name": "VITE_SUPABASE_URL", "value": "https://xxx.supabase.co" },
        { "name": "VITE_SUPABASE_ANON_KEY", "value": "eyJhbG..." }
      ]
    }
  ]
}
```

```bash
aws ecs register-task-definition --cli-input-json file://ecs-task-definition.json

aws ecs create-service \
  --cluster safra-cluster \
  --service-name safra-web \
  --task-definition safra-ai \
  --desired-count 2 \
  --launch-type FARGATE \
  --load-balancers targetGroupArn=<alb-target-group>,containerName=safra-web,containerPort=3000
```

5. **Set up CloudFront CDN**

```bash
aws cloudfront create-distribution \
  --origin-domain-name <alb-dns-name> \
  --default-root-object index.html
```

### Cost Estimate (Production)

| Service | Configuration | Cost/Month |
|---------|---------------|------------|
| ECS Fargate | 2 tasks × 0.5 vCPU × 1GB | ~$30 |
| RDS PostgreSQL | db.t3.medium, 50GB | ~$70 |
| Elasticache Redis | cache.t3.micro | ~$15 |
| CloudFront | 1TB transfer | ~$85 |
| ALB | Application Load Balancer | ~$20 |
| **Total** | | **~$220/month** |

---

## Option 4: Self-Hosted Docker

**Best for**: Development, small orgs with existing infrastructure

### Docker Compose

`docker-compose.yml`:

```yaml
version: '3.8'

services:
  web:
    build: .
    ports:
      - "3000:3000"
    environment:
      - VITE_SUPABASE_URL=${VITE_SUPABASE_URL}
      - VITE_SUPABASE_ANON_KEY=${VITE_SUPABASE_ANON_KEY}
      - VITE_MAPBOX_TOKEN=${VITE_MAPBOX_TOKEN}
    depends_on:
      - db

  db:
    image: postgis/postgis:15-3.3
    environment:
      - POSTGRES_DB=safra
      - POSTGRES_USER=safra
      - POSTGRES_PASSWORD=secure_password
    volumes:
      - pgdata:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  pgdata:
```

`Dockerfile`:

```dockerfile
FROM node:18-alpine AS builder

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
```

### Deployment

```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f web

# Run migrations
docker-compose exec db psql -U safra -f /migrations/init.sql
```

### Cost (DigitalOcean Droplet)

- 4 vCPU, 8GB RAM: $48/month
- 100GB storage: Included
- 5TB bandwidth: Included
- **Total: ~$48/month**

---

## CI/CD Pipeline

### GitHub Actions

`.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm test
      - run: npm run build

  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

---

## Monitoring & Observability

### Sentry (Error Tracking)

```typescript
// src/main.tsx
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: "https://xxx@sentry.io/xxx",
  environment: import.meta.env.MODE,
  tracesSampleRate: 0.1,
});
```

### Vercel Analytics

```typescript
// src/main.tsx
import { Analytics } from '@vercel/analytics/react';

<Analytics />
```

### Supabase Metrics

Dashboard → Settings → Usage:
- API requests/day
- Database size
- Realtime connections
- Edge Function invocations

### Custom Metrics

```typescript
// Track safety score requests
await supabase.from('analytics_events').insert({
  event_type: 'safety_score_calculated',
  score: result.score,
  location: { lat, lng },
  timestamp: new Date().toISOString(),
});
```

---

## Performance Optimization

### Frontend

1. **Code splitting**

```typescript
// Lazy load components
const MapView = lazy(() => import('./components/MapView'));
```

2. **Asset optimization**

```bash
npm run build -- --minify esbuild
```

3. **CDN caching**

Vercel headers:

```
# vercel.json
{
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    }
  ]
}
```

### Backend

1. **Safety score caching**

```sql
-- Materialize recent scores
CREATE MATERIALIZED VIEW safety_scores_cache AS
SELECT location, score, updated_at
FROM safety_scores
WHERE updated_at > now() - interval '1 hour';

CREATE INDEX ON safety_scores_cache (location);
```

2. **PostGIS optimization**

```sql
-- Spatial indexes
CREATE INDEX risk_zones_geom_idx ON risk_zones USING GIST (geometry);

-- Analyze tables
ANALYZE risk_zones;
ANALYZE crowd_density;
```

3. **Edge Function caching**

```typescript
// Cache safety scores for 5 minutes
const cacheKey = `safety:${lat}:${lng}:${hour}`;
const cached = await redis.get(cacheKey);
if (cached) return JSON.parse(cached);

const score = await calculateSafetyScore(location);
await redis.setex(cacheKey, 300, JSON.stringify(score));
```

---

## Security Checklist

### Pre-Deployment

- [ ] Environment variables not committed to git
- [ ] HTTPS enabled (automatic with Vercel/Netlify)
- [ ] RLS policies enabled on all tables
- [ ] Rate limiting configured on Edge Functions
- [ ] JWT secret rotation scheduled
- [ ] Database backups enabled (daily)
- [ ] CORS headers configured correctly
- [ ] SQL injection prevention (parameterized queries)
- [ ] XSS prevention (React auto-escapes)

### Post-Deployment

- [ ] Sentry error tracking active
- [ ] Uptime monitoring (UptimeRobot, etc.)
- [ ] SSL certificate valid
- [ ] Security headers (CSP, HSTS)
- [ ] API rate limits tested
- [ ] Backup restore tested

---

## Rollback Plan

### Vercel

```bash
# List deployments
vercel ls

# Rollback to previous
vercel rollback <deployment-url>
```

### AWS ECS

```bash
# List task definitions
aws ecs list-task-definitions --family-prefix safra-ai

# Update service to previous version
aws ecs update-service \
  --cluster safra-cluster \
  --service safra-web \
  --task-definition safra-ai:42  # Previous version
```

### Database Migrations

```sql
-- Rollback last migration
psql -h <db-host> -U safra -d safra \
  -c "SELECT * FROM schema_migrations ORDER BY version DESC LIMIT 1;"

-- Apply rollback script
psql -h <db-host> -U safra -d safra -f migrations/rollback_xxx.sql
```

---

## Support & Maintenance

### Weekly Tasks
- Review error logs (Sentry)
- Check usage metrics (Supabase dashboard)
- Monitor costs (Vercel/AWS billing)

### Monthly Tasks
- Review and optimize slow queries
- Update dependencies (`npm outdated`)
- Test backup restore
- Security audit (`npm audit`)

### Quarterly Tasks
- Review RLS policies
- Rotate secrets/keys
- Load testing
- Disaster recovery drill
