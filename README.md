# 🎓 University Academic Automation System

A web app that automates university academic workflows — attendance, 
internal marks (CIE/CTA), eligibility checks, and report generation — 
replacing manual paperwork. **No AI/ML used.**

Minor project by a team of 3.

---

## ✨ Features

- Role-based access: Admin, Faculty/Mentor, HOD, Student
- Student registration & bulk onboarding via Excel/CSV
- Attendance tracking & percentage calculation
- CIE / CTA marks entry & calculation
- Eligibility & detention identification
- Medical attendance concession (HOD approval)
- Mentor allocation & timetable management
- Academic performance dashboard
- PDF report generation

---

## 🛠 Tech Stack

- **Landing Page:** React 19, TypeScript, Vite, Tailwind CSS, Motion, Lucide Icons
- **Portal Frontend:** HTML5, CSS3, JavaScript (ES6+), Bootstrap 5
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL
- **API:** REST
- **Auth:** JWT + bcrypt
- **Other:** multer, xlsx, csv-parser, pdfkit

---

## 🚀 Getting Started

### Prerequisites
- Node.js v18+
- PostgreSQL v14+

### Setup

```bash
git clone https://github.com/sanafria/WorkSphere.git
cd WorkSphere/server
npm install
```

### Database

```bash
psql -U postgres -c "CREATE DATABASE university_db;"
psql -U postgres -d university_db -f ../sql/schema.sql
psql -U postgres -d university_db -f ../sql/seed.sql
```

### Environment

Copy `.env.example` to `.env` inside `server/` and fill in:

```env
PORT=5000
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=university_db
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=8h
```

---

### Starting the Server

#### Method 1: One-Click Quick Start (Windows)
Double-click **`start.bat`** in the root directory, or run from terminal:
```cmd
start.bat
```
This automatically verifies dependencies, starts the Express backend on `http://localhost:5000`, and opens the landing page in your browser.

#### Method 2: Manual Terminal Start
```bash
cd server
npm run dev
# or: node server.js
```

---

### Access in Browser (Localhost)

Once the server is running, navigate to:

- **🏛 Department Landing Page:** [http://localhost:5000](http://localhost:5000) (or `http://localhost:5000/index.html`)
  - Official SDM CET Information Science & Engineering portal landing page.
  - Clicking **"Login"** anywhere on the landing page redirects directly to the academic login portal.
- **🔐 Academic Portal Login:** [http://localhost:5000/login.html](http://localhost:5000/login.html)
- **📊 Admin Dashboard:** [http://localhost:5000/admin/dashboard.html](http://localhost:5000/admin/dashboard.html)
- **🩺 API Health Check:** [http://localhost:5000/api/health](http://localhost:5000/api/health)

#### Default Credentials:
- **Admin:** `admin@uni.com` / `admin123`
- **HOD:** `hod.ise@uni.com` / `hod123`
- **Faculty:** `faculty1@uni.com` / `fac123`
- **Student:** `2sd21is001@sdmcet.ac.in` / `stud123`

---

### 🎨 Modifying the Landing Page (Optional)

The source code for the landing page is in `landing-page/`:
```bash
cd landing-page
npm run dev     # Run Vite dev server on port 3000
npm run deploy  # Rebuild and copy production assets to client/ automatically
```

---

## 📡 API Endpoints

| Method | Endpoint                          | Access            |
| ------ | --------------------------------- | ----------------- |
| POST   | `/api/auth/login`                 | Public            |
| POST   | `/api/auth/register`              | Admin             |
| GET    | `/api/students`                   | Admin/Faculty/HOD |
| POST   | `/api/students`                   | Admin             |
| POST   | `/api/students/bulk`              | Admin             |
| POST   | `/api/attendance`                 | Faculty           |
| GET    | `/api/attendance/student/:id`     | Self/Staff        |
| POST   | `/api/marks`                      | Faculty           |
| GET    | `/api/marks/eligibility/:id`      | Self/Staff        |
| GET    | `/api/reports/student/:id/pdf`    | Self/Staff        |

---

## ⚠️ Repository & Contribution Guidelines for Team Members

- **Main & Only Push Target:** All development, commits, and pushes must be made strictly to the **WorkSphere** repository (`https://github.com/sanafria/WorkSphere.git`).
- **Timetable Module (`Automated-Timetable-scheduling-IIIT-Dharwad/`):** The files from the IIIT Dharwad automated timetable repository are kept here solely as source/reference files inside our WorkSphere repository. **Do not** push or make changes to any external IIIT Dharwad repository; keep all modifications within the WorkSphere repository.

---

## 📁 Project Structure

```
WorkSphere/
├── server/                                         # Express backend
│   └── src/
│       ├── config/                                 # DB connection
│       ├── middleware/                             # auth, roleCheck
│       ├── routes/
│       ├── controllers/
│       ├── services/
│       └── app.js
├── client/                                         # Static frontend (Landing page, Login, Dashboards)
│   ├── index.html                                  # SDM CET ISE Landing page
│   ├── login.html                                  # Portal authentication
│   ├── admin/                                      # Admin dashboard & pages
│   ├── faculty/                                    # Faculty dashboard & pages
│   ├── hod/                                        # HOD dashboard & pages
│   ├── student/                                    # Student dashboard & pages
│   ├── assets/                                     # Landing page compiled bundles
│   └── images/                                     # Department & lab photos
├── landing-page/                                   # React + Vite source for the landing page
├── sql/                                            # schema.sql, seed.sql
├── Automated-Timetable-scheduling-IIIT-Dharwad/    # Timetable scheduling files (part of WorkSphere)
├── start.bat                                       # Windows one-click startup script
└── README.md
```

---

## 👥 Roles

| Feature                     | Admin | Faculty | HOD | Student |
| --------------------------- | :---: | :-----: | :-: | :-----: |
| Manage users / bulk upload  | ✅    | ❌      | ❌  | ❌      |
| Mark attendance / CIE / CTA | ❌    | ✅      | ❌  | ❌      |
| Approve medical concession  | ❌    | ✅      | ✅  | ❌      |
| View own data / PDF report  | ❌    | ❌      | ❌  | ✅      |

---

## 👨💻 Team

| Name     | Role                    |
| -------- | ----------------------- |
| Member 1 | Backend + Database      |
| Member 2 | Frontend + UI/UX        |
| Member 3 | Testing + Documentation |

**Guide:** Prof. <Name>

---

## 🔮 Future Scope

- Android app (WebView or native)
- Email/SMS notifications
- Multi-department support
- Audit logs

---

## 📄 License

For academic use only.
