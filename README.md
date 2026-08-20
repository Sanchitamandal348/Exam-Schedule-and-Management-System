# ExamMaster Pro — Exam Scheduling Web Application

A full-stack web application for managing university exam scheduling, seating arrangements, faculty workloads, analytics, and reporting. Converted from a C++ console application to a modern React + Node.js + MySQL stack.

---

## 🛠 Tech Stack

| Layer     | Technology                              |
| --------- | --------------------------------------- |
| Frontend  | React 18, Vite, React Router, Recharts, Lucide Icons |
| Backend   | Node.js, Express.js, JWT Authentication |
| Database  | MySQL 8.x                               |
| Styling   | Custom CSS (dark theme, glassmorphism)  |

---

## 📁 Project Structure

```
exam scheduler/
├── backend/
│   ├── config/
│   │   └── db.js              # MySQL pool + helpers
│   ├── middleware/
│   │   └── auth.js            # JWT authentication middleware
│   ├── routes/
│   │   ├── auth.js            # Login, /me, change-password
│   │   ├── students.js        # Student CRUD
│   │   ├── faculty.js         # Faculty CRUD
│   │   ├── subjects.js        # Subject CRUD
│   │   ├── halls.js           # Hall CRUD
│   │   ├── exams.js           # Exam scheduling wizard + conflicts
│   │   ├── seats.js           # Seating arrangement generation
│   │   ├── notifications.js   # Notification logs
│   │   ├── reports.js         # Report generation + CSV export
│   │   ├── analytics.js       # Quality scores + analytics
│   │   └── settings.js        # Backup, restore, reset
│   ├── .env                   # Environment configuration
│   ├── .env.example           # Example env template
│   ├── init.sql               # Database schema + seed data
│   ├── package.json
│   └── server.js              # Express app entry point
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   └── AdminLayout.jsx
│   │   ├── contexts/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── admin/
│   │   │   │   ├── Dashboard.jsx
│   │   │   │   ├── StudentManager.jsx
│   │   │   │   ├── FacultyManager.jsx
│   │   │   │   ├── SubjectManager.jsx
│   │   │   │   ├── HallManager.jsx
│   │   │   │   ├── ExamScheduler.jsx
│   │   │   │   ├── SeatingArrangement.jsx
│   │   │   │   ├── Reports.jsx
│   │   │   │   ├── Analytics.jsx
│   │   │   │   ├── Notifications.jsx
│   │   │   │   └── Settings.jsx
│   │   │   └── student/
│   │   │       └── StudentDashboard.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── include/                   # Original C++ headers (reference)
├── src/                       # Original C++ sources (reference)
├── data/                      # Original C++ data files (reference)
└── README.md
```

---

## ⚙️ Prerequisites

- **Node.js** v18+ ([https://nodejs.org](https://nodejs.org))
- **MySQL** 8.x ([https://dev.mysql.com/downloads/](https://dev.mysql.com/downloads/))
- **npm** (bundled with Node.js)

---

## 🚀 Setup Instructions

### 1. Database Setup

1. Start your MySQL server.
2. Log into MySQL and run the schema initialization script:

```bash
mysql -u root -p < backend/init.sql
```

This creates the `exam_scheduler` database with all required tables and seeds sample data (faculty, students, subjects, halls, and a welcome notification).

### 2. Backend Setup

```bash
cd backend
npm install
```

Create or edit the `.env` file (a template is provided at `.env.example`):

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=exam_scheduler
JWT_SECRET=supersecretjwtkeyforexamscheduler2026
PORT=5000
```

Start the backend server:

```bash
npm run dev
```

The API will start at **http://localhost:5000**.

> **Important:** On first start, the backend automatically hashes the seeded admin password and creates user accounts for all seeded students.

### 3. Frontend Setup

```bash
cd frontend
npm install
```

Start the development server:

```bash
npm run dev
```

The frontend will start at **http://localhost:5173** and proxy API calls to the backend on port 5000.

---

## 🔑 Default Login Credentials

### Administrator
- **Email/Username:** `admin`
- **Password:** `admin123`

### Sample Student
- **Email:** `alice@student.edu`
- **Password:** `CS26001` (roll number is used as default student password)

---

## 📋 Features

### Admin Portal
- **Dashboard** — Quality score gauge, summary statistics, recent alerts
- **Student Manager** — Full CRUD with search & filter, auto-ID generation
- **Faculty Manager** — Faculty directory with availability day toggles
- **Subject Manager** — Subject catalog with credit hours & faculty assignment
- **Hall Manager** — Examination hall registry with capacity & facility tracking
- **Exam Scheduler** — Step-by-step wizard with real-time conflict detection
- **Seating Arrangement** — Auto-generated sequential seating plans with visual grids
- **Reports** — Tabular views with print stylesheet & CSV export
- **Analytics** — Recharts-powered workload distribution, hall occupancy, quality metrics
- **Notifications** — System event log with mark-as-read & clear history
- **Settings** — Password change, JSON database backup/restore, system reset

### Student Portal
- **Profile Overview** — Personal details, department, semester information
- **Upcoming Exams** — Scheduled exams with seat number & live countdown timer
- **Hall Seat Map** — Visual grid highlighting assigned seat position
- **Password Management** — Secure password change form

---

## 🖨 Print Support

Reports and seating arrangements include `@media print` styles for clean, professional printouts. Use `Ctrl + P` or the built-in Print buttons.

---

## 📦 Database Backup & Restore

- **Backup:** Settings → Backup Database → Downloads a `.json` file
- **Restore:** Settings → Choose Backup JSON → Confirm overwrite
- **Reset:** Settings → Reset Entire Database → Type `RESET SYSTEM` to confirm

---

## 🔒 Security Notes

- All passwords are hashed with **bcrypt** (10 salt rounds)
- JWT tokens expire after **12 hours**
- Student routes enforce ownership checks (students can only view their own data)
- System reset preserves admin credentials

---

## 📝 License

This project was developed as an educational university exam scheduling system.
