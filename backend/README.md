# ENGO Backend

A robust **Node.js + TypeScript** REST API backend for the **ENGO** platform — managing donors, events, greetings, stickers, and notifications with JWT-based authentication and PostgreSQL via Sequelize ORM.

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js `v20.15.1` |
| Language | TypeScript `^5.4.5` |
| Framework | Express.js `^4.18.1` |
| Database | PostgreSQL (via `pg`) |
| ORM | Sequelize + sequelize-typescript |
| Auth | JWT (`jsonwebtoken`) |
| Payments | Razorpay |
| Email | Nodemailer + Mailgun SMTP |
| File Upload | express-fileupload |
| Storage | AWS SDK (S3) |
| Scheduler | node-cron |
| API Docs | Swagger UI (`swagger-ui-express`) |
| Logging | Winston |
| Linting | ESLint + Prettier |
| Git Hooks | Husky + lint-staged + commitlint |
| Containerization | Docker |

---

## 📁 Project Structure

```
backend/
├── src/
│   ├── app.ts                  # Express app setup
│   ├── server.ts               # Server entry point
│   ├── routes/
│   │   └── index.ts            # All API route registrations
│   ├── components/             # Feature modules
│   │   ├── Auth/
│   │   ├── User/
│   │   ├── Donor/
│   │   ├── DonorCategory/
│   │   ├── Event/
│   │   ├── Greeting/
│   │   ├── Sticker/
│   │   ├── Dashboard/
│   │   └── Notification/
│   ├── db/                     # Sequelize migrations & models
│   ├── middlewares/            # Express middlewares
│   ├── services/               # Business logic services
│   ├── jobs/                   # Cron jobs
│   ├── swagger/                # Swagger API docs config
│   └── utils/                  # Helpers & constants
├── locales/                    # i18n translation files
├── build/                      # Compiled JS output
├── Dockerfile
├── .env                        # Environment variables (not committed)
├── .eslintrc.json
├── .prettierrc
├── .sequelizerc
├── tsconfig.json
└── package.json
```

---

## ⚙️ Prerequisites

- **Node.js** `v20.15.1`
- **npm** `10.7.0`
- **PostgreSQL** database

---

## 🛠️ Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/parasnexios/ENGO-backend.git
cd ENGO-backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: `4008`) |
| `API_BASE_URL` | Base URL of the API |
| `ENV` | Environment: `localhost` \| `dev` \| `prod` |
| `DB_NAME` | PostgreSQL database name |
| `DB_HOST` | Database host |
| `DB_PORT` | Database port |
| `DB_USER` | Database username |
| `DB_PASSWORD` | Database password |
| `DB_LOGGING` | Enable DB query logging (`1`/`0`) |
| `SMTP_HOST` | SMTP host for email |
| `SMTP_PASSWORD` | SMTP password |
| `JWT_SECRET` | Secret key for JWT signing |
| `JWT_EXPIRES_IN` | JWT expiry duration (e.g., `7d`) |
| `RAZORPAY_KEY_ID` | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook secret |
| `FEEDBACK_TIMEOUT_HOURS` | Hours before auto-closing completed tickets |

### 4. Run database migrations

```bash
npm run db:migration
```

### 5. Start development server

```bash
npm run dev
```

> This runs format check, lint check, TypeScript compiler watch, and nodemon concurrently.

---

## 📜 Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server (lint + tsc watch + nodemon) |
| `npm start` | Run DB migrations then start production server |
| `npm run build` | Lint check + TypeScript compile |
| `npm run format:check` | Check code formatting with Prettier |
| `npm run format:write` | Auto-fix formatting with Prettier |
| `npm run lint:check` | Run ESLint checks |
| `npm run lint:fix` | Auto-fix ESLint issues |
| `npm run db:create` | Create the database |
| `npm run db:migration` | Run pending migrations |
| `npm run db:migration:undo` | Undo last migration |

---

## 🔗 API Endpoints

Base URL: `http://localhost:3000/api/v1`

| Module | Endpoint Prefix | Description |
|--------|----------------|-------------|
| Auth | `/auth` | Login, register, password management |
| User | `/user` | User profile management |
| Donor Category | `/donor-category` | Manage donor categories |
| Donor | `/donor` | Donor CRUD operations |
| Event | `/event` | Event management |
| Greeting | `/greeting` | Greeting templates |
| Sticker | `/sticker` | Sticker management |
| Dashboard | `/dashboard` | Dashboard analytics |

> 📖 Full API documentation available at `/api-docs` (Swagger UI) when server is running.

---

## 🐳 Docker

Build and run with Docker:

```bash
docker build -t engo-backend .
docker run -p 4008:4008 --env-file .env engo-backend
```

---

## 🔒 Code Quality

This project enforces code quality through:
- **ESLint** — TypeScript linting rules
- **Prettier** — Consistent code formatting
- **Husky** — Pre-commit hooks
- **lint-staged** — Lint only staged files
- **commitlint** — Conventional commit message format

---

## 📄 License

ISC © ENGO