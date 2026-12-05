# Task Manager (Angular + Spring Boot + PostgreSQL)

A small full-stack CRUD app: an Angular UI talks to a Spring Boot REST API, which stores data in PostgreSQL. All three run as Docker containers.

## Architecture

```
Browser ──► Nginx (serves Angular build, proxies /api) ──► Spring Boot REST API ──► PostgreSQL
              container: frontend                            container: backend       container: db (volume)
```

- **Frontend:** Angular (standalone components, HttpClient), built into static files and served by Nginx.
- **Backend:** Spring Boot 3 (Web, Data JPA, Validation, Actuator), Java 21.
- **Database:** PostgreSQL 16 with a named Docker volume so data survives restarts.
- Only the frontend container is exposed publicly. Nginx forwards `/api/*` to the backend over the internal Docker network, so there are no CORS issues and the backend and DB are not reachable from outside.

## REST API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/tasks` | List all tasks |
| GET | `/api/tasks/{id}` | Get one task |
| POST | `/api/tasks` | Create a task (201) |
| PUT | `/api/tasks/{id}` | Update a task |
| DELETE | `/api/tasks/{id}` | Delete a task (204) |
| GET | `/actuator/health` | Health check |

Validation errors return 400 (blank title, too-long fields), missing ids return 404.

## Run with Docker (recommended)

```bash
cp .env.example .env      # edit DB_PASSWORD
docker compose up --build
```

Open http://localhost. Stop with `docker compose down` (add `-v` to also delete the database volume).

## Run outside Docker using the same database

Both modes can share one PostgreSQL (the one in Docker), so data added in either appears in both.

```powershell
docker compose up -d --build      # full Docker stack: http://localhost
.\run-local-backend.ps1           # backend outside Docker on :8080, connected to the Docker DB (localhost:5433)
cd frontend; npm install; npm start   # dev UI on http://localhost:4200
```

`docker-compose.override.yml` publishes the DB on `127.0.0.1:5433` only (not reachable from other machines).
If PowerShell blocks the script: `Unblock-File .\run-local-backend.ps1`.

## Run locally without Docker

1. Start PostgreSQL and create the database/user from `.env.example`.
2. Backend: `cd backend && mvn spring-boot:run` (defaults to localhost:5432, override with `DB_URL`, `DB_USER`, `DB_PASSWORD`).
3. Frontend: `cd frontend && npm install && npm start` (dev server on http://localhost:4200, proxies `/api` to port 8080).

## Tests

- Backend: `cd backend && mvn test` (controller tests with MockMvc).
- Frontend: `cd frontend && npm test`.

## Containerization

- `backend/Dockerfile`: multi-stage. Maven builds the jar, then a slim JRE image runs it as a non-root user.
- `frontend/Dockerfile`: multi-stage. Node builds the Angular app, then `nginx:alpine` serves it using `nginx.conf`.
- `docker-compose.yml`: wires `db`, `backend`, `frontend` together. The backend waits for the DB healthcheck (`pg_isready`). Credentials come from `.env`, not from the code.

## Cloud deployment plan

**1. Build and publish images.** CI (`.github/workflows/ci.yml`) runs the tests, builds both images and pushes them to a registry (Docker Hub or AWS ECR), tagged with the git commit SHA.

**2. Option A, simple: single VM.** Launch an EC2 instance (or any VPS), install Docker, copy `docker-compose.yml` and `.env`, run `docker compose up -d`. Point a domain at the VM and add HTTPS with Caddy or Nginx + Let's Encrypt. Open only ports 80/443 in the security group.

**3. Option B, production-style: managed services.**
- Run the frontend and backend images on **AWS ECS Fargate** (or Kubernetes/EKS), behind an **Application Load Balancer** with an HTTPS certificate from ACM. Route `/api/*` to the backend service and everything else to the frontend service.
- Use **Amazon RDS for PostgreSQL** in a private subnet instead of a container, for automated backups, patching and failover.
- Put secrets (DB password) in **AWS Secrets Manager / SSM Parameter Store** and inject them as environment variables into the task definition.
- Send container logs to CloudWatch; use `/actuator/health` for load balancer health checks.

**4. CI/CD.** On merge to `main`: test, build images, push, then update the ECS service (or SSH and `docker compose pull && docker compose up -d` for Option A) for a rolling deploy.

**5. Scaling and reliability.** The backend is stateless, so run multiple replicas behind the load balancer and autoscale on CPU. The database is the single stateful piece: use RDS Multi-AZ and automated backups.

**6. Security notes.** Non-root containers, no secrets in the repo (`.env` is git-ignored), DB not publicly reachable, HTTPS at the edge, input validation on the API. For production, replace `ddl-auto=update` with Flyway migrations.

## Possible improvements

Authentication (Spring Security + JWT), pagination, Flyway migrations, OpenAPI/Swagger docs, integration tests with Testcontainers.
