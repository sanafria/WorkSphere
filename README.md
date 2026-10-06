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

- **Frontend:** HTML, CSS, JavaScript, Bootstrap 5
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

Copy `.env.example` to `.env` and fill in:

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

### Run the Server

```bash
cd server
npm run dev
```

### Access in Browser (Localhost)

Once the server is running, you can access the app at:

- **Web App (Login Page):** [http://localhost:5000](http://localhost:5000) (or `http://localhost:5000/login.html`)
- **API Health Check:** [http://localhost:5000/api/health](http://localhost:5000/api/health)

*(Alternative: You can also use VS Code Live Server on `client/login.html` or open `client/login.html` directly in your browser).*

#### Default Credentials:
- **Admin:** `admin@uni.com` / `admin123`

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
├── client/                                         # HTML + Bootstrap frontend
├── sql/                                            # schema.sql, seed.sql
├── Automated-Timetable-scheduling-IIIT-Dharwad/    # Timetable scheduling files (part of WorkSphere)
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
