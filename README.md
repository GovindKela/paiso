# Paiso

Money management for all ages. Website first, mobile app later.

| Part      | Stack                                                           |
|-----------|-----------------------------------------------------------------|
| `backend` | Java 25, Spring Boot 4.2, Spring Security, JPA, Flyway, Postgres |
| `frontend`| React 19 (JavaScript), Vite 8, Tailwind CSS 4                   |

## Run locally

Needs: Docker Desktop (running) and Node 22+. JDK 25 only if you run the backend or tests outside Docker.

```bash
# 0. One-time: create .env from the template and fill in the secrets
cp .env.example .env
#    PAISO_DB_PASSWORD -> openssl rand -hex 24
#    PAISO_JWT_SECRET  -> openssl rand -base64 32

# 1. Postgres + backend in Docker (backend on http://localhost:8080)
docker compose up -d --build        # re-run with --build after backend code changes

# 2. Frontend locally (http://localhost:5173) - proxies /api to the backend
cd frontend
npm install
npm run dev
```

Useful: `docker compose logs -f backend`, `docker compose down` (stop; data is kept in the `paiso-pgdata` volume).

**DB in TablePlus:** host `127.0.0.1`, port `5432`, database/user from `.env` (`paiso`), password = `PAISO_DB_PASSWORD` from `.env`.

**Backend outside Docker** (optional, e.g. for debugging in the IDE): stop the backend container (`docker compose stop backend`), then
`cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev`. The `dev` profile reads the same root `.env`.

There is no sign-up page yet. Create a user through the API:

```bash
curl -X POST http://localhost:8080/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Asha Rao","phone":"+919876543210","email":"asha@example.com","password":"Str0ng!Pass"}'
```

## Android app (`mobile/`, React Native 0.88, JavaScript)

Same screens and look as the website (shared palette, light/dark): log in, sign up and the sign-up questions (plus a bank-SMS step), and bottom tabs Home · Activity · (+ add transaction) · Goals · Profile with every website feature (Safe-to-spend meter, fixed expenses, review inbox, date-range charts, goals, profile photo, security, delete account, SMS import settings). Libraries: react-navigation (stack + bottom tabs), react-native-svg (icons, meter, charts), react-native-image-picker, @react-native-community/datetimepicker, react-native-keychain.

```bash
# Emulator (created once: Pixel 7, Android 16 / API 36, 2 GB RAM)
"$ANDROID_HOME/emulator/emulator" -avd Paiso_API_36
# Backend must be running (docker compose up -d). The emulator reaches it at http://10.0.2.2:8080.
cd mobile
npm install
npx react-native start                      # Metro, keep running
JAVA_HOME=<path to JDK 17> npx react-native run-android
npm test                                    # SMS parser tests
```

Simulate a bank SMS on the emulator: `adb emu sms send AX-HDFCBK "Rs.349.50 debited from a/c **4321 to VPA swiggy@icici UPI Ref 123"`.

How SMS import works:
- `android/.../sms/BankSmsFilter.kt` keeps only bank-sender (DLT id like `AX-HDFCBK`), non-OTP messages that mention money; nothing else reaches JavaScript.
- `src/sms/parseBankSms.js` extracts amount, debit/credit, merchant/UPI id, bank, last 4 digits and a confidence flag on the phone. Only these fields are uploaded (`POST /api/v1/imports/sms`); the message text never leaves the device.
- Each message gets a SHA-256 `externalRef` (sender + time + text) on the phone, so re-uploads are ignored by the server.
- Sync runs on app open/resume (from the chosen start date, or 2 days before the last sync) and live while the app is open.
- The app sends `X-Paiso-Client: android`: the refresh token comes back in the response body and is stored in the Android Keystore (`react-native-keychain`), not in a cookie.

> **Before Play Store release:** READ_SMS / RECEIVE_SMS are restricted permissions. Submit Google Play's Permissions Declaration Form (SMS-based money management use case), add a release API URL in `src/config.js`, and update the privacy policy.

## Tests

```bash
cd backend && ./mvnw test     # integration tests start Postgres via Testcontainers (Docker must be running)
cd frontend && npm run lint && npm run build
```

## Auth API (`/api/v1/auth`)

