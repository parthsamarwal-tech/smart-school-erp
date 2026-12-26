import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const read = (path) => readFileSync(join(process.cwd(), path), 'utf8')
const app = read('src/App.tsx')
const masters = read('src/MasterManagement.tsx')
const failures = []
const check = (condition, message) => { if (!condition) failures.push(message) }

check(app.includes("active==='HR & Payroll'?"), 'HR & Payroll navigation branch exists')
check(app.includes('View / Print Payslip'), 'Payroll register exposes the payslip action')
check(app.includes('window.print()') || app.includes('print()'), 'Print action is wired to browser print')
check(app.includes("payroll_records"), 'Payroll screen references persisted payroll records')
check(masters.includes('school_lookup_masters'), 'Master CRUD persists to school_lookup_masters')
check(masters.includes('school_master_audit_logs'), 'Master screen reads audit history')
check(masters.includes('const categories: MasterCategory[]'), 'Master category catalog exists')
check((masters.match(/\{ name:"/g) || []).length >= 15, 'At least 15 master categories are configured')
check(existsSync('public/manifest.webmanifest'), 'PWA manifest exists')
check(existsSync('public/sw.js'), 'Service worker exists')
check(existsSync('supabase/migrations/20261226000600_harden_parent_ptm_and_student_promotion.sql'), 'Parent/PTM and promotion hardening migration exists')
check(existsSync('supabase/migrations/20261226000700_optimize_salary_rate_limit_indexes_and_audit_policy.sql'), 'Security/performance follow-up migration exists')

if (failures.length) {
  console.error('ERP foundation checks failed:')
  for (const failure of failures) console.error(' - ' + failure)
  process.exit(1)
}
console.log('ERP foundation checks passed (static source/configuration checks only).')
