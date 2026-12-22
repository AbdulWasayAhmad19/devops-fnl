# Student Registration Form: 3-Tier DevOps Project (CSC418)

| Tier | Technology | Folder | Port |
|---|---|---|---|
| Frontend | HTML/CSS/JS served by nginx (proxies `/api` to the backend) | `frontend/` | 3000 (Compose), 80 (Kubernetes) |
| Backend/API | Node.js + Express REST API | `backend/` | 5000 |
| Database | PostgreSQL 16 | `database/` | 5432 (internal only) |

API: `GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/students?search=`, `GET/PUT/DELETE /api/students/:id`, `POST /api/students`.

**Login:** open the app, click **Create account**, and sign up with any email and a password of at least 6 characters. Accounts are stored in the `users` table with hashed passwords. The student routes need a logged-in user.

```
backend/            Express API, Dockerfile, Jest tests
frontend/           Static UI, nginx.conf, Dockerfile
database/           init.sql (schema + sample rows), Dockerfile
docker-compose.yml  Section A
.github/workflows/  ci-cd.yml (Section B)
k8s/                Kubernetes manifests (Section C)
selenium-tests/     Selenium + pytest (Section D)
```

All commands below are for PowerShell, run from the project folder.

## Section A: Docker Compose

```powershell
docker compose up -d --build      # build the 3 images and start the 3 containers
docker compose ps                 # screenshot: all containers running
```

Open http://localhost:3000. Stop with `docker compose down`. Data stays in the `db_data` volume; `docker compose down -v` deletes it.

## Section B: CI/CD (GitHub Actions)

1. Create a GitHub repo and push this folder to the `main` branch.
2. On GitHub, open **Settings > Secrets and variables > Actions** and add:
   - `DOCKERHUB_USERNAME`: your Docker Hub username
   - `DOCKERHUB_TOKEN`: a Docker Hub access token (Docker Hub > Account settings > Personal access tokens)
3. Every push or pull request to `main` runs the pipeline. A push runs all four stages: **Build > Automated tests > Docker build & push > Deploy to Kubernetes** (a kind cluster with a smoke test). A pull request runs only build and test.

```powershell
git init; git add .; git commit -m "Student registration 3-tier app"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

Screenshot: the **Actions** tab, showing the run with all stages green.

## Section C: Kubernetes on Docker Desktop

1. In Docker Desktop, open **Settings > Kubernetes**, tick **Enable Kubernetes**, then click **Apply & restart**.
2. Push the images to Docker Hub. The pipeline does this for you; to do it by hand:

```powershell
$env:DOCKERHUB_USERNAME = "wasay12005"
docker login
docker compose build
docker compose push
```

3. Deploy:

```powershell
kubectl config use-context docker-desktop
kubectl apply -f k8s/
kubectl -n student-app rollout status deployment/backend
kubectl -n student-app get pods      # screenshot
kubectl -n student-app get svc       # screenshot
```

Open http://localhost (or `http://<your-local-IP>`; find your IP with `ipconfig`).

The header badge "API online · DB connected" shows that the frontend reaches the backend and the backend reaches the database. You can also check it with:

```powershell
curl.exe http://localhost/api/health
kubectl -n student-app logs deploy/backend     # "Database connected and schema ready."
```

Remove everything with `kubectl delete namespace student-app`.

## Section D: Selenium tests

Requires Google Chrome. Selenium downloads the driver itself.

```powershell
cd selenium-tests
pip install -r requirements.txt
pytest -v --html=report.html --self-contained-html               # against Docker Compose (localhost:3000)
$env:BASE_URL = "http://localhost"; pytest -v               # against Kubernetes
$env:HEADLESS = "0"; pytest -v                                    # watch the browser
```

There are 10 test cases: homepage loads and requires login, wrong password, login and logout, create account, frontend→backend→DB API response, empty-form validation, invalid email, registering a student so they appear in the list, navigation, and the delete button.

## Backend unit tests (local)

```powershell
cd backend
npm install
npm test
```
