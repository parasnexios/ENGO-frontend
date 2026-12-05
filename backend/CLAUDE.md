# Nivaran — Backend Build Brief

Feed this file to your AI coding agent (Claude Code, Cursor, etc.) as the project brief in a fresh backend repo. It covers **Option A scope only** (core system). WhatsApp Bot + Admin Flow Builder is a separate Phase 2 — do not build endpoints for it yet, but read the "Future Phase" note at the bottom so you don't paint yourself into a corner.

## 1. Goal

REST API + database for a service-ticket management system: customer calls in → ticket created → engineer assigned → spare parts requisitioned (with Razorpay payment) → service completed → feedback collected → ticket closed. Plus reports, a KPI dashboard, and role-based access.

## 2. Stack

- **Runtime:** Node.js 20+, TypeScript
- **Framework:** Express
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Auth:** JWT (access token, httpOnly cookie), bcrypt for password hashing
- **Validation:** Zod
- **Notifications:** MSG91 or Gupshup (SMS — Indian gateway, required for DLT/TRAI template registration compliance; Twilio's India SMS routes don't handle DLT well) + Nodemailer/SES (Email) — provider-agnostic via env vars, no queue infra needed at this scale (<50 tickets/day). Fire-and-forget async call inside the request handler, wrapped in try/catch, logged to a `notifications` table either way. **Before building this**: register DLT templates (sender ID + message templates) with the chosen gateway — this can take a few days, start it early so it's not a blocker.
- **Payments:** Razorpay Node SDK
- **Scheduled jobs:** `node-cron` (single process is fine at this scale — no separate worker needed)
- **Hosting:** DigitalOcean (Droplet or App Platform), Staging + Production environments

## 3. Repo Setup

```bash
mkdir nivaran-backend && cd nivaran-backend
npm init -y
npm i express prisma @prisma/client zod bcrypt jsonwebtoken cookie-parser cors dotenv node-cron razorpay axios nodemailer
npm i -D typescript ts-node-dev @types/express @types/node @types/bcrypt @types/jsonwebtoken @types/cookie-parser @types/cors
npx tsc --init
npx prisma init
```

Suggested structure:
```
src/
  routes/        # one file per module (customers.ts, tickets.ts, ...)
  controllers/
  middleware/     # auth.ts, rbac.ts, errorHandler.ts
  services/       # notifications.ts, razorpay.ts, idGenerator.ts
  jobs/           # feedbackAutoClose.ts (node-cron)
  lib/            # prisma client singleton
  index.ts
prisma/
  schema.prisma
```

## 4. Environment Variables

```
DATABASE_URL=postgresql://...
JWT_SECRET=
JWT_EXPIRES_IN=7d
SMS_GATEWAY_API_KEY=       # MSG91 or Gupshup
SMS_SENDER_ID=             # DLT-registered sender ID
SMS_DLT_TEMPLATE_ID=       # per message type, DLT-registered
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
FRONTEND_URL=          # for CORS + feedback link generation
FEEDBACK_TIMEOUT_HOURS=72
NODE_ENV=
PORT=4000
```

## 5. Database Schema (Prisma)

