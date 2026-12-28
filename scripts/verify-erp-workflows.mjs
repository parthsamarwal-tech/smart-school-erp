import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const read = (path) => readFileSync(new URL(path, import.meta.url).pathname, 'utf8')
const operational = read('../src/OperationalModule.tsx')
const validation = read('../src/formValidation.ts')
const app = read('../src/App.tsx')

const checks = [
  ['Operational modules define school-scoped table configs', operational.includes('const configs:') && operational.includes("table:'hostel_blocks'")],
  ['Operational reads are scoped to the active school', operational.includes(".eq('school_id',schoolId)")],
  ['Create flow validates before writing', operational.indexOf('validateFormValues(cfg.fields,draft)') < operational.indexOf('client.from(cfg.table).insert')],
  ['Create flow writes school_id into payload', operational.includes("const payload:Record<string,any>={school_id:schoolId}")],
  ['Status changes are scoped by record and school', operational.includes("client.from(cfg.table).update({status") && operational.includes(".eq('id',id).eq('school_id',schoolId)")],
  ['Delete flow requires confirmation and school scope', operational.includes('window.confirm(') && operational.includes("client.from(cfg.table).delete().eq('id',row.id).eq('school_id',schoolId)")],
  ['Admission transitions are role and state guarded', operational.includes('const transitions:Record<string,string[]>') && operational.includes('converted_student_id')],
  ['Exam lifecycle is role and state guarded', operational.includes('Planned → Ongoing → Completed → Published')],
  ['Payroll approval and payment transitions are guarded', operational.includes("row?.status==='draft'") && operational.includes("row?.status==='approved'&&status==='paid'")],
  ['Mobile attendance is restricted to HR/admin roles', operational.includes('const canManageEmployeeAttendance=') && operational.includes('if(!canManageEmployeeAttendance)') && operational.includes('employee-to-account linking and matching database RLS restrictions')],
  ['Field validation covers required, numeric and email values', validation.includes('field.required') && validation.includes('Number.isFinite(number)') && validation.includes("field.type === 'email'")],
  ['Date range validation prevents end before start', validation.includes('ends < starts')],
  ['Payroll payslip action remains in the application', app.includes('View / Print Payslip')],
]

let failed = 0
for (const [name, passed] of checks) {
  if (passed) console.log('PASS', name)
  else { failed++; console.error('FAIL', name) }
}
console.log(`ERP workflow source checks: ${checks.length - failed}/${checks.length} passed.`)
if (failed) process.exit(1)
console.log('Note: source-level regression checks only; not browser, database, RLS or role-identity E2E tests.')
