<<<<<<< HEAD
# VitalPlasma+ (Advanced MERN Plasma Donor System)

Production-ready JavaScript-only MERN platform connecting **Donors**, **Hospitals**, and **Admins** with real-time request workflows, emergency broadcasts, analytics, and role-based security.

## Tech Stack
- MongoDB + Mongoose
- Express + Node.js
- React (Vite) + Tailwind CSS
- Socket.io (real-time notifications)
- JWT + bcrypt authentication
- Chart.js analytics
- Framer Motion animations
- Nodemailer (email) + SMS mock service (Twilio-ready)

## Complete Folder Structure
```txt
vitalplasma_plus/
  client/
    .env.example
    index.html
    package.json
    postcss.config.js
    tailwind.config.js
    vite.config.js
    src/
      App.js
      index.css
      main.jsx
      components/
        MapView.jsx
        Navbar.jsx
        ProtectedRoute.jsx
        Toast.jsx
      context/
        AuthContext.jsx
        SocketContext.jsx
      hooks/
        useToast.js
      pages/
        AdminPanel.jsx
        DonorDashboard.jsx
        HospitalDashboard.jsx
        LandingPage.jsx
        LoginPage.jsx
        NotFoundPage.jsx
        RegisterPage.jsx
      services/
        api.js
      utils/
        format.js

  server/
    .env.example
    package.json
    server.js
    config/
      db.js
    controllers/
      adminController.js
      authController.js
      donorController.js
      hospitalController.js
      notificationController.js
      requestController.js
    middleware/
      authMiddleware.js
      errorMiddleware.js
      roleMiddleware.js
      validateMiddleware.js
    models/
      DonationHistory.js
      Donor.js
      Hospital.js
      Notification.js
      Request.js
      User.js
    routes/
      adminRoutes.js
      authRoutes.js
      donorRoutes.js
      hospitalRoutes.js
      notificationRoutes.js
      requestRoutes.js
    utils/
      aiMatcher.js
      geo.js
      mailer.js
      sms.js
      token.js
```

## Database Design
Collections:
1. `users`: auth identity + role (`donor`, `hospital`, `admin`) + approval state  
2. `donors`: donor profile (`bloodGroup`, `location`, `availability`, `coordinates`, `totalDonations`)  
3. `hospitals`: hospital profile (`license`, `address`, `coordinates`, `emergencyMode`)  
4. `requests`: hospital -> donor plasma request lifecycle (`pending/accepted/rejected/fulfilled`)  
5. `notifications`: in-app notification feed (`request/emergency/system`)  
6. `donationhistories`: completed donation records and history tracking  

Relationships:
- `User` 1:1 `Donor` or `Hospital`
- `Request` references `Hospital` and `Donor`
- `DonationHistory` references `Donor`, `Hospital`, `Request`
- `Notification` references `User`

## Feature Coverage
- JWT auth + bcrypt hashing
- Role-based access control (donor/hospital/admin)
- Donor registration with profile fields
- Hospital donor search by blood group + distance + availability
- Emergency mode broadcast to nearby donor pool (real-time)
- Socket.io live notifications
- Donor request accept/reject flow
- Donation history timeline
- Smart dashboard + analytics
- AI-based donor suggestion score (availability + distance + history)
- Admin panel (user management, hospital approval, request monitoring)
- Email/SMS alerts (email real-ready, SMS mock)
- Rate limiting + validation middleware + secure API architecture
- Responsive Tailwind UI with dark/light mode and animated landing

## Setup

### 1) Backend
```bash
cd server
npm install
copy .env.example .env
npm run seed
npm run dev
```

### 2) Frontend
```bash
cd client
npm install
copy .env.example .env
npm run dev
```

Backend: `http://localhost:5000`  
Frontend: `http://localhost:5173`

## API Documentation
Base URL: `http://localhost:5000/api`

### Auth
- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me` (auth)

### Donor
- `GET /donors/dashboard` (donor)
- `PATCH /donors/availability` (donor)

### Hospital
- `GET /hospitals/dashboard` (hospital)
- `GET /hospitals/search-donors?bloodGroup=O+&maxDistanceKm=30&availabilityStatus=available` (hospital)
- `POST /hospitals/emergency-toggle` (hospital)

### Requests
- `POST /requests` (hospital)
- `GET /requests/my` (donor/hospital/admin)
- `PATCH /requests/:id/respond` (donor)
- `PATCH /requests/:id/fulfill` (hospital/admin)

### Notifications
- `GET /notifications` (auth)
- `PATCH /notifications/:id/read` (auth)

### Admin
- `GET /admin/users` (admin)
- `PATCH /admin/approve-hospital/:id` (admin)
- `PATCH /admin/reject-hospital/:id` (admin)
- `GET /admin/request-overview` (admin)
- `GET /admin/requests` (admin)
- `GET /admin/activity-logs` (admin)

## Theme Toggle Test
1. Run the client and open any page (`/`, `/login`, dashboards).
2. Click the theme button (sun/moon) in the navbar.
3. Confirm background, text, cards, inputs, and tables all change between light/dark.
4. Refresh the page; the chosen theme stays persisted from `localStorage`.

## Production Notes
- Add strict validation with Joi/Zod in each route payload.
- Move SMS mock to real Twilio service in `server/utils/sms.js`.
- Add refresh tokens and httpOnly cookie support.
- Configure map provider (`Mapbox`/`Google Maps`) inside `client/src/components/MapView.jsx`.
- Add CI, tests (Jest + React Testing Library), and deployment pipeline.
=======
# VitalPlasma-Full-Stack-web-application-
>>>>>>> ca43319a64039720d74eb27e793aa922ca5b8d07
