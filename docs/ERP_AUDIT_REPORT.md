# Smart School ERP — Existing Project Audit

Audit date: 2026-12-28
Repository: https://github.com/parthsamarwal-tech/smart-school-erp
Branch: main
Audited commit: d4a3da9636f9a079c5f1c1e84c418841222641c5
Production project: smart-school-erp
Supabase project ref: wadshzcufcwayyuxbbiw

## 1. Repository identity and protection

- The implementation prompt names `BHOJRAJSAINI/smart-school-erp`; that repository lookup returned GitHub 404.
- The connected, existing repository is `parthsamarwal-tech/smart-school-erp`; it is active, writable and deployed. This audit and all subsequent work target that repository.
- Existing working data, migrations, routes and business logic are to be preserved. No destructive migration or production data reset is authorized by this audit.

## 2. Source inventory

The main branch contains the React + TypeScript + Vite application, PWA assets, Supabase migrations, build validation script and status documentation. Main application files include:

- `src/App.tsx` — application shell, authentication, module navigation and portal entry points (large consolidated file).
- `src/OperationalModule.tsx` — operational module workflows (large consolidated component).
- `src/MasterManagement.tsx` — master catalog and record navigation.
- `src/MISReports.tsx` — school-scoped MIS summaries and CSV exports.
- `src/ParentQueries.tsx` — parent query workflow.
- `src/GovernmentResources.tsx` and `src/GovernmentSites.tsx` — government portal resources and directory.
- `src/premium-ui.css` and `src/style.css` — existing global design system and styles.
- `src/PwaInstallPrompt.tsx`, `public/manifest.webmanifest`, `public/sw.js` — PWA foundation.
- `scripts/verify-erp-foundation.mjs` — build-time foundation checks.
- `supabase/migrations/` — existing schema/security/workflow migrations.

Current package scripts are `dev`, `build`, `preview`, and `check:erp`. Build runs foundation checks, TypeScript project build and Vite build. No dedicated unit, component, browser E2E or integration test runner is configured in package.json.

## 3. Existing navigation inventory

The application currently exposes these 33 navigation entries: Dashboard, Master Management, Admissions, Students, Parents, Fees, Accounts, Attendance, Academics, Examinations, Timetable, HR & Payroll, Employee Attendance, Leave Management, Branches, Certificates, Hostel Blocks, Hostel Rooms, Hostel Allocation, Student Documents, Transport, Library, Inventory, Vendor GST & TDS, Homework, PTM, Parent Query, Parent Portal, Student Portal, AI Automation, MIS Reports, Government Sites, Settings.

This is an existing feature surface, not proof that every listed module has complete CRUD, permissions, reports and acceptance coverage. The requested prompt additionally describes many submodules that are not all independently represented in navigation today. Only routes/features backed by real implementations should be surfaced as working links.

## 4. Database and tenant architecture

Live Supabase schema audit:

- 64 public tables; all 64 have RLS enabled.
- 113 public RLS policies across 62 tables.
- `document_number_counters` and `public_admission_rate_limits` intentionally have no direct policies; they are internal helper/rate-limit tables and should not be opened to clients.
- 41 public-schema functions.
- Core tenant entities include organizations, schools, branches, memberships, academic sessions, students, parents/guardians, fees, attendance, academics, HR/payroll, accounts, library, transport, inventory, certificates, documents and audit logs.
- The schema already contains many of the logical entities requested by the prompt. Reuse existing tables and relationships; do not create duplicate proposed tables without a gap analysis.
- Storage currently has one private bucket, `student-documents`, with a 10 MiB file limit and PDF/JPEG/PNG/WebP MIME allowlist. Staff/government/certificate document storage requirements need a bucket/policy inventory and explicit design before extending.
- No database schema changes were made during this audit.

## 5. Security and performance findings

Security advisor findings at audit time:

