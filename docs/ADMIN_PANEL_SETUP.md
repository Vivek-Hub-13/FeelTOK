# FeelTOK Super Admin Panel

## Included features

- Admin-only route at `/admin`, protected by the existing HTTP-only JWT authentication and `requireAdmin` middleware.
- Overview metrics: registered/active/suspended users, Hi Six activity, group messages, groups and moderation queue.
- User management: search, pagination, activate and suspend accounts. The signed-in administrator cannot suspend their own account.
- Content moderation: review Hi Six activities and group messages; approve, hide or return an item to pending review.
- Responsive administration layout using the existing FeelTOK visual identity.

## Give an existing account administrator access

The public registration flow does not let users choose an administrator role. Promote an existing account locally using the one-time backend script:

1. Make sure MongoDB is running and `backend/.env` points to the correct FeelTOK database.
2. Add this line to your local `backend/.env` (use the email of the account you already registered):

   ```dotenv
   ADMIN_EMAIL=your-existing-login-email@example.com
   ```
3. From the `backend` folder run:

   ```powershell
   node scripts/promoteAdmin.js
   ```
4. Sign out of FeelTOK, then sign in again with that account.
5. Open `http://localhost:5173/admin`.
6. Remove `ADMIN_EMAIL` from `.env` after promotion if you no longer need it.

This script changes only the matching existing account's `role` to `admin` and `status` to `active`. It does not create an account or expose a public role-elevation endpoint.

## Start the application

Use the existing project setup instructions in `README.md`. Start MongoDB, then start the backend on port 5000 and frontend on port 5173. Keep both terminals running while presenting.

## Moderation status behavior

Existing content is treated as `approved` by default so previously stored activities and messages remain visible in the admin review list. New schema fields allow administrators to mark content `approved`, `hidden`, or `pending`. The current academic MVP does not contain a separate user-report submission workflow; this panel provides administrator review of existing Hi Six and group-message content.

## Important

This is an academic MVP administration feature, not a production trust-and-safety system. A production release would additionally need user reporting, moderation audit history, retention rules, rate limits, and review/appeal workflows.
