# Movie Seat Reservation System
React (Vite) + Spring Boot 3 + MySQL 8. Needs Java 17, Maven, Node 18+, MySQL 8.

## Run
1. Database: `mysql -u root -p < database/schema.sql`
2. Backend (port 8080): `cd backend`, set `DB_PASSWORD` to your MySQL password, then `mvn spring-boot:run`. To show demo OTPs on the website, set `APP_OTP_SHOW=true`. Demo OTPs are not printed in the backend console; never enable this in production.
3. Frontend: `cd frontend && npm install && npm run dev`, open http://localhost:5173
4. Postman: import `postman/collection.json`; on a fresh database run requests 01 to 14 in order.
5. Concurrency: `sh concurrency-test.sh` (Git Bash on Windows)

## Railway deployment
The Dockerfile builds the React app and Spring Boot API into one service. Flyway creates the schema and initial movie/seat data automatically on a fresh database; it does not run the destructive local reset script.

1. Deploy the GitHub repository from Railway and set the service root directory to `movie-reservation`. Use the project/service name `sardhar-movie-reservation`.
2. Add a Railway MySQL service and reference its `MYSQLHOST`, `MYSQLPORT`, `MYSQLDATABASE`, `MYSQLUSER`, and `MYSQLPASSWORD` variables in the app service.
3. Add `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_VERIFY_SID` as private app variables. Set `APP_OTP_SHOW=false` and `SESSION_COOKIE_SECURE=true`.
4. Generate a public Railway domain. Use a `sardhar` hostname if Railway offers it; domain availability is determined by Railway.

Do not deploy with demo OTPs enabled. The Railway import link is https://railway.com/new?repo=https%3A%2F%2Fgithub.com%2Fsksardar371-byte%2FShowSpot-Movie-Booking-System.

## Movie posters
Place licensed poster images in `frontend/public/posters` using a lowercase, hyphenated movie title as the filename. Supported formats are `.jpg`, `.jpeg`, `.png`, and `.webp`; for example, `devara.jpg` or `jumanji-open-world.webp`. Posters are displayed in a portrait 2:3 layout.

## Account menu
After signing in, users can access bookings, profile, settings, a watchlist, offers, notifications, and help. Watchlists and notification preferences are stored in the browser per user. Notification preferences are demo-only; push and email alerts are not connected. The Offers page describes the existing automatic 15% discount for bookings of four or more seats.

## API
| Method | Path | Purpose |
|---|---|---|
| POST | /api/auth/otp, /verify, /logout | Mobile OTP sign-in (session cookie) |
| GET | /api/movies | List movies |
| GET | /api/movies/{id}/seats | Seat layout |
| GET | /api/movies/{id}/seats/available | Available seats |
| POST | /api/bookings (header Idempotency-Key) | Reserve |
| GET | /api/bookings/{id} | Booking details |
| PATCH | /api/bookings/{id}/cancel | Cancel |
| GET | /api/users/{id}/bookings | User history |

## Design (for viva)
- Relations: user 1-N bookings, movie 1-N seats (20 each), booking N-N seats through booking_seats.
- Concurrency: `SELECT ... FOR UPDATE` locks the seat rows inside a transaction. The second request waits, then sees booking_id set and gets 409.
- Duplicate submission: the client sends one key per attempt; the user row lock plus UNIQUE(user_id, idem_key) returns the original booking.
- Cancellation: locks the booking, marks it CANCELLED, frees its seats in one transaction. History stays in booking_seats.
- Rules: ₹150 a seat, 15% off for 4+, max 6, no booking after start time.
- Login: 6 digit OTP, valid 5 minutes, 5 attempts, 30s resend gap. A session cookie identifies the user.
- Limitation: without a configured SMS provider, the OTP is only returned to the website when `APP_OTP_SHOW=true`. Never enable this in production.

## Assessment screenshots
The assessment also requires screenshots of the working movies, seat selection, confirmation, history, cancellation, and Postman flows. Save these under `/screenshots` after exercising the deployed app.

## Real SMS OTP (Twilio Verify)
1. Create a Twilio account and a Verify service. On a trial, add your own mobile as a verified number.
2. Before `mvn spring-boot:run`, set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_VERIFY_SID. Never commit these.
3. Without them the app uses demo OTP mode. Postman and concurrency-test.sh need demo mode.