```prisma
enum Role {
  ADMIN
  CUSTOMER_CARE
  SERVICE_ENGINEER
  SPARE_PARTS
}

enum TicketStatus {
  NEW
  ASSIGNED
  IN_PROGRESS
  WAITING_FOR_SPARE
  SPARE_SENT
  SERVICE_COMPLETED
  CLOSED
}

enum SpareRequestStatus {
  RECEIVED
  STOCK_VERIFIED
  QUOTATION_SENT
  APPROVED
  PAID
  DISPATCHED
}

model User {
  id           String   @id @default(uuid())
  name         String
  email        String   @unique
  passwordHash String
  role         Role
  createdAt    DateTime @default(now())
  assignedTickets Ticket[] @relation("EngineerTickets")
}

model Customer {
  id         String   @id @default(uuid())
  customerId String   @unique   // CUS-2026-000125
  name       String
  phone      String   @unique
  preferredLanguage String @default("en")
  createdAt  DateTime @default(now())
  machines   Machine[]
  calls      Call[]
  tickets    Ticket[]
  feedback   Feedback[]
}

model Machine {
  id            String   @id @default(uuid())
  serialNo      String   @unique
  model         String
  purchaseDate  DateTime
  warrantyMonths Int     @default(12)
  customerId    String
  customer      Customer @relation(fields: [customerId], references: [id])
  calls         Call[]
  tickets       Ticket[]
}

model Call {
  id             String   @id @default(uuid())
  customerId     String
  customer       Customer @relation(fields: [customerId], references: [id])
  machineId      String
  machine        Machine  @relation(fields: [machineId], references: [id])
  complaintText  String
  problemCategory String?  // for Machine Problem Report
  callDatetime   DateTime @default(now())
  ticketId       String?  @unique
  ticket         Ticket?  @relation(fields: [ticketId], references: [id])
  createdBy      String   // User.id of Customer Care agent
}

model Ticket {
  id           String       @id @default(uuid())
  ticketNo     String       @unique   // TKT-2026-001258
  customerId   String
  customer     Customer     @relation(fields: [customerId], references: [id])
  machineId    String
  machine      Machine      @relation(fields: [machineId], references: [id])
  issueDesc    String
  status       TicketStatus @default(NEW)
  engineerId   String?
  engineer     User?        @relation("EngineerTickets", fields: [engineerId], references: [id])
  nextAction   String?
  nextActionDue DateTime?
  createdAt    DateTime     @default(now())
  closedAt     DateTime?
  call         Call?
  statusHistory TicketStatusHistory[]
  spareRequests SpareRequest[]
  serviceReport ServiceReport?
  feedback      Feedback?
}

model TicketStatusHistory {
  id        String   @id @default(uuid())
  ticketId  String
  ticket    Ticket   @relation(fields: [ticketId], references: [id])
  status    TicketStatus
  changedBy String
  changedAt DateTime @default(now())
}

model SpareRequest {
  id          String   @id @default(uuid())
  ticketId    String
  ticket      Ticket   @relation(fields: [ticketId], references: [id])
  partName    String
  partNo      String?
  qty         Int
  reason      String
  status      SpareRequestStatus @default(RECEIVED)
  requestedBy String
  createdAt   DateTime @default(now())
  quotation   Quotation?
}

model InventoryItem {
  partNo       String @id
  partName     String
  qtyAvailable Int    @default(0)
}

model Quotation {
  id             String   @id @default(uuid())
  spareRequestId String   @unique
  spareRequest   SpareRequest @relation(fields: [spareRequestId], references: [id])
  amount         Int      // paise
  lineItems      Json
  razorpayOrderId String?
  razorpayPaymentId String?
  paidAt         DateTime?
  trackingNo     String?
  courierName    String?
  dispatchedAt   DateTime?
  sentAt         DateTime @default(now())
}

model ServiceReport {
  id             String   @id @default(uuid())
  ticketId       String   @unique
  ticket         Ticket   @relation(fields: [ticketId], references: [id])
  serviceDatetime DateTime
  workSummary    String
  sparesUsed     String?
  engineerSignature String  // base64 or file URL
  remarks        String?
  engineerName   String
}

model Feedback {
  id          String   @id @default(uuid())
  ticketId    String   @unique
  ticket      Ticket   @relation(fields: [ticketId], references: [id])
  customerId  String
  customer    Customer @relation(fields: [customerId], references: [id])
  token       String   @unique  // single-use feedback link token
  rating      Int?
  comment     String?
  submittedAt DateTime?
  createdAt   DateTime @default(now())
}

model Notification {
  id        String   @id @default(uuid())
  channel   String   // sms | email
  toAddress String
  templateName String
  status    String   // sent | failed
  payload   Json
  createdAt DateTime @default(now())
}

model Counter {
  key   String @id  // "customer-2026", "ticket-2026"
  value Int    @default(0)
}
```

## 6. Auto-ID Generation

`Customer.customerId` = `CUS-{year}-{seq}`, `Ticket.ticketNo` = `TKT-{year}-{seq}`. Use the `Counter` table with a Prisma transaction (`$transaction`) doing an atomic `upsert` + `increment` to avoid race conditions on concurrent requests. Pad sequence to 6 digits.

Customer ID is generated once per unique phone number (check `Customer.phone` before creating). Ticket number is generated once per complaint at call registration — never regenerated for spare requests, follow-ups, or reassignment (`SpareRequest`, `ServiceReport`, `Feedback` all FK to the same `Ticket.id`).

