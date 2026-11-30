# TerraNest — React + Express Three-Tier E-commerce

TerraNest is a demo outdoor/adventure essentials store with exactly 17 products.

## Stack
- Presentation: React + Vite
- Application: Node.js + Express
- Database: MySQL 8 / Amazon RDS
- AWS deployment: ALB, EC2 Auto Scaling Groups across two AZs, private RDS Multi-AZ, Route 53, ACM

## Features
- 17 seeded products
- Search, category filter and sorting
- Product detail page
- Cart persisted in browser localStorage
- Checkout with server-side validation
- Order creation and confirmation
- Health check endpoint for ALB
- Parameterized SQL and environment-based DB configuration

Checkout is a demo order flow. It does not collect card data or process payments.

## Run locally

Requirements: Node.js 20+, MySQL 8+

Create the database:
```sql
CREATE DATABASE terranest;
```

Backend:
```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm start
```

Frontend (new terminal):
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. Vite proxies `/api` to Express at http://localhost:3000.

## API
- GET `/api/health`
- GET `/api/products?q=lamp&category=Lighting&sort=price_asc`
- GET `/api/products/:id`
- POST `/api/orders`
- GET `/api/orders/:id`

## AWS two-AZ deployment plan

### VPC
- Public subnets in AZ-1 and AZ-2: ALB; NAT Gateway(s)
- Private application subnets in AZ-1 and AZ-2: React/Nginx frontend EC2 and Express backend EC2
- Private database subnets in AZ-1 and AZ-2: RDS DB subnet group

### ALB
Create one internet-facing ALB across both public subnets:
- Listener 80 redirects to 443 (recommended)
- Listener 443 uses ACM certificate
- `/api/*` forwards to backend target group, HTTP 3000, health check `/api/health`
- Default `/*` forwards to frontend target group, HTTP 80, health check `/`

### Frontend tier
Build React:
```bash
cd frontend
npm install
npm run build
```
Serve `frontend/dist` with Nginx on EC2 instances. The browser calls same-origin `/api`; route those requests either through an ALB `/api/*` listener rule to the Express target group, or through the Nginx proxy when the ALB does not have that rule.

For Nginx proxying, use `frontend/nginx.conf` and replace `BACKEND_PRIVATE_IP` with the backend EC2 private IP or its private DNS name before testing/reloading Nginx. Allow inbound TCP 3000 on the backend security group from the frontend EC2 security group, and ensure the backend EC2 can reach MySQL on TCP 3306. Express listens on `0.0.0.0:3000`.

### Backend tier
Install Node.js 20 on private EC2 instances, copy backend directory, run `npm install`, configure `.env` using secure secret injection, and run with systemd or PM2. Listen on port 3000.

### Database tier
Create RDS MySQL in the private DB subnet group, enable Multi-AZ, create database `terranest`, and run the seed script from a controlled host with database access.

### Security groups
- ALB SG: inbound 80/443 from internet
- Frontend SG: inbound 80 from ALB SG
- Backend SG: inbound 3000 from ALB SG when using ALB path routing, or from Frontend SG when using the Nginx proxy
- RDS SG: inbound 3306 from backend SG only

Do not expose EC2 or RDS directly to the internet. Never put database credentials in React or source control.


## Production improvements to discuss
Authentication/authorization, real payment provider integration, inventory reservation with transactional locking, rate limiting, request logging, CloudWatch alarms, backups, WAF, CI/CD, and secrets management.