| Method | Path        | Body                                   | Result                                                   |
|--------|-------------|----------------------------------------|----------------------------------------------------------|
| POST   | `/register` | `fullName, phone, email?, password`    | 201 user                                                 |
| POST   | `/login`    | `phone, password`                      | 200 `{accessToken, tokenType, expiresInSeconds, user}` + refresh cookie |
| POST   | `/refresh`  | refresh cookie                         | 200 new access token + rotated refresh cookie            |
| POST   | `/logout`   | refresh cookie                         | 204, cookie cleared, token revoked                       |
| GET    | `/api/v1/home?tz=` | `Authorization: Bearer <token>` | 200 home screen data for today in `tz` (currently dummy). Money values are decimal strings |
| GET    | `/api/v1/activity?from=| GET    | `/api/v1/home` | `Authorization: Bearer <token>`     | 200 home screen data (currently dummy). Money values are decimal strings |to=| GET    | `/api/v1/home` | `Authorization: Bearer <token>`     | 200 home screen data (currently dummy). Money values are decimal strings |tz=| GET    | `/api/v1/home` | `Authorization: Bearer <token>`     | 200 home screen data (currently dummy). Money values are decimal strings |category=| GET    | `/api/v1/home` | `Authorization: Bearer <token>`     | 200 home screen data (currently dummy). Money values are decimal strings |page=| GET    | `/api/v1/home` | `Authorization: Bearer <token>`     | 200 home screen data (currently dummy). Money values are decimal strings |size=` | `Authorization: Bearer <token>` | 200 totals, spending by category, spending over time (day/week/month buckets) and a page of transactions. Defaults: this month, page 0, size 50 (max 100). Range max 1 year, no future dates |

### Goals API (`/api/v1/goals`, all need `Authorization: Bearer <token>`; `tz` = IANA zone, e.g. `Asia/Kolkata`)

| Method | Path | Body | Result |
|--------|------|------|--------|
| GET    | `/api/v1/goals?tz=` | - | 200 monthly plan (income, 3-month average spending, surplus, what goals need, ON_TRACK / AT_RISK) + active/overdue and completed goals with their plan |
| POST   | `/api/v1/goals?tz=` | `name, type, targetAmount, deadline, startingAmount?, note?` | 201 goal |
| PUT    | `/api/v1/goals/{id}?tz=` | `name, type, targetAmount, deadline, note?` | 200 goal |
| DELETE | `/api/v1/goals/{id}` | - | 204 (goal and its history) |
| POST   | `/api/v1/goals/{id}/contributions?tz=` | `type: ADD \| WITHDRAW, amount` | 200 goal |

Rules: up to 20 active goals; target 100 - 1,00,00,000; deadline today - 10 years; can't add more than what's left or withdraw more than what's saved. A goal belonging to another user returns 404.
**Safe to spend** (Home, Monthly by default; Weekly / Daily switch saved per account via `PUT /api/v1/profile/safe-to-spend-period`):
- spendable = income - fixed expenses - this month's goal savings (the meter's full scale)
- left (Monthly) = spendable - everyday spending this month; daily = left / days left (today included); weekly = left x min(7, days left) / days left.
- Fixed expenses count at their planned amount until paid; a linked payment replaces it with the actual amount. Linked payments are not "everyday spending", so nothing is counted twice.

### Sign-up & onboarding

1. `/signup`: name, phone, optional email, password, **required** Terms/Privacy checkbox (`acceptedTerms`, stored as `terms_accepted_at`). Creates the account, then logs in.
2. `/welcome`: one question per screen, each saved immediately with `PUT /api/v1/profile/about` (`ageGroup` required; `purposes`, `incomeSources` optional) and `PUT /api/v1/profile/money`:
   age group (required), what brings you to Paiso (age-based options), income sources (age-based, multi-select; "No income right now" is exclusive and sets income to 0), monthly income. Everything but age can be skipped.
3. Any account without an age group is sent back to `/welcome` after login.

New accounts have **no sample data** (`users.sample_data_enabled = false`); accounts created before sign-up keep it. Home shows a "Get started" checklist (`gettingStarted` in `/api/v1/home`) and an "Add monthly income" prompt while income is unset (`safeToSpend: null`).

> **Before launch:** the Terms and Privacy pages are placeholders, and users under 18 can sign up without parental consent. India's DPDP Act 2023 requires verifiable parental consent for children's data, so get legal review before going live.

### Transactions (manual)

| Method | Path | Body | Result |
|--------|------|------|--------|
| POST   | `/api/v1/transactions` | `title, direction (DEBIT/CREDIT), amount (1 - 1,00,00,000), category, paymentMethod, occurredAt (ISO instant, now or up to 1 year back), note?` | 201 transaction (`source: "MANUAL"`) |
| PUT    | `/api/v1/transactions/{id}` | same | 200 |
| DELETE | `/api/v1/transactions/{id}` | - | 204 |

Income categories (SALARY, POCKET_MONEY, GIFT, REFUND, INCOME) are money in only; spending categories are money out only; TRANSFER and OTHER can be either.
Manual entries are merged with the generated sample data by `TransactionFeed` (one place to remove the samples later), so they count everywhere: Home, Activity charts, Safe to spend and Goals. Only `MANUAL` rows are editable; another user's id returns 404.

### Fixed monthly expenses

| Method | Path | Body | Result |
|--------|------|------|--------|
| GET    | `/api/v1/fixed-expenses?tz=` | - | 200 list with this month's `paidThisMonth`, `paidAmount`, `countedAmount`, `dueDate` |
| POST   | `/api/v1/fixed-expenses?tz=` | `name, category, amount (1 - 1,00,00,000), dueDay? (1-31)` | 201 |
| PUT / DELETE | `/api/v1/fixed-expenses/{id}` | same / - | 200 / 204 (linked payments stay, unlinked) |

