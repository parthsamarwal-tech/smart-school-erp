# Smart School ERP

Multi-school ERP foundation built with React, TypeScript, Vite and Supabase.

## Local development
1. Copy `.env.example` to `.env.local`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Run `npm install` and `npm run dev`.

## Build
`npm run build`

## Important
This repository contains the application foundation and authenticated module navigation. It is not yet a complete production ERP. Each module still requires school-scoped workflows, validations, granular RLS policies, audit events, integration tests and acceptance testing before production use. Do not store service-role keys in browser environment variables.