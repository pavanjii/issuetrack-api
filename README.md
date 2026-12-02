Set-Location "C:\Users\npava\Downloads\issuetrack-api\issuetrack-api"
$readme = @'
# IssueTrack API

A lightweight REST API for creating, tracking, and triaging software issues. Built with Node.js and Express, IssueTrack supports CRUD operations, issue filtering, JWT authentication, automated tests, and a live deployment on Render.

## Live Demo

- API landing route: https://issuetrack-api-v95s.onrender.com/
- Health check: https://issuetrack-api-v95s.onrender.com/health
- Issues endpoint: https://issuetrack-api-v95s.onrender.com/issues (requires authentication; returns `401` without a token)

The deployed service uses a private service account, so credentials are not published. To try the authenticated endpoints, run the API locally with your own credentials (see [Run Locally](#run-locally)).

**Hosting note:** The service is deployed on Render's free tier. It may take a while to respond after a period of inactivity because the service can enter a cold-start state. The API currently uses JSON-file persistence, so it should be treated as a demonstration project rather than a production database-backed service.

## Features

- RESTful endpoints for issue management
- Create, retrieve, update, and delete issues
- Filter issues by status, priority, and service
- Optional `limit`/`offset` pagination on `GET /issues`
- Input validation for required fields
- JWT authentication for all `/issues` routes, with bcrypt password hashing
- Security headers (Helmet) and rate limiting
- JSON-file persistence
- Automated API tests and coverage reporting
- Deployment on Render

## Tech Stack

- Runtime: Node.js (>= 18)
- Web framework: Express
- Authentication: JSON Web Tokens (`jsonwebtoken`, HS256) and `bcryptjs`
- Security middleware: Helmet, `express-rate-limit`
- Data persistence: JSON file (`src/data/store.js`)
- Testing: Node.js built-in test runner with Supertest
- Hosting: Render

## API Endpoints

Base URL: `https://issuetrack-api-v95s.onrender.com`

For local development, use: `http://localhost:3000`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | Public | API name, status, and endpoint paths |
| GET | `/health` | Public | Check whether the API is running |
| POST | `/auth/token` | Public | Exchange the service-account username and password for a JWT |
| GET | `/issues` | Bearer token | List issues; supports filtering |
| GET | `/issues/:id` | Bearer token | Retrieve one issue by ID |
| POST | `/issues` | Bearer token | Create an issue |
| PATCH | `/issues/:id` | Bearer token | Update fields on an existing issue |
| DELETE | `/issues/:id` | Bearer token | Delete an issue |

## Authentication

The API uses a single service account instead of user registration.

1. Send the username and password to `POST /auth/token`.
2. The server checks the password against a bcrypt hash and returns a signed JWT (HS256, default lifetime 1 hour).
3. Send the token on every `/issues` request as `Authorization: Bearer <token>`.

A request with a missing, malformed, invalid, or expired token receives `401`. Failed logins are rate limited (see [Security](#security)).

## Issue fields

An issue can contain the following fields:

| Field | Purpose |
|---|---|
| `title` | Issue title; required when creating an issue |
| `description` | Additional details about the issue |
| `status` | Current workflow status; defaults to `open` |
| `priority` | Issue priority; defaults to `medium` |
| `service` | Service or component associated with the issue; free-text field |
| `id` | Identifier assigned to the issue by the API |

The API may also return metadata maintained by the application (for example, timestamps). Use the actual response from the running API as the source of truth for fields not listed above.

## Example Requests

Examples use bash-style `curl`. Replace the base URL with `http://localhost:3000` when testing locally, and replace `YOUR_USERNAME` and `YOUR_PASSWORD` with your own service-account credentials.

### 1. Health check (public)

```bash
curl https://issuetrack-api-v95s.onrender.com/health
```

### 2. Get a token

```bash
TOKEN=$(curl -s -X POST "https://issuetrack-api-v95s.onrender.com/auth/token" \
  -H "Content-Type: application/json" \
  -d '{"username": "YOUR_USERNAME", "password": "YOUR_PASSWORD"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).token")
```

The response also includes `tokenType` and `expiresIn`. All following examples use `$TOKEN`.

### 3. List issues

```bash
curl -H "Authorization: Bearer $TOKEN" https://issuetrack-api-v95s.onrender.com/issues
```

### 4. Filter issues

Filter by status, priority, or service using query parameters:

```bash
curl -H "Authorization: Bearer $TOKEN" "https://issuetrack-api-v95s.onrender.com/issues?status=open"
curl -H "Authorization: Bearer $TOKEN" "https://issuetrack-api-v95s.onrender.com/issues?priority=high"
curl -H "Authorization: Bearer $TOKEN" "https://issuetrack-api-v95s.onrender.com/issues?service=payments"
```

Use values that exist in your data and are supported by the current application.

Pagination is optional. Add `limit` (an integer from 1 to 100) and/or `offset` (an integer of 0 or more):

```bash
curl -H "Authorization: Bearer $TOKEN" "https://issuetrack-api-v95s.onrender.com/issues?limit=10&offset=20"
```

When `limit` or `offset` is present, the response also includes `total` (matching issues before paging), `limit` (or `null` if only `offset` was given), and `offset`; `count` is the number of issues in the returned page. Invalid values return `400` with an `errors` array. Without either parameter the response is unchanged.

### 5. Retrieve an issue by ID

```bash
curl -H "Authorization: Bearer $TOKEN" "https://issuetrack-api-v95s.onrender.com/issues/REPLACE_WITH_ISSUE_ID"
```

Replace `REPLACE_WITH_ISSUE_ID` with an ID returned by `GET /issues`.

### 6. Create an issue

```bash
curl -X POST "https://issuetrack-api-v95s.onrender.com/issues" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Checkout request returns an error",
    "description": "A checkout request fails for the test scenario.",
    "priority": "high",
    "service": "checkout"
  }'
```

The title is required. If status and priority are omitted, the documented defaults are `open` and `medium`, respectively.

### 7. Update an issue

```bash
curl -X PATCH "https://issuetrack-api-v95s.onrender.com/issues/REPLACE_WITH_ISSUE_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "in_progress",
    "priority": "high"
  }'
```

PATCH is intended for partial updates. Use a real issue ID and values accepted by the running application.

### 8. Delete an issue

```bash
curl -X DELETE -H "Authorization: Bearer $TOKEN" "https://issuetrack-api-v95s.onrender.com/issues/REPLACE_WITH_ISSUE_ID"
```

Use a test issue when experimenting with deletion.

## Run Locally

### Prerequisites

- Node.js (18 or later) and npm installed
- Git installed if cloning the repository

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd <YOUR_REPOSITORY_DIRECTORY>
```

Replace the placeholders with the repository URL and directory name.

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and fill in the values:

| Variable | Purpose |
|---|---|
| `PORT` | Port the server listens on (default 3000 locally; the host sets it on Render) |
| `AUTH_USERNAME` | Service-account username |
| `AUTH_PASSWORD_HASH` | bcrypt hash of the service-account password (never the plain password) |
| `JWT_SECRET` | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime, for example `1h` |
| `TRUST_PROXY_HOPS` | Number of reverse proxies in front of the app (`0` locally; see [Deployment](#deployment)) |
| `RATE_LIMIT_AUTH_MAX` | Optional. Failed logins allowed per 15 minutes per IP (default `10`). Intended for load testing; leave unset in production |
| `RATE_LIMIT_GENERAL_MAX` | Optional. Requests allowed per 15 minutes per IP on other routes (default `100`). Intended for load testing; leave unset in production |

Generate a bcrypt hash of your chosen password with:

```bash
node -e "console.log(require('bcryptjs').hashSync(process.argv[1], 12))" 'your-password'
```

Passwords with special characters need quoting that suits your shell, so a password of letters and digits is the safest choice. Generate a signing secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Never commit `.env`. It is excluded by `.gitignore`. If any of the three auth variables is missing, the server returns `500` for authentication instead of allowing access.

### 4. Start the application

```bash
npm start
```

For development, if the project defines a development script:

```bash
npm run dev
```

The local API is expected to be available at `http://localhost:3000` when configured to use port 3000. If the application uses a configurable port, follow the value set in its configuration.

## Run Tests

Execute the automated test suite:

```bash
npm test
```

The project's test suite has been run successfully with the following results:

- Tests passed: 66
- Statements coverage: 100%
- Lines coverage: 100%
- Functions coverage: 100%
- Branches coverage: 98.33%

These figures reflect the latest reported local test run; rerun `npm test` and `npm run coverage` against the current checkout to reproduce them. The tests use their own temporary database file and test-only credentials, so they do not need your `.env` values.

## Security

Security controls currently in place:

- **Authentication:** all `/issues` routes require a valid JWT. Tokens are signed and verified with the algorithm pinned to HS256, and tests cover missing, malformed, invalid, wrong-secret, expired, unsigned, and wrong-algorithm tokens.
- **Password handling:** the password is stored only as a bcrypt hash in an environment variable.
- **Security headers:** Helmet is applied to every response, and `X-Powered-By` is removed.
- **Rate limiting:** failed logins are limited to 10 per 15 minutes per IP, and other routes to 100 requests per 15 minutes per IP (`/health` is excluded).
- **Secrets:** configuration comes from environment variables, `.env` is git-ignored, and the server fails closed if authentication is not configured.

Known limitations (for example, in-memory rate-limit counters, a single shared account with no token revocation, and no audit logging) are documented in [SECURITY.md](SECURITY.md), along with a STRIDE threat model and the verification that was performed.

## Deployment

The API is deployed on Render.

Typical Render settings for this project:

- Build command: `npm install`
- Start command: `npm start`
- Environment variables: set `AUTH_USERNAME`, `AUTH_PASSWORD_HASH`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `TRUST_PROXY_HOPS` in the Render dashboard. Use credentials and a signing secret that are different from your local ones.

`TRUST_PROXY_HOPS` tells Express how many proxies sit in front of the app so that rate limiting sees each client's real IP. It is set to `2` on Render, which sits behind Cloudflare plus Render's own proxy. A value that is too low lumps all clients together, and one that is too high lets clients spoof their IP, so re-check it if the hosting setup changes.

After deployment, verify the service using `/health`, confirm that `/issues` returns `401` without a token, then log in and test the collection endpoint.

### Deployment and performance observations

A benchmark of the deployed `/health` endpoint, taken before the security middleware was added, recorded:

| Metric | Result |
|---|---|
| Successful requests | 30/30 |
| Median response time | 263.32 ms |
| P95 response time | 1,172.17 ms |
| First request / cold-start observation | Approximately 22.14 seconds |

These are observations from one benchmark run, not a service-level guarantee. Render free-tier cold starts can substantially affect the first request.

## Data Persistence

Issue data is stored through `src/data/store.js` using a JSON file rather than a managed database.

This keeps the project simple to run and demonstrate, but it has important limitations:

- JSON-file storage is not a substitute for a production database.
- Persistence on hosted platforms may be affected by restarts, redeployments, or ephemeral filesystems.
- Concurrent writes and multi-instance scaling need a more robust storage strategy.
- Reads are served from an in-memory copy that is reloaded when the file's modification time or size changes. This assumes a single server process writes the file; a change made by another process within the same timestamp and with the same file size could be missed.
- Reads are served from an in-memory copy that is reloaded when the file's modification time or size changes. This assumes a single server process writes the file; a change made by another process within the same timestamp and with the same file size could be missed.

For production use, replace the JSON store with a database such as PostgreSQL or MySQL and add appropriate backup, migration, and operational practices.

## Project Structure

src/
├── app.js Express app: middleware and routes
├── server.js Server entry point
├── validation.js Input validation
├── controllers/
│ ├── issuesController.js
│ └── authController.js
├── middleware/
│ ├── authMiddleware.js JWT verification for /issues
│ └── errorHandler.js
├── routes/
│ ├── issues.js
│ └── auth.js
└── data/
└── store.js JSON-file persistence
tests/
└── issues.test.js
SECURITY.md Security posture and threat model


## Example Workflow

1. Check API availability with `GET /health`.
2. Get a token with `POST /auth/token`.
3. List existing issues with `GET /issues`.
4. Filter issues by status, priority, or service.
5. Create a new issue with `POST /issues`.
6. Retrieve or update it using its ID.
7. Delete a test issue when it is no longer needed.

## Possible Improvements

- Replace JSON-file persistence with PostgreSQL or MySQL.
- Add pagination and sorting for larger issue collections.
- Add per-user accounts, roles, and token revocation or refresh tokens.
- Use a shared store (such as Redis) for rate-limit counters.
- Add structured logging, request tracing, and audit logging.
- Add schema validation and a consistent error-response format.
- Add CI checks for tests and coverage.
- Add API documentation using OpenAPI/Swagger.
- Add integration tests against a dedicated test database.

## Limitations

- The application is intended as a portfolio/demo project.
- The current persistence layer is JSON-file based.
- Authentication uses one shared service account.
- Hosted response times can vary, especially after inactivity.
- The benchmark numbers are specific to the test run and environment.

## License

This project is licensed under the [MIT License](LICENSE).
'@
[System.IO.File]::WriteAllText("$PWD\README.md", $readme, (New-Object System.Text.UTF8Encoding $false))
git diff --stat
Get-Content README.md -TotalCount 3
Select-String -Path README.md -Pattern "Tests passed"