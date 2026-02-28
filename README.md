# LeaveFlow - MERN Leave Management System

A complete, fully responsive Leave Management System with hierarchical approval workflow built with the MERN stack. 100% free to deploy.

Workflow: Employee -> Manager -> Assigned User -> HR (Final Approval)

---

## Project Structure

```
leave-management-system/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── leaveController.js
│   │   └── userController.js
│   ├── middleware/auth.js
│   ├── models/
│   │   ├── Leave.js
│   │   └── User.js
│   ├── routes/
│   ├── utils/email.js
│   ├── .env.example          # <-- COPY TO .env
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── context/AuthContext.jsx
│   │   ├── services/api.js    # <-- API URL CONFIG
│   │   ├── layouts/AppLayout.jsx
│   │   └── pages/
│   ├── .env.example           # <-- COPY TO .env
│   └── index.html
└── README.md
```

---

## WHERE TO CHANGE CODE / CONFIGURATION

### FILE 1: backend/.env (MOST IMPORTANT)

Copy backend/.env.example to backend/.env and fill in:

```
MONGODB_URI=mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/leaveManagement
JWT_SECRET=change_this_to_any_random_string
JWT_EXPIRE=7d
PORT=5000
FRONTEND_URL=http://localhost:5173
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_16_char_app_password
DEFAULT_HR_EMAIL=hr@company.com
DEFAULT_HR_PASSWORD=HrAdmin@123
DEFAULT_HR_NAME=HR Administrator
```

### FILE 2: frontend/.env

Copy frontend/.env.example to frontend/.env:

```
VITE_API_URL=http://localhost:5000
```

---

## SETUP GUIDE

### Prerequisites
- Node.js 18+ (https://nodejs.org)
- Free MongoDB Atlas account

### Step 1: MongoDB Atlas (FREE)
1. Go to mongodb.com/atlas -> Sign up
2. Create Free Shared Cluster (M0)
3. Database Access -> Add user (save username & password)
4. Network Access -> Add 0.0.0.0/0
5. Database -> Connect -> Drivers -> Copy connection string
6. Replace <password> with your actual password

### Step 2: Gmail SMTP (OPTIONAL)
1. Go to myaccount.google.com/apppasswords
2. Need 2FA enabled on Google account
3. Generate App Password for Mail
4. Save the 16-character code

App works without email - you just won't get notifications.

### Step 3: Run Backend
```bash
cd backend
cp .env.example .env       # Edit with your values
npm install
npm run seed               # Creates default HR user
npm run dev                # http://localhost:5000
```

### Step 4: Run Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev                # http://localhost:5173
```

### Step 5: Login
Open http://localhost:5173
- Email: hr@company.com
- Password: HrAdmin@123

---

## DEPLOYMENT (100% Free)

### Backend -> Render
1. Push backend/ to GitHub
2. render.com -> New Web Service
3. Build Command: npm install
4. Start Command: npm start
5. Add Environment Variables (same as .env)
6. After deploy, run `npm run seed` in Render Shell

### Frontend -> Vercel
1. Push frontend/ to GitHub
2. vercel.com -> Import Project
3. Add env: VITE_API_URL = https://your-app.onrender.com
4. Deploy

### Post-Deploy
1. Update Render FRONTEND_URL to your Vercel URL
2. Test login

---

## User Roles

- HR: Create users, final approval, view all
- Manager: Approve at manager stage, apply leave
- Assigned: Approve at assigned stage, apply leave
- Employee: Apply leave, track status

## Approval Workflow

Employee submits -> Manager -> Assigned User -> HR -> APPROVED
(Rejected at any stage = REJECTED, stops)

## Email Notifications

- Leave created: Manager + Assigned + HR notified
- Stage approved: Next approver notified
- Fully approved/rejected: Employee notified
