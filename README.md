# GramBus – Rural QR Bus Ticketing Prototype

A student-project starter for a Telugu/English rural bus-ticketing website.

## Included
- React + Vite passenger website
- Telugu/English language toggle
- Bus QR identification
- Route and stop selection
- Backend fare lookup
- Simulated payment sandbox (NOT real UPI)
- Server-generated ticket QR
- Browser QR scanner page
- Telugu/English speech instructions
- Admin login and dashboard
- PostgreSQL schema and sample seed data

## Important
This is an educational prototype. Sample buses, routes and fares are fictional.
It is not connected to APSRTC, Chennai One, UTS, an actual payment gateway, or official fare data.
Do not put stickers on operational buses or sell real tickets without written transport-operator approval.
The sandbox payment button simulates payment; it does not transfer money.

## Requirements
- Node.js 20+
- PostgreSQL 14+
- npm

## 1. Database setup
Create a PostgreSQL database:
```sql
CREATE DATABASE grambus;
```
If spaces are inconvenient, use:
```sql
CREATE DATABASE gr ambus;
```
Then run the schema and seed:
```bash
psql -U postgres -d grambus -f backend/sql/schema.sql
psql -U postgres -d grambus -f backend/sql/seed.sql
```

## 2. Backend setup
```bash
cd backend
cp .env.example .env
```
Edit `.env` with your PostgreSQL username/password and a long random JWT secret.
```bash
npm install
npm run dev
```
Backend: http://localhost:5000

Demo admin credentials are configured in `.env.example`. Change them before sharing the project.

## 3. Frontend setup
Open another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL shown in the terminal, usually http://localhost:5173.

## 4. Test flow
1. Open the passenger page.
2. Select a sample bus or use the sample bus QR URL.
3. Select boarding and destination stops.
4. Review the sample fare.
5. Press "Pay in sandbox".
6. The backend simulates a successful payment and issues a ticket.
7. Open the ticket QR on the validation page and scan it using another device/camera.

The demo scanner can also validate by pasting the ticket token into the input field.

## 5. Admin
Open `/admin`, then sign in with the demo admin credentials in backend `.env.example`.
Change the demo password and JWT secret before deployment.

## 6. QR sticker
The bus QR points to:
`http://localhost:5173/?bus=BUS-ARAKU-001`
For a real deployment, change the frontend base URL to your HTTPS domain and generate stickers only after operator approval.

## 7. Before production
- Replace simulated payment with an approved payment gateway.
- Verify payment webhooks server-side.
- Integrate official route, trip and fare data.
- Use secure operator-approved ticket validation.
- Add rate limiting, audit logs, backups, monitoring and HTTPS.
- Review privacy, security and applicable legal requirements.
- Provide physical/assisted ticketing for people without smartphones, internet or UPI.

## Deploy on Render

The repository includes a `render.yaml` Blueprint for the Vite frontend, Express API, and PostgreSQL database.

1. Push this repository to GitHub and connect it in the Render dashboard with **New + > Blueprint**.
2. Select the repository and apply the Blueprint. When prompted, set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` for the API service.
3. Wait for the `grambus-api`, `grambus-web`, and `grambus-db` resources to finish deploying. The API applies `backend/sql/schema.sql` and `backend/sql/seed.sql` at startup.
4. Open the `grambus-web` URL. The frontend API URL, backend CORS origin, and database connection are wired automatically by the Blueprint.

The Blueprint uses free plans to make it easy to try. Render's free PostgreSQL database expires 30 days after creation, becomes inaccessible, and is deleted after a further 14-day grace period unless upgraded. Upgrade the database to a paid plan before storing data you need to keep. Free web services can also spin down when idle. See [Render's free instance limits](https://render.com/docs/free).
