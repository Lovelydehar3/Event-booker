# 🎟️ Eventora — Full Stack MERN Event Booking Platform

<div align="center">

![Eventora Banner](https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=800)

[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

**A production-ready event management and ticket booking system with email OTP verification, role-based access control, and an admin approval flow.**

</div>

---

## 📌 Overview

Eventora lets people discover events, verify their email with a one-time password, submit booking requests, and track approvals from a personal dashboard. Admins create events, review OTP-verified booking requests, confirm seats, and trigger automatic confirmation emails.

The project follows a clean layered architecture:

- **React + Vite + Tailwind CSS** frontend
- **Node.js + Express** REST API
- **MongoDB + Mongoose** data layer
- **JWT** authentication and **bcryptjs** password/OTP hashing
- **Brevo HTTPS API** (preferred) or **Nodemailer** (SMTP fallback) for transactional email delivery

---

## ✨ Features

### User
- Browse, search, and filter events by category
- Open event details with live seat availability
- Request a booking and verify it with an emailed 6-digit OTP
- Personal dashboard with pending, confirmed, and cancelled bookings
- Cancel active booking requests
- Re-book after a cancellation

### Admin
- Create, edit, and delete events
- Track total seats and available seats
- Review every OTP-verified booking request
- Confirm a booking as paid or unpaid
- Automatically deduct one seat and email the user on confirmation
- Reject pending requests or cancel confirmed bookings (seat restored)
- Dashboard stats for revenue, paid clients, and pending requests

### Security
- JWT bearer-token authentication
- Role-based middleware (`user` / `admin`)
- bcrypt-hashed passwords and OTP codes
- Single-use OTPs that expire after 5 minutes and lock after repeated failures
- Short-lived booking verification token (15 minutes) bound to the user and event
- Atomic admin confirmation and seat update guards
- Configurable CORS allow-list

---

## 🔄 System Flows

### OTP Flow
```text
User ──► Request OTP ──► Verify User ──► Generate OTP ──► Send OTP Email ──► Process Complete
```

1. The user registers or tries to log in with an unverified email.
2. The client calls `POST /api/otp/request`.
3. The API verifies the account, generates a secure 6-digit OTP, hashes it, stores it with a 5-minute expiry, and emails it.
4. `POST /api/otp/verify` validates the code, marks the account as verified, and returns a JWT.

### Booking Flow
```text
User ──► Submit Booking ──► Validate OTP ──► Create Booking ──► Process Complete
```

1. A logged-in user clicks **Book this event**.
2. The client requests a booking OTP with `purpose=event_booking` and an `eventId`.
3. The server validates the user, event, available seats, and duplicate bookings, then emails the OTP.
4. OTP verification returns a short-lived `bookingToken`.
5. The client creates the booking with that token. The booking is stored as `pending` with `otpVerified: true`.

### Admin Flow
```text
Admin ──► Confirm Booking ──► Update Seats ──► Send Confirmation Email ──► Process Complete
```

1. An admin confirms a pending booking from the admin panel.
2. The booking is atomically claimed so it cannot be confirmed twice.
3. One available seat is deducted atomically.
4. A confirmation email is sent to the user with the event date, venue, and booking ID.

> The visual architecture reference is available in [`Flowchart.png`](./Flowchart.png).

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router v6 |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Auth | JWT, bcryptjs |
| Email | Brevo (preferred) / Nodemailer (fallback) |
| State | React Context + local state |
| Deployment | Vercel (client), Render (API) |

---

## 📁 Project Structure

```text
EventStack/
├── client/                          # React frontend (Vite)
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── EventCard.jsx
│   │   │   ├── BookingModal.jsx
│   │   │   ├── OTPModal.jsx
│   │   │   └── PasswordInput.jsx
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Events.jsx
│   │   │   ├── EventDetail.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   └── admin/
│   │   │       ├── AdminDashboard.jsx
│   │   │       ├── ManageEvents.jsx
│   │   │       └── ManageBookings.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── utils/
│   │   │   ├── axios.js
│   │   │   └── helpers.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── vite.config.js
│   └── vercel.json
│
├── server/                          # Node.js + Express API
│   ├── controllers/
│   │   ├── authController.js        # Register, login, logout, current user
│   │   ├── eventController.js       # Event CRUD
│   │   ├── bookingController.js     # Booking creation, confirmation, cancellation
│   │   └── otpController.js         # OTP request and verification
│   ├── middleware/
│   │   ├── authMiddleware.js        # JWT verification
│   │   └── adminMiddleware.js       # Admin role guard
│   ├── models/
│   │   ├── User.js                  # User + hashed OTP state
│   │   ├── Event.js                 # Event + seat counts
│   │   └── Booking.js               # Booking + OTP verification proof
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── eventRoutes.js
│   │   ├── bookingRoutes.js
│   │   └── otpRoutes.js
│   ├── utils/
│   │   └── sendEmail.js             # OTP + confirmation email templates
│   ├── seed.js
│   ├── index.js
│   ├── .env.example
│   └── package.json
│
├── .github/workflows/node.js.yml
├── .gitignore
├── Flowchart.png
├── LICENSE
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 20.19 or newer
- MongoDB local instance or a MongoDB Atlas cluster
- A [Brevo](https://www.brevo.com) account (preferred) or an SMTP provider

### 1. Clone and install

```bash
git clone https://github.com/Lovelydehar3/Event-booker.git
cd Event-booker

cd server
npm install

cd ../client
npm install
```

### 2. Configure the server

```bash
cd server
cp .env.example .env
```

Fill in at least:

```env
MONGO_URI=mongodb://127.0.0.1:27017/eventora
JWT_SECRET=replace_with_a_long_random_secret
BREVO_API_KEY=your_brevo_api_key
EMAIL_FROM="Eventora <your_verified_sender@gmail.com>"
```

Brevo is preferred because Render's free tier blocks outbound SMTP ports. A Nodemailer/SMTP fallback is also supported if `BREVO_API_KEY` is not set.

For local testing without SMTP, set:

```env
ALLOW_DEV_OTP=true
```

The API will then return `devOtp` when email delivery fails. **Never enable this in production.**

### 3. Seed sample data

```bash
cd server
npm run seed
```

Demo accounts:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@eventora.com` | `password123` |
| User | `user@eventora.com` | `password123` |

### 4. Run locally

```bash
# Terminal 1
cd server
npm run dev

# Terminal 2
cd client
cp .env.example .env
npm run dev
```

- API: `http://localhost:5000`
- Client: `http://localhost:5173`

---

## 🔑 Environment Variables

### `server/.env`

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret used to sign JWTs |
| `JWT_EXPIRE` | No | Access token lifetime (default `7d`) |
| `PORT` | No | API port (default `5000`) |
| `CLIENT_URLS` | No | Comma-separated extra CORS origins |
| `BREVO_API_KEY` | Yes* | Brevo API key used to send emails over HTTPS |
| `EMAIL_FROM` | Yes* | Brevo sender, e.g. `"Eventora <your_verified_sender@gmail.com>"` |
| `ALLOW_DEV_OTP` | No | Return OTP in API response on email failure; local only |
| `DNS_SERVERS` | No | Comma-separated DNS servers for Atlas SRV lookups |

\* Email is required for OTP and confirmation delivery in production. Brevo is preferred because Render's free tier blocks outbound SMTP ports.

> Verify the sender email in Brevo before using `EMAIL_FROM`.

### `client/.env`

| Variable | Description |
|---|---|
| `VITE_API_URL` | API base URL, including `/api` |

Production example:

```env
VITE_API_URL=https://event-booker-h0or.onrender.com/api
```

---

## 📡 API Endpoints

### Auth — `/api/auth`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/register` | Public | Create an unverified account |
| POST | `/login` | Public | Log in and receive a JWT |
| POST | `/logout` | Private | Stateless logout acknowledgement |
| GET | `/me` | Private | Get the current user |

### OTP — `/api/otp`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/request` | Public / Private | Send an account or booking OTP |
| POST | `/verify` | Public / Private | Verify an OTP and receive auth or booking proof |

Request body examples:

```json
{ "email": "user@example.com", "purpose": "account_verification" }
```

```json
{ "email": "user@example.com", "purpose": "event_booking", "eventId": "<event-id>" }
```

Verify body:

```json
{ "email": "user@example.com", "otp": "123456", "purpose": "account_verification" }
```

### Events — `/api/events`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/` | Public | List events (`search`, `category`, `upcoming`) |
| GET | `/:id` | Public | Get one event |
| POST | `/` | Admin | Create an event |
| PUT | `/:id` | Admin | Update an event |
| DELETE | `/:id` | Admin | Delete an event with no active bookings |

### Bookings — `/api/bookings`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/` | Private | Create a booking using a booking OTP token |
| GET | `/my` | Private | Get the current user's bookings |
| GET | `/` | Admin | Get all bookings |
| PUT | `/:id/confirm` | Admin | Confirm a pending booking and update seats |
| DELETE | `/:id` | Owner / Admin | Cancel a booking |

Booking creation body:

```json
{
  "eventId": "<event-id>",
  "bookingToken": "<token returned by POST /api/otp/verify>"
}
```

---

## 🗂️ Booking Status Lifecycle

```text
                 ┌──► CONFIRMED ──► confirmation email
PENDING ─────────┤
                 └──► CANCELLED (rejected)
CONFIRMED ───────────► CANCELLED (seat restored)
```

- **Pending** — OTP-verified request awaiting admin review.
- **Confirmed** — Admin approved; one seat deducted; confirmation email sent.
- **Cancelled** — Request rejected or booking cancelled; a confirmed seat is restored.

---

## ☁️ Deployment

### Render (API)

- Root directory: `server`
- Build command: `npm install`
- Start command: `npm start`
- Add all required environment variables from `server/.env.example`
- Set `CLIENT_URLS` to your deployed frontend origin if it changes

### Vercel (client)

- Root directory: `client`
- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Add `VITE_API_URL=https://event-booker-h0or.onrender.com/api`

`client/vercel.json` includes the SPA rewrite so React Router routes work on refresh.

---

## 🧪 Useful Scripts

```bash
# server
npm run dev       # watch mode with Node.js --watch
npm start         # production start
npm run seed      # reset and seed the database
npm test          # syntax check

# client
npm run dev       # Vite dev server
npm run build     # production build
npm run preview   # preview the build
```

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

<div align="center">

Made with ❤️ using the **MERN Stack**

</div>