- INFO: RLS enabled with no policy on the two internal helper tables above (expected; do not add broad policies).
- WARN: anonymous execution of SECURITY DEFINER `track_online_admission` and `verify_student_id_card`. These are designed token-based public lookup endpoints; keep only if their token validation and returned fields remain appropriately constrained.
- WARN: authenticated execution of SECURITY DEFINER `promote_student` and `respond_to_ptm`. These require contract review and school/guardian authorization tests; do not blindly revoke or broaden.
- WARN: Supabase leaked-password protection is disabled. This is a dashboard-level setting and requires an authorized administrator to enable.
- Performance advisor: one RLS initplan warning for `student_documents_select_scoped`; 75 unused-index notices (informational; do not delete without workload analysis); one duplicate-index warning for `school_lookup_masters_lookup_idx` and `school_lookup_masters_scope_idx`. Index changes require usage/constraint review before migration.

## 6. UI/UX baseline

- A premium UI stylesheet and modern sidebar/topbar styles already exist; this is an enhancement pass, not a blank redesign.
- The application shell and operational module source are highly consolidated. Future work should extract reusable components incrementally with regression coverage rather than rewrite the entire shell in one step.
- The current UI uses a mixture of icon glyphs and existing styles; standardizing Lucide icons and accessible keyboard/mobile navigation is a follow-up task.
- No browser-driven visual/responsive audit was completed in this environment.

## 7. Production deployment baseline

- Latest production deployment at audit time: `dpl_9oMXfpmCYgbGMrhMwQfGXr2K6v5S`.
- State: READY; target: production.
- Commit: `d4a3da9636f9a079c5f1c1e84c418841222641c5`.
- Existing production aliases include `https://smart-school-erp-parthsamarwal-4191.vercel.app`.
- READY confirms Vercel build/deployment readiness only. It does not certify module CRUD, role authorization, responsive behavior or real-user E2E workflows.

## 8. Existing live-data baseline and known acceptance gaps

The latest documented Demo Public School baseline records 1 student, 1 parent, 1 employee, 4 fee invoices (3 paid, 1 pending; ₹4,325 outstanding), 1 attendance record, 0 exam marks, 1 admitted enquiry, and 0 PTM meetings. Treat these as live operational records; do not replace them with demo fixtures.

Acceptance gaps documented before this audit include parent/student/teacher/HR browser login and data visibility; enquiry-to-student UI workflow; fee structure-to-payment/receipt; marks-to-report-card; payroll-to-payslip; PTM response; cross-school negative tests; PWA install/offline/device tests; full module CRUD/validation/permission/reporting; backup/restore; and document-number trigger integration tests.

## 9. Phased implementation plan

1. **Audit and inventory** — completed for repository identity, source inventory, navigation inventory, public schema/RLS counts, storage bucket baseline, advisor findings and production deployment baseline. Detailed route-by-route and form-by-form acceptance inventory remains open.
2. **Global shell and design system** — audit current shell, then improve navigation/search/responsive accessibility without breaking existing route state.
3. **Reusable components** — incrementally extract tested forms, tables, filters, badges, uploaders, empty/loading states and dialogs.
4. **Master management** — map each requested master to an existing table/module; implement only genuine gaps.
5. **Core modules** — complete and test admissions, students, parents, academics, attendance, exams, fees, HR and payroll workflows.
6. **Certificates** — audit existing certificate schema/UI; complete type/template/approval/numbering/print/verification workflows.
7. **Government & board** — retain official/manual tracking distinction; implement only authorized APIs and secure records.
8. **Other operations** — library, transport, hostel, inventory, purchase, communications, PTM and reports.
9. **Security and QA** — add automated checks, role and tenant isolation tests, upload validation, regression and responsive/browser tests.
10. **Production release** — review migrations, require approval for risky production schema changes, build, deploy and verify critical routes and workflows.

## 10. Rules for subsequent implementation

- Preserve all existing records, IDs, relationships, route contracts and functioning workflows.
- Do not create duplicate schema entities just because the specification lists a proposed name.
- Do not introduce dummy statistics or claim integrations without working authorized credentials/APIs.
- Do not expose service-role keys or secrets to the browser.
- Do not mark a module complete until persistence, validation, authorization, workflow, reporting, responsive behavior and applicable tests pass.
- Any production migration with destructive or material data impact requires explicit user approval first.
