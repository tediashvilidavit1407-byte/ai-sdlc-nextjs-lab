# 007 — User roles, admin approval, military ID verification

## Request (Davit)

Three kinds of users:

1. **General** — an individual or an organization.
2. **Military** — registers with service details and a **photo of the military ID card**.
3. **Admin (super user)** — Davit. No account gets access without his approval.

A future civil-sector portal will share the same database, separated by data (`profiles.portal`).

## Design

| Layer                                                    | What enforces it                                                                                            |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Proxy (`src/lib/supabase/proxy.ts`)                      | guests are redirected to login from `/account`, `/admin` and module pages                                   |
| Server (`src/lib/auth/profile.ts`)                       | `requireApproved()` and `requireAdmin()`; the API returns 401 or 403                                        |
| Database (migration `20261204210000_roles_approval.sql`) | RLS with `is_admin()` and `is_approved()`; private program text lives in `program_private_translations`     |
| Storage                                                  | private bucket `military-ids` (5 MB, jpeg/png/webp); only admins can read it, through 60-second signed URLs |

- The `handle_new_user` trigger creates a `pending` profile. The role comes from sign-up metadata, and only `military` or `general` is accepted, never `admin`.
- Users cannot change their own role or status: only admins can update, and only on the role, status, reason and reviewer columns.
- An admin can be created only directly in the database, with the service role or SQL.
- Admin actions are approve, reject, suspend, reinstate and change role. Every action is written to `audit_log`.
- The ID card is checked by magic bytes, not by the file extension. If any step of sign-up fails, the uploaded file and the user are deleted.

## Verification (2026-12-05)

- RLS check with temporary users:
  - A pending user sees only their own profile, sees 0 private rows and 0 modules, and cannot approve themselves.
  - Metadata asking for `account_type: admin` still produces a `general` profile.
  - An admin approves the account, and the approved user then sees 9 private texts and 15 modules but not the audit log.
  - A guest is denied the profiles and private tables, while the public cards stay readable.
- HTTP check as a guest:
  - `/ka/admin`, `/ka/account` and module pages return 307 to login.
  - `/api/programs/*` returns 401 and `/api/admin/id-card/*` returns 403.
- Admin panel in the browser:
  - The pending military account shows up.
  - The ID card opens through a signed URL (image/png, 200).
  - "Approve" works and is recorded in the audit log.
- All test users, files and audit rows were deleted afterwards.

## Follow-ups

- E-mail notification to the admin and the user on review (e.g. Resend).
- Supabase Auth: set the minimum password length to 10 in the dashboard.
- Civil portal (`portal = 'civil'`).