Up to 30 per user. Pay one by creating a transaction with `fixedExpenseId` (money out only, own expenses only). Entered during sign-up (skippable step), in Profile, or from the Home card.

### Bank-SMS import (Phase 1: backend + web; the Android app is Phase 2)

The phone parses bank SMS and uploads **only extracted fields**; there is no field for message text, so raw SMS/OTPs never reach the server.

| Method | Path | Body | Result |
|--------|------|------|--------|
| GET / PUT | `/api/v1/imports/sms/settings?tz=` | `enabled, importFrom (<= 1 year back)` | settings + `pendingReview`. Turning on disables sample data |
| POST   | `/api/v1/imports/sms?tz=` | `items[]` (max 200): `externalRef (sha256 hex), occurredAt, direction, amount, merchant, paymentMethod, bank?, accountLast4?, confident` | `{imported, skippedAlreadyImported, skippedOutOfRange, needsReview, possibleDuplicates}` |
| DELETE | `/api/v1/imports/sms/data` | - | `{deleted}`: removes all SMS-imported transactions |
| GET    | `/api/v1/imports/review` | - | items waiting for review (+ the manual entry a duplicate may repeat) |
| POST   | `/api/v1/imports/review/{id}/confirm` or `/merge`; DELETE `/api/v1/imports/review/{id}` | - | 204 |

Rules: rejected (409) unless import is on; idempotent per `externalRef`; items before the start date / older than 1 year / in the future are skipped. `confident: false` -> NEEDS_REVIEW; same amount + direction as a manual entry within 2 hours -> POSSIBLE_DUPLICATE. Only `OK` rows count in lists, totals, charts and Safe to spend. Category: the user's learned rule for that merchant, else a built-in keyword list; re-categorising an imported row teaches the rule.

### Profile & account

| Method | Path | Body | Result |
|--------|------|------|--------|
| GET    | `/api/v1/profile` | - | 200 name, phone, email (+ `emailVerified`), monthly income, currency, `photoVersion` |
| PUT    | `/api/v1/profile` | `fullName, email?` | 200 profile (phone is read-only until OTP exists) |
| PUT    | `/api/v1/profile/money` | `monthlyIncome (0 - 1,00,00,000), currency ("INR")` | 200 profile. Drives Safe to spend and Goals |
| PUT    | `/api/v1/profile/photo` | multipart `photo` (JPG/PNG/WebP, max 2 MB) | 200 profile. Stored as a re-encoded 256x256 centre-cropped JPEG (metadata stripped) |
| GET / DELETE | `/api/v1/profile/photo` | - | the photo (private cache) / 204 |
| POST   | `/api/v1/auth/password` | `currentPassword, newPassword` | 204, other devices signed out, this one kept |
| POST   | `/api/v1/auth/sessions/logout-others` | - | 200 `{revoked}` |
| DELETE | `/api/v1/auth/account` | `password, confirmation: "DELETE"` | 204, account and all its data deleted, cookie cleared |

Password-checking endpoints share the per-IP rate limit with login. A wrong password returns 400 `WRONG_PASSWORD` (not 401), so the app doesn't treat it as an expired session.
Refresh-token theft detection only fires when a *rotated* token is reused; a device that was signed out or logged out just gets a 401.
Dark mode (System / Light / Dark) is saved per device in `localStorage` and applied before first paint.

Errors are RFC 9457 `application/problem+json` with a stable `code` (e.g. `INVALID_CREDENTIALS`, `ACCOUNT_LOCKED`, `VALIDATION_FAILED`, `RATE_LIMITED`) and per-field `errors` for validation.

## Security model

- **Passwords**: BCrypt (cost 12). Policy: 8-72 chars with upper, lower, digit and special character.
- **Access token**: HS256 JWT, 15 min, minimal claims (user id only). Kept in browser memory, never in localStorage.
- **Refresh token**: 256-bit random value in an `HttpOnly; Secure; SameSite=Strict` cookie scoped to `/api/v1/auth`. Only its SHA-256 hash is stored. Lasts 7 days and **rotates** on every refresh. Replaying an old token revokes all of that user's sessions.
- **Brute force**: account locks for 15 min after 5 wrong passwords, plus a limit of 10 login/register requests per minute per IP.
- **No user enumeration on login**: the same error for an unknown phone or a wrong password, and similar response time (dummy BCrypt check).
- **Phone numbers**: validated with Google libphonenumber on both client and server, stored as E.164.
- **Errors** never expose stack traces or internals. The DB port is bound to localhost only.

## Production checklist

- Set `PAISO_DB_URL`, `PAISO_DB_USERNAME`, `PAISO_DB_PASSWORD`, `PAISO_JWT_SECRET` (`openssl rand -base64 32`). The app refuses to start without them.
- Never enable the `dev` profile (it reads secrets from a local `.env` file).
- Serve over HTTPS, with the frontend and `/api` on the same origin (reverse proxy).
- Behind a proxy, set `server.forward-headers-strategy=native` so rate limiting sees real client IPs.
