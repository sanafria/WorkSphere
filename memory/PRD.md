# WorkSphere Mobile — PRD

## Original problem
"Build a mobile app: for this repo" — repo is WorkSphere (SDMCET ISE academic automation: Express + PostgreSQL, Admin/HOD/Faculty/Student).
User choices: use existing LIVE API (https://worksphere-wy8n.onrender.com/api), all 4 roles, all features (incl. concessions, mentoring, tasks, placements), clean academic look in institution colours, no demo data.

## Architecture
- Expo Router (SDK 58) app in /app/frontend; talks directly to live API via EXPO_PUBLIC_API_URL (JWT bearer, session in local storage).
- /app/backend is a placeholder FastAPI health service (not used by app).
- React Query caching; theme tokens in src/theme.ts (maroon #73000A / cream #fbf8f2, Lora + Manrope).

## Implemented (Dec 2026)
- Login (User ID/USN/email), role redirect, role-guarded tab groups (NativeTabs on iOS 26+, JS tabs elsewhere)
- Student: dashboard KPIs, attendance & CIE, timetable, concessions apply/track, mentorship records sign, electives, notifications, announcements, placements
- Faculty: overview + today's classes, subjects, daily attendance marking, CIE entry, mentees + session remarks, at-risk, concession updates, tasks, meetings, timetable
- HOD: department KPIs, student search/filter, concession approve/reject, workload, task assignment, meetings, announcement publishing
- Admin: overview, users search + activate/deactivate, departments

## Iteration 2 (Dec 2026)
- Login background = ISE department entrance photo (user upload, public asset URL)
- Student profile; Faculty subject eligibility, documents, governance (BOS/BOE/PBSA), MoUs
- HOD academic monitoring, faculty list/detail, student detail, subject & mentor allocation, dept timetable, budget (+add expense)
- Admin students, faculty, subjects, concession review, tasks, MoM, graduated, import history, audit trail, config
- Generic ListScreen (search, filter chips, show-more)

## Iteration 3 (Dec 2026)
- File uploads: concession medical certificate (camera photo auto-converted to PDF via expo-print, or PDF file); faculty documents upload/download/share/delete
- PDF reports (faculty/HOD/admin): attendance shortage, CIE summary, eligibility register, mentor directory — preview + download & share
- HOD allocation editing: subject allocations (add/change faculty/remove), mentor allocation (multi-select assign, remove)

## Iteration 4 (Dec 2026)
- Certificate viewer for HOD/admin on concession cards and inside approve/reject sheet
- Inline tap-to-pick calendar (DateField) for concession from/to, attendance date, task deadline, expense date
- Department timetable editing: add class (draft), edit/move (day, slot, room, batch, faculty), remove, publish per semester/section; sems 1-8

## Backlog
- P1: Date pickers instead of typed dates; PDF report download/share; medical certificate upload for concessions
- P1: Bulk student import, subject/mentor allocation, timetable editing (HOD/Admin)
- P2: Offline cache, parent portal, BOS/BOE/PBSA governance screens, MoUs, incharge reports