## 7. Auth & RBAC

- `POST /auth/login` → email + password → JWT in httpOnly cookie
- `POST /auth/logout`
- Middleware `requireAuth` (verifies JWT), `requireRole(...roles)` (checks `User.role`)
- Roles and their access:
  - **ADMIN** — full CRUD everywhere + user management + master data (machine models, spare catalog)
  - **CUSTOMER_CARE** — calls, customers, tickets (create/view/reassign), no spare/RBAC/reports admin
  - **SERVICE_ENGINEER** — only their assigned tickets, status updates, service completion
  - **SPARE_PARTS** — spare request queue, inventory, quotations, dispatch

## 8. API Endpoints

| Module | Endpoints |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Customers | `GET /customers?phone=`, `GET /customers/:id`, `POST /customers` (usually auto via call creation) |
| Machines | `GET /machines/:serialNo` (warranty check), `POST /machines` |
| Calls | `POST /calls` (creates Customer if new + Ticket + triggers notification), `GET /calls` |
| Tickets | `GET /tickets?status=&assignedEngineer=&ticketNo=`, `GET /tickets/:id`, `PATCH /tickets/:id/status`, `PATCH /tickets/:id/reassign` |
| Spare Requests | `POST /spare-requests`, `GET /spare-requests?status=`, `PATCH /spare-requests/:id/status`, `PATCH /spare-requests/:id/stock-check` |
| Quotations | `POST /spare-requests/:id/quotation` (creates Razorpay payment link), `POST /webhooks/razorpay` (payment confirmation), `PATCH /quotations/:id/dispatch` |
| Service Reports | `POST /tickets/:id/service-report` (marks ticket Service Completed, triggers feedback link) |
| Feedback | `GET /feedback/:token` (public, no auth), `POST /feedback/:token` (public submit, closes ticket) |
| Reports | `GET /reports/calls`, `GET /reports/machine-problems`, `GET /reports/spare-sales`, `GET /reports/feedback`, `GET /reports/pending-actions` (all filterable by date range) |
| KPI | `GET /kpi/summary` (counts by ticket status) |
| Users/RBAC | `GET /users`, `POST /users`, `PATCH /users/:id` (Admin only) |

## 9. Razorpay Flow

1. Spare Parts Dept sets quotation amount → `POST /spare-requests/:id/quotation` creates a Razorpay Payment Link (`razorpay.paymentLink.create`), stores `razorpayOrderId`, sends link to customer via notification (SMS/Email).
2. Razorpay calls `POST /webhooks/razorpay` on payment success → verify signature (`razorpay.validateWebhookSignature`) → update `Quotation.paidAt`, `razorpayPaymentId`, and `SpareRequest.status = APPROVED`.
3. No card/UPI details ever touch your backend — Razorpay hosts the payment page.

## 10. Scheduled Job

`node-cron` job every hour: find `Ticket.status = SERVICE_COMPLETED` with `Feedback.submittedAt = null` and `createdAt` older than `FEEDBACK_TIMEOUT_HOURS` → set `Ticket.status = CLOSED`.

## 11. Deployment

- DigitalOcean Droplet or App Platform, two environments: Staging + Production
- Soham already owns a domain — point a subdomain (e.g. `api.soham...`) at this backend; no new domain purchase needed
- Managed PostgreSQL (DigitalOcean Managed Databases) or self-hosted on the droplet
- `npx prisma migrate deploy` on each deploy
- Daily automated DB backups (DigitalOcean's built-in snapshot feature is enough at this scale)
- CORS locked to `FRONTEND_URL`

## 12. Out of Scope (This Build)

No payment amount auto-lookup (manual entry by Spare Parts Dept before Razorpay link generation). No multi-region DR. No WhatsApp anything — see Future Phase below.

## Future Phase — WhatsApp Bot (build later, don't build now)

When this phase starts, it will need: a `flow_definitions`/`flow_nodes` table for the admin-configurable conversation tree, a `whatsapp_sessions` table for in-progress conversation state, and a webhook endpoint that ultimately calls the *same* `POST /calls` or ticket-creation logic you're building now — so keep ticket/call creation as a clean, callable service function (not logic embedded only in the route handler), since the bot will call it directly later.
