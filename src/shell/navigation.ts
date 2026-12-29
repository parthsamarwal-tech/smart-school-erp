import type { IconName } from './icons'

// Presentation grouping only. Module names must match the `modules` list in App.tsx;
// any module not listed here is still shown under "More".
export const navGroups: { id: string; label: string; icon: IconName; items: string[] }[] = [
  { id: 'overview', label: 'Overview', icon: 'grid', items: ['Dashboard', 'MIS Reports'] },
  { id: 'academic', label: 'Academics', icon: 'cap', items: ['Academics', 'Attendance', 'Timetable', 'Examinations', 'Homework'] },
  { id: 'students', label: 'Students', icon: 'users', items: ['Admissions', 'Students', 'Parents', 'Student Documents', 'Certificates'] },
  { id: 'staff', label: 'Staff & HR', icon: 'briefcase', items: ['HR & Payroll', 'Employee Attendance', 'Leave Management'] },
  { id: 'finance', label: 'Finance', icon: 'wallet', items: ['Fees', 'Accounts', 'Vendor GST & TDS'] },
  { id: 'operations', label: 'Operations', icon: 'box', items: ['Transport', 'Library', 'Inventory', 'Hostel Blocks', 'Hostel Rooms', 'Hostel Allocation'] },
  { id: 'communication', label: 'Communication', icon: 'chat', items: ['PTM', 'Parent Query', 'Parent Portal', 'Student Portal'] },
  { id: 'system', label: 'Administration', icon: 'settings', items: ['Master Management', 'Branches', 'AI Automation', 'Government Sites', 'Settings'] },
]

export type NavModule = readonly [name: string, icon: string, description: string]

export function groupModules(modules: readonly NavModule[]) {
  const known = new Set(navGroups.flatMap(group => group.items))
  const groups = navGroups.map(group => ({
    ...group,
    modules: group.items.flatMap(item => modules.filter(([name]) => name === item)),
  }))
  const rest = modules.filter(([name]) => !known.has(name))
  if (rest.length) groups.push({ id: 'more', label: 'More', icon: 'grid', items: [], modules: rest })
  return groups.filter(group => group.modules.length)
}

// Menu visibility per role. This only tidies the menu: access to data is decided by Supabase RLS.
const everyStaff = ['Dashboard', 'Settings']
const roleModules: Record<string, string[]> = {
  teacher: [...everyStaff, 'Students', 'Attendance', 'Academics', 'Examinations', 'Timetable', 'Homework', 'PTM', 'Parent Query'],
  accountant: [...everyStaff, 'Fees', 'Accounts', 'Vendor GST & TDS', 'HR & Payroll', 'MIS Reports'],
  admission_manager: [...everyStaff, 'Admissions', 'Students', 'Parents', 'Student Documents', 'Certificates'],
  hr_manager: [...everyStaff, 'HR & Payroll', 'Employee Attendance', 'Leave Management'],
  librarian: [...everyStaff, 'Library'],
  transport_manager: [...everyStaff, 'Transport'],
  store_manager: [...everyStaff, 'Inventory', 'Vendor GST & TDS'],
  receptionist: [...everyStaff, 'Admissions', 'Students', 'Parents', 'PTM', 'Parent Query'],
  student: ['Student Portal'],
}

// Owners, admins, principals and accounts without a known role keep the full menu.
export function modulesForRole<T extends NavModule>(role: string, modules: readonly T[]): readonly T[] {
  const allowed = roleModules[role]
  return allowed ? modules.filter(([name]) => allowed.includes(name)) : modules
}
