Deployment steps (VPS - Ubuntu 22.04)
1. Install Docker & Docker Compose:
   sudo apt update
   sudo apt install -y docker.io docker-compose

2. Clone repo, then build & start:
   sudo docker compose up -d --build

3. Seed districts (optional) - run the seed script:
   # enter backend container and run the seeder (requires build)
   docker compose run --rm backend node dist/seed_districts.js

4. Trigger ETL once for initial data:
   docker compose run --rm etl

5. Configure Nginx (on host) using deploy/nginx.conf.template:
   sudo cp deploy/nginx.conf.template /etc/nginx/sites-available/mgnrega
   sudo ln -s /etc/nginx/sites-available/mgnrega /etc/nginx/sites-enabled/
   sudo systemctl restart nginx

6. Obtain Let's Encrypt cert (optional) with certbot:
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d yourdomain.example.com

Notes:
- Set RESOURCE_URL env var in docker-compose or environment to the real data resource CSV/JSON URL for ETL to parse.
- The seeder uses Wikipedia; if your environment disallows external HTTP requests, instead populate the districts table using SQL.
