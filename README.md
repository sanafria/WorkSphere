# 🎓 WorkSphere — University Academic Automation System

A full-stack web and mobile academic operating platform for the **Department of Information Science & Engineering (SDM CET, Dharwad)** that automates attendance, internal marks (CIE/CTA), eligibility checks, mentoring, concessions, timetables, departmental governance, and report generation — replacing manual paperwork. **No AI/ML used.**

🌐 **Live Deployed App:** [https://worksphere-wy8n.onrender.com/index.html](https://worksphere-wy8n.onrender.com/index.html)

---

## ✨ Features

- **Role-Based Portals:** Dedicated dashboards for **Admin**, **HOD**, **Faculty/Mentor**, and **Student** (plus Parent portal API support)
- **Student & Faculty Onboarding:** Individual registration and bulk Excel/CSV student import
- **Attendance & CIE/CTA Marks:** Attendance tracking, percentage calculation, and IA/CTA marks entry
- **Eligibility & Concessions:** Automated eligibility checks and medical attendance concession workflow (HOD/Faculty review)
- **Mentoring & Parent Connect:** Mentor allocation, mentee tracking, and mentor-parent messaging
- **Timetable & Workload:** Timetable scheduling, clash matrix checks, subject allocation, and faculty workload tracking
- **Departmental Governance & Operations:** Departmental tasks, Minutes of Meeting (MoM), BoS/BoE meetings, PBSA appraisals, MoUs, budget tracking, Training & Placements, announcements, and private faculty document vault
- **Reports & Audit Trail:** Consolidated PDF/data reports (incharge reports, student reports) and immutable audit trail logging
- **Cross-Platform Access:** Responsive web dashboards, installable PWA (`/app`), and Capacitor Android/iOS support (`WorkSphere.apk`)

---

## 🛠 Tech Stack

- **Landing Page:** React 19, TypeScript, Vite, Tailwind CSS, Motion, Lucide React
- **Portal Frontend:** HTML5, CSS3, JavaScript (ES6+), Bootstrap 5
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL (Local or Neon Cloud PostgreSQL)
- **API & Auth:** REST API, JWT + bcrypt
- **Mobile Packaging:** Capacitor (Android & iOS) + PWA (`mobile-app/`)
- **Utilities:** `multer`, `xlsx`, `csv-parser`, `pdfkit`, `pdf-parse`, `express-validator`

---

## 🚀 Execution Steps (Local Development)

### Prerequisites
- **Node.js** v18+ (`node -v`) and **npm**
- **PostgreSQL** v14+ (local installation) **or** a **Neon PostgreSQL** cloud connection string
- **Git** (for cloning the repository)

---

### Step 1: Clone & Install Dependencies

```bash
git clone https://github.com/sanafria/WorkSphere.git
cd WorkSphere

# Install root dependencies (includes server runtime & Capacitor packages)
npm install

# Install backend server dependencies
cd server
npm install
cd ..
```

---

### Step 2: Configure Environment Variables

Create a `.env` file in the project root (or inside `server/`) by copying `.env.example`:

```bash
# Windows (PowerShell)
Copy-Item .env.example .env

# macOS / Linux / Git Bash
cp .env.example .env
```

Edit `.env` with your database and JWT configuration:

```env
PORT=5000
NODE_ENV=development

# Option 1: Cloud PostgreSQL (e.g., Neon) — leave blank if using Local PostgreSQL
DATABASE_URL=

# Option 2: Local PostgreSQL
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=academic_automation_db

JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=8h
CLIENT_URL=*
```

---

### Step 3: Initialize & Seed the Database

Ensure PostgreSQL is running and create the database if using local PostgreSQL:

```bash
psql -U postgres -c "CREATE DATABASE academic_automation_db;"
```

Then run the one-command migration and seed setup from `server/` (this applies `schema.sql`, incremental migrations in `server/db/migrations/`, and starter accounts from `sql/seed.sql`):

```bash
cd server
npm run setup
cd ..
```

> **Alternative (Manual `psql` execution from root):**
> ```bash
> psql -U postgres -d academic_automation_db -f sql/schema.sql
> psql -U postgres -d academic_automation_db -f sql/seed.sql
> ```
> You can also run migrations and seeding separately via `npm run migrate` and `npm run seed` inside `server/`.
>
> **Note:** On server startup, `server/src/config/db.js` automatically verifies required schema columns/tables. If PostgreSQL is offline, the server continues running in resilient in-memory/seed fallback mode.

---

### Step 4: Start the Application

#### Option A: One-Click Quick Start (Windows)
Double-click **`start.bat`** in the root directory, or run from terminal:
```cmd
start.bat
```
This checks/installs `server/node_modules`, starts Express on `http://localhost:5000`, and opens the landing page in your default browser.

#### Option B: Manual Terminal Start
From the **root directory**:
```bash
# Production mode
npm start

# Development mode (auto-restarts on changes with nodemon)
npm run dev
```

Or from the **`server/` directory**:
```bash
cd server
npm start       # or: npm run dev
```

---

### Step 5: Verify & Access the Application

1. **Verify the API Health Check:**
   Open [http://localhost:5000/api/health](http://localhost:5000/api/health) (should return `{"status":"OK", ...}`).

2. **Open the Web & Mobile Portals:**
   - **🏛 Department Landing Page:** [http://localhost:5000/index.html](http://localhost:5000/index.html)
   - **🔐 Academic Portal Login:** [http://localhost:5000/login.html](http://localhost:5000/login.html)
   - **📱 Mobile Web App (PWA):** [http://localhost:5000/app](http://localhost:5000/app)
   - **📊 Admin Dashboard:** [http://localhost:5000/admin/dashboard.html](http://localhost:5000/admin/dashboard.html)

3. **Run Authentication Verification Tests (Optional):**
   ```bash
   node server/test_auth.js
   ```

> **Starter Local Accounts:** Default role accounts (`Admin`, `HOD`, `Faculty`, `Student`) are seeded locally via `sql/seed.sql` when running `npm run setup`. Update starter passwords immediately for any shared or deployed environment.

---

### Optional Workflows

#### 🎨 Developing & Rebuilding the Landing Page (`landing-page/`)
The static landing page served by Express lives in `client/`. To modify the React/Vite landing page source:
```bash
cd landing-page
npm install
npm run dev     # Start Vite dev server on http://localhost:3000
npm run deploy  # Build production bundle and copy assets into client/
```

#### 📱 Mobile App (PWA & Capacitor Android/iOS)
- **PWA:** Served automatically at `http://localhost:5000/app` from `mobile-app/`.
- **Capacitor Sync & Native IDE (from root):**
  ```bash
  npx cap sync
  npx cap open android   # Opens Android project in Android Studio
  ```
  A prebuilt APK (`WorkSphere.apk`) is also included in the repository root.

---

## ☁️ Cloud Deployment (Render + Neon)

WorkSphere includes a `render.yaml` Blueprint for deploying to Render with Neon PostgreSQL. See [DEPLOY_RENDER.md](DEPLOY_RENDER.md) for the full step-by-step setup.

- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Live URL:** [https://worksphere-wy8n.onrender.com/index.html](https://worksphere-wy8n.onrender.com/index.html)

---

## 📡 API Route Groups

Mounted in `server/src/app.js`:

| Base Path | Module |
| :--- | :--- |
| `/api/health` | Server health check |
| `/api/auth` | Authentication & user management |
| `/api/admin` | Admin system-level operations |
| `/api/hod` | HOD academic & department workflows |
| `/api/students` | Student profiles & bulk CSV/Excel onboarding |
| `/api/faculty` | Attendance, CIE, mentoring, tasks, meetings, documents, announcements |
| `/api/student` | Student self-service overview |
| `/api/subjects` | Subject & configuration management |
| `/api/marks` | Marks & attendance eligibility |
| `/api/concessions` | Medical concession pipeline |
| `/api/mentors` | Mentor allocation |
| `/api/tasks` | Departmental tasks workflow |
| `/api/meetings` | Minutes of Meeting (MoM) |
| `/api/documents` | Faculty private document vault |
| `/api/timetable` | Timetable & clash matrix |
| `/api/notifications` | System notifications & announcements |
| `/api/reports` | Consolidated reports & PDF export |
| `/api/incharge-reports` | Faculty incharge report subfolders & files |
| `/api/placements` | Training & Placements |
| `/api/governance` | BoS, BoE & PBSA appraisals |
| `/api/mous`, `/api/hod/mous` | Department MoUs & industry collaborations |
| `/api/parent` | Parent portal & mentor-parent messaging |
| `/api/audit` | Immutable audit trail |

---

## ⚠️ Repository & Contribution Guidelines for Team Members

- **Main & Only Push Target:** All development, commits, and pushes must be made strictly to the **WorkSphere** repository (`https://github.com/sanafria/WorkSphere.git`).
- **Timetable Module (`Automated-Timetable-scheduling-IIIT-Dharwad/`):** Kept solely as source/reference files inside this repository. **Do not** push or make changes to any external repository.

---

## 📁 Project Structure

```
WorkSphere/
├── server/                                         # Express backend
│   ├── server.js                                   # Server entry point
│   └── src/
│       ├── config/                                 # DB connection
│       ├── middleware/                             # Auth, role checks, validation
│       ├── routes/                                 # API route definitions
│       ├── controllers/                            # Request handlers
│       ├── services/                               # Business logic & PDF generation
│       ├── utils/                                  # Migrate & seed utilities
│       └── app.js                                  # Express app & route mounting
├── client/                                         # Static frontend (Landing page, Login, Dashboards)
│   ├── index.html                                  # SDM CET ISE Landing page
│   ├── login.html                                  # Portal authentication
│   ├── admin/                                      # Admin dashboard & pages
│   ├── faculty/                                    # Faculty dashboard & pages
│   ├── hod/                                        # HOD dashboard & pages
│   ├── student/                                    # Student dashboard & pages
│   ├── assets/                                     # Compiled landing page bundles
│   └── images/                                     # Department & lab photos
├── landing-page/                                   # React + Vite + TypeScript landing page source
├── mobile-app/                                     # PWA web directory for mobile / Capacitor
├── android/ & ios/                                 # Capacitor native mobile projects
├── sql/                                            # schema.sql, seed.sql
├── Automated-Timetable-scheduling-IIIT-Dharwad/    # Timetable scheduling reference files
├── render.yaml                                     # Render Blueprint configuration
├── DEPLOY_RENDER.md                                # Render + Neon cloud deployment guide
├── capacitor.config.json                           # Capacitor mobile configuration
├── start.bat                                       # Windows one-click startup script
└── README.md
```

---

## 👥 Role Capabilities

| Feature | Admin | Faculty | HOD | Student |
| :--- | :---: | :---: | :---: | :---: |
| Manage users / bulk import | ✅ | ❌ | ✅ | ❌ |
| Mark attendance / CIE / CTA | ❌ | ✅ | ❌ | ❌ |
| Review medical concessions | ✅ | ✅ | ✅ | ❌ (Apply) |
| Workload, MoUs, PBSA & Placements | ❌ | ✅ | ✅ | ❌ |
| View own attendance, CIE & timetable | ❌ | ❌ | ❌ | ✅ |

---

## 👨‍💻 Team

Minor project by a team of 3:

- [@shriyasantosh08-arch](https://github.com/shriyasantosh08-arch)
- [@Shrushti-Ilkal](https://github.com/Shrushti-Ilkal)
- [@sanafria](https://github.com/sanafria)

---

## 📄 License

For academic use only.
