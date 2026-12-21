# CivicConnect REST API Documentation

Base URL: `http://localhost:5000/api`

All responses use a standardized JSON envelope:
```json
{ "success": true, "message": "...", "data": {} }
```
Protected routes require:
```http
Authorization: Bearer <jwt_token>
```

---

## Health & Metadata
- `GET /health` — Server status and active DB dialect (`sqlite` or `postgres`).
- `GET /meta/categories` — List all 7 municipal complaint categories with base SLA hours.
- `GET /meta/departments` — List all municipal departments.
- `GET /meta/business-categories` — List distinct active business categories.

---

## Authentication (`/api/auth`)
- `POST /auth/register` — Register a new `citizen` or `business_owner` account.
  - Body: `{ full_name, email, password, phone?, role? }`
- `POST /auth/login` — Authenticate and receive `{ token, user }`.
- `GET /auth/profile` — *(Auth)* Get current user profile and role-specific summary stats.
- `PUT /auth/profile` — *(Auth)* Update `full_name` and `phone`.
- `PATCH /auth/password` — *(Auth)* Change password with `{ current_password, new_password }`.
- `GET /auth/public-stats` — Public platform statistics for the landing page.

---

## Complaints (`/api/complaints`) — *(Auth required)*
- `POST /complaints` — *(Citizen/Admin, multipart/form-data)* Create a complaint with up to 5 image files (`images`). Includes automatic geospatial/lexical duplicate detection returning an optional `warning` object.
- `GET /complaints` — List complaints with query params: `scope` (`mine`), `status`, `category_id`, `priority`, `department_id`, `search`, `date_from`, `date_to`, `sort` (`newest|oldest|priority|sla`), `page`, `limit`. Non-admins are strictly scoped to their own complaints.
- `GET /complaints/:id` — Retrieve full complaint details (numeric ID or tracking ID like `CC-2026-1001`), images, assignment, SLA status, feedback, and full status history timeline.
- `PATCH /complaints/:id/status` — *(Admin)* Update status (`Submitted`, `Under Review`, `Assigned`, `In Progress`, `Resolved`, `Closed`, `Rejected`). Requires `rejection_reason` when setting status to `Rejected`. Logs audit trail entry.
- `PATCH /complaints/:id/assign` — *(Admin)* Assign to a municipal department (`department_id`, optional `assigned_to`, `priority`, `sla_deadline`, `remarks`).
- `POST /complaints/:id/feedback` — *(Citizen/Admin)* Submit post-resolution feedback (`rating` 1–5, `comments`). Allowed once per resolved/closed complaint.
- `DELETE /complaints/:id` — Withdraw/delete complaint (citizens may only delete own `Submitted`/`Under Review` reports).

---

## Administration (`/api/admin`) — *(Admin only)*
- `GET /admin/dashboard` — KPIs, charts dataset, map pins, and recent complaints computed live from the DB.
- `GET /admin/analytics` — Supports `date_from`, `date_to`, `category_id`, `department_id`.
- `GET /admin/reports?format=csv` — Export filtered complaints dataset as CSV (or JSON without `format=csv`).
- `GET /admin/users` — List all users with optional `role` and `search`.
- `PATCH /admin/users/:id` — Update user `role` or `is_active` status.
- `GET /admin/departments` — List departments with assigned/resolved ticket counts.
- `POST /admin/departments` — Create department.
- `PUT /admin/departments/:id` — Update department.
- `DELETE /admin/departments/:id` — Delete department (blocked if historical assignments exist).
- `PATCH /admin/businesses/:id/status` — Moderate business listing (`Active`, `Pending`, `Suspended`).

---

## Small Businesses & Products (`/api/businesses`, `/api/products`)
- `GET /businesses` — Public directory search (`search`, `category`, `location`, `page`, `limit`). Admins can pass `includeAll=true`; owners pass `mine=true`.
- `GET /businesses/:id` — Business details and product list (increments `views_count` unless `trackView=false`).
- `POST /businesses` — *(Business Owner/Admin, multipart/form-data)* Register business profile (`image` optional).
- `PUT /businesses/:id` — *(Owner/Admin)* Update business profile.
- `DELETE /businesses/:id` — *(Owner/Admin)* Delete business profile.
- `POST /businesses/:id/products` — *(Owner/Admin)* Add product/service (`product_name`, `description`, `price`, `availability`).
- `PUT /products/:id` — *(Owner/Admin)* Update product/service.
- `DELETE /products/:id` — *(Owner/Admin)* Delete product/service.
