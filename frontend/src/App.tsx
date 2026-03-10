import './App.css'

import { useEffect, useMemo, useState } from 'react'
import './App.css'

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://127.0.0.1:8000'

type Employee = {
  employee_id: string
  full_name: string
  email: string
  department: string
}

type AttendanceStatus = 'Present' | 'Absent'

type AttendanceRecord = {
  id: number
  employee_id: string
  date: string
  status: AttendanceStatus
}

type ApiError = {
  error: string
  details?: string | null
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const resp = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  })

  const text = await resp.text()
  const data = text ? JSON.parse(text) : null

  if (!resp.ok) {
    const err = data as ApiError | null
    const message = err?.details || err?.error || `Request failed with status ${resp.status}`
    throw new Error(message)
  }

  return data as T
}

function App() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loadingEmployees, setLoadingEmployees] = useState(false)
  const [employeeError, setEmployeeError] = useState<string | null>(null)

  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [loadingAttendance, setLoadingAttendance] = useState(false)
  const [attendanceError, setAttendanceError] = useState<string | null>(null)

  const [newEmployee, setNewEmployee] = useState<Employee>({
    employee_id: '',
    full_name: '',
    email: '',
    department: '',
  })

  const [selectedEmployeeId, setSelectedEmployeeId] = useState('')
  const [attendanceDate, setAttendanceDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [attendanceStatus, setAttendanceStatus] = useState<AttendanceStatus>('Present')
  const [attendanceFilterFrom, setAttendanceFilterFrom] = useState('')
  const [attendanceFilterTo, setAttendanceFilterTo] = useState('')

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.employee_id === selectedEmployeeId) ?? null,
    [employees, selectedEmployeeId],
  )

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        setLoadingEmployees(true)
        setEmployeeError(null)
        const data = await apiFetch<Employee[]>('/employees')
        setEmployees(data)
        if (!selectedEmployeeId && data.length > 0) {
          setSelectedEmployeeId(data[0].employee_id)
        }
      } catch (e) {
        setEmployeeError((e as Error).message)
      } finally {
        setLoadingEmployees(false)
      }
    }

    fetchEmployees()
  }, [])

  useEffect(() => {
    if (!selectedEmployeeId) {
      setAttendance([])
      return
    }

    const fetchAttendance = async () => {
      try {
        setLoadingAttendance(true)
        setAttendanceError(null)

        const params = new URLSearchParams()
        if (attendanceFilterFrom) params.set('start_date', attendanceFilterFrom)
        if (attendanceFilterTo) params.set('end_date', attendanceFilterTo)

        const query = params.toString()
        const path = `/attendance/employee/${encodeURIComponent(selectedEmployeeId)}${
          query ? `?${query}` : ''
        }`

        const records = await apiFetch<AttendanceRecord[]>(path)
        setAttendance(records)
      } catch (e) {
        setAttendanceError((e as Error).message)
      } finally {
        setLoadingAttendance(false)
      }
    }

    fetchAttendance()
  }, [selectedEmployeeId, attendanceFilterFrom, attendanceFilterTo])

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setEmployeeError(null)
      const created = await apiFetch<Employee>('/employees', {
        method: 'POST',
        body: JSON.stringify(newEmployee),
      })
      setEmployees((prev) => [...prev, created].sort((a, b) => a.full_name.localeCompare(b.full_name)))
      setNewEmployee({
        employee_id: '',
        full_name: '',
        email: '',
        department: '',
      })
      if (!selectedEmployeeId) {
        setSelectedEmployeeId(created.employee_id)
      }
    } catch (err) {
      setEmployeeError((err as Error).message)
    }
  }

  const handleDeleteEmployee = async (employeeId: string) => {
    if (!confirm('Are you sure you want to delete this employee and their attendance records?')) {
      return
    }

    try {
      setEmployeeError(null)
      await apiFetch<void>(`/employees/${encodeURIComponent(employeeId)}`, { method: 'DELETE' })
      setEmployees((prev) => prev.filter((e) => e.employee_id !== employeeId))
      if (selectedEmployeeId === employeeId) {
        setSelectedEmployeeId('')
        setAttendance([])
      }
    } catch (err) {
      setEmployeeError((err as Error).message)
    }
  }

  const handleMarkAttendance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedEmployeeId) return

    try {
      setAttendanceError(null)
      const payload = {
        employee_id: selectedEmployeeId,
        date: attendanceDate,
        status: attendanceStatus,
      }
      const record = await apiFetch<AttendanceRecord>('/attendance', {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      setAttendance((prev) => {
        const withoutSameDay = prev.filter(
          (r) => !(r.employee_id === record.employee_id && r.date === record.date),
        )
        return [record, ...withoutSameDay].sort((a, b) => b.date.localeCompare(a.date))
      })
    } catch (err) {
      setAttendanceError((err as Error).message)
    }
  }

  const totalPresent = attendance.filter((r) => r.status === 'Present').length

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">HRMS Lite</h1>
            <p className="text-sm text-slate-500">Employee &amp; attendance management</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            Backend: {API_BASE_URL}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-6">
        <section className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">Add Employee</h2>
              <p className="mb-3 text-xs text-slate-500">
                Employee ID must be unique. All fields are required.
              </p>
              <form className="space-y-3" onSubmit={handleCreateEmployee}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">Employee ID</label>
                    <input
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      value={newEmployee.employee_id}
                      onChange={(e) =>
                        setNewEmployee((prev) => ({ ...prev, employee_id: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">Full Name</label>
                    <input
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      value={newEmployee.full_name}
                      onChange={(e) =>
                        setNewEmployee((prev) => ({ ...prev, full_name: e.target.value }))
                      }
                      required
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">Email</label>
                    <input
                      type="email"
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      value={newEmployee.email}
                      onChange={(e) =>
                        setNewEmployee((prev) => ({ ...prev, email: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">Department</label>
                    <input
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      value={newEmployee.department}
                      onChange={(e) =>
                        setNewEmployee((prev) => ({ ...prev, department: e.target.value }))
                      }
                      required
                    />
                  </div>
                </div>
                {employeeError && (
                  <p className="text-xs text-red-600">Error: {employeeError}</p>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-emerald-300"
                  disabled={loadingEmployees}
                >
                  {loadingEmployees ? 'Saving…' : 'Add Employee'}
                </button>
              </form>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Employees</h2>
                <span className="text-xs text-slate-500">
                  {employees.length === 0 ? 'No employees yet' : `${employees.length} total`}
                </span>
              </div>
              {loadingEmployees ? (
                <p className="text-sm text-slate-500">Loading employees…</p>
              ) : employees.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Add your first employee using the form above.
                </p>
              ) : (
                <div className="max-h-72 overflow-auto rounded-md border border-slate-100">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-medium uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2">ID</th>
                        <th className="px-3 py-2">Name</th>
                        <th className="px-3 py-2">Email</th>
                        <th className="px-3 py-2">Department</th>
                        <th className="px-3 py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employees.map((emp) => (
                        <tr
                          key={emp.employee_id}
                          className={
                            emp.employee_id === selectedEmployeeId
                              ? 'bg-emerald-50/60'
                              : 'bg-white'
                          }
                        >
                          <td className="px-3 py-1.5 text-xs font-mono text-slate-700">
                            {emp.employee_id}
                          </td>
                          <td className="px-3 py-1.5 text-xs text-slate-800">{emp.full_name}</td>
                          <td className="px-3 py-1.5 text-xs text-slate-600">{emp.email}</td>
                          <td className="px-3 py-1.5 text-xs text-slate-600">
                            {emp.department}
                          </td>
                          <td className="px-3 py-1.5 text-right text-xs">
                            <button
                              className="mr-2 rounded border border-emerald-500 px-2 py-0.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-50"
                              onClick={() => setSelectedEmployeeId(emp.employee_id)}
                            >
                              Select
                            </button>
                            <button
                              className="rounded border border-red-500 px-2 py-0.5 text-[11px] font-medium text-red-600 hover:bg-red-50"
                              onClick={() => handleDeleteEmployee(emp.employee_id)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">Mark Attendance</h2>
              <p className="mb-3 text-xs text-slate-500">
                Update daily attendance for a selected employee.
              </p>
              <form className="space-y-3" onSubmit={handleMarkAttendance}>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-medium text-slate-700">Employee</label>
                    <select
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      value={selectedEmployeeId}
                      onChange={(e) => setSelectedEmployeeId(e.target.value)}
                      required
                    >
                      <option value="">Select employee</option>
                      {employees.map((emp) => (
                        <option key={emp.employee_id} value={emp.employee_id}>
                          {emp.full_name} ({emp.employee_id})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">Date</label>
                    <input
                      type="date"
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      value={attendanceDate}
                      onChange={(e) => setAttendanceDate(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Status</label>
                  <div className="inline-flex gap-2 rounded-md bg-slate-50 p-1">
                    {(['Present', 'Absent'] as AttendanceStatus[]).map((status) => (
                      <button
                        key={status}
                        type="button"
                        className={`rounded px-3 py-1 text-xs font-medium ${
                          attendanceStatus === status
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'text-slate-700 hover:bg-white'
                        }`}
                        onClick={() => setAttendanceStatus(status)}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
                {attendanceError && (
                  <p className="text-xs text-red-600">Error: {attendanceError}</p>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-400"
                  disabled={!selectedEmployeeId}
                >
                  Save Attendance
                </button>
              </form>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Attendance History</h2>
                  <p className="text-xs text-slate-500">
                    {selectedEmployee
                      ? `For ${selectedEmployee.full_name} (${selectedEmployee.employee_id})`
                      : 'Select an employee to view records.'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-medium text-emerald-700">
                    Present days: {totalPresent}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Total records: {attendance.length}
                  </p>
                </div>
              </div>

              <div className="mb-3 flex flex-wrap gap-2 text-xs">
                <div className="space-y-1">
                  <label className="block font-medium text-slate-700">From</label>
                  <input
                    type="date"
                    className="rounded-md border border-slate-300 px-2 py-1 text-xs shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    value={attendanceFilterFrom}
                    onChange={(e) => setAttendanceFilterFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-medium text-slate-700">To</label>
                  <input
                    type="date"
                    className="rounded-md border border-slate-300 px-2 py-1 text-xs shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    value={attendanceFilterTo}
                    onChange={(e) => setAttendanceFilterTo(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="self-end rounded-md border border-slate-300 px-3 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                  onClick={() => {
                    setAttendanceFilterFrom('')
                    setAttendanceFilterTo('')
                  }}
                >
                  Clear filter
                </button>
              </div>

              {loadingAttendance ? (
                <p className="text-sm text-slate-500">Loading attendance…</p>
              ) : !selectedEmployeeId ? (
                <p className="text-sm text-slate-500">Select an employee to see attendance.</p>
              ) : attendance.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No attendance records for the selected filters.
                </p>
              ) : (
                <div className="max-h-72 overflow-auto rounded-md border border-slate-100">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-medium uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendance.map((rec) => (
                        <tr key={rec.id} className="bg-white">
                          <td className="px-3 py-1.5 text-xs text-slate-800">
                            {new Date(rec.date).toLocaleDateString()}
                          </td>
                          <td className="px-3 py-1.5 text-xs">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                rec.status === 'Present'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {rec.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
