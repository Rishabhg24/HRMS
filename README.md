# HRMS Lite (Employee + Attendance)

A lightweight Human Resource Management System (HRMS Lite) for a single admin user to:

- Manage employee records (add, list, delete)
- Track daily attendance (present/absent per date)

## Tech Stack

- **Frontend**: React + TypeScript (Vite) + TailwindCSS
- **Backend**: FastAPI (Python) + SQLModel
- **Database**: SQLite (file-based)

## Features

### Employee Management

- Add employee with:
  - Employee ID (**unique**)
  - Full Name
  - Email Address (validated)
  - Department
- View all employees
- Delete employee (also deletes their attendance records)

### Attendance Management

- Mark attendance:
  - Date
  - Status (Present / Absent)
- View attendance records for an employee
- **Bonus**:
  - Filter attendance by date range
  - Show total present days for selected employee

## Project Structure

```text
hrms/
  backend/   # FastAPI + SQLite
  frontend/  # React + Vite
  README.md
```

## Run Locally

### Prerequisites

- **Python** 3.10+ (works on 3.13)
- **Node.js** 18+ (works on 23)

### 1) Backend

From the repo root:

```bash
cd backend
pip install -r requirements.txt
```

Create `.env` (copy from `.env.example`):

```bash
cp .env.example .env
```

Example `backend/.env`:

```text
DATABASE_URL=sqlite:///./hrms.db
CORS_ORIGINS=http://localhost:5173
```

Run the API:

```bash
uvicorn app.main:app --reload --port 8000
```

Verify:

- Health: `http://127.0.0.1:8000/health`
- Swagger docs: `http://127.0.0.1:8000/docs`

SQLite DB file (created automatically on first run):

- `backend/hrms.db`

### 2) Frontend

From the repo root:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```text
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the dev server:

```bash
npm run dev
```

Open:

- `http://localhost:5173`

## API Endpoints (Backend)

- **Health**
  - `GET /health`
- **Employees**
  - `GET /employees` (list)
  - `POST /employees` (create)
  - `DELETE /employees/{employee_id}` (delete)
- **Attendance**
  - `POST /attendance` (mark/update)
  - `GET /attendance/employee/{employee_id}?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD`

## Deployment (Example)

You can deploy frontend and backend separately.

### Backend (Render/Railway)

- **Root directory**: `backend`
- **Start command**:

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

- **Environment variables**:
  - `DATABASE_URL=sqlite:///./hrms.db`
  - `CORS_ORIGINS=<your deployed frontend URL>` (e.g. `https://your-app.vercel.app`)

After deploy, confirm:

- `https://<backend-domain>/health`
- `https://<backend-domain>/docs`

### Frontend (Vercel/Netlify)

- **Root directory**: `frontend`
- **Build command**: `npm run build`
- **Output directory**: `dist`
- **Environment variable**:
  - `VITE_API_BASE_URL=https://<backend-domain>`

## Assumptions / Limitations

- Single admin user, **no authentication**.
- SQLite is used for simplicity (sufficient for assignment scope).
- Deleting an employee removes their attendance records.

## Screens / Test Plan (Manual)

- Add 2–3 employees, verify list updates.
- Attempt duplicate employee ID and invalid email, verify error shown.
- Mark attendance for multiple dates and statuses.
- Filter attendance by date range and verify table updates.

