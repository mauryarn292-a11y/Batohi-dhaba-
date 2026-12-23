# ROYAL TABLE Security Specification (Phase 0 TDD)

## Data Invariants
1. **Identity & Roles**: A newly registered user can ONLY create their own `/users/{uid}` document with `role == 'customer'`. Role escalation to `'admin'` is forbidden from the client.
2. **Admin Verification**: Admin privileges are granted ONLY when `request.auth.token.email_verified == true` AND either `/admins/{uid}` exists or `request.auth.token.email == 'rnmaurya669@gmail.com'`.
3. **PII Isolation**: `/users/{uid}`, `/users/{uid}/addresses/{id}`, and `/orders/{id}` are readable strictly by the owning user or a verified admin.
4. **Catalog Protection**: `/products`, `/categories`, `/coupons`, and `/settings` are writable strictly by verified admins.
5. **Order Ownership & State**: Orders MUST carry `userId == request.auth.uid`, start with `status == 'Pending'` and `paymentStatus == 'Unpaid'`, contain `1..50` line items, and non-admins can ONLY transition `Pending -> Cancelled`.
6. **Terminal State Lock**: Orders in `'Delivered'`, `'Rejected'`, or `'Cancelled'` cannot be modified by non-admins.
7. **Temporal & Structural Integrity**: `createdAt` and `updatedAt` must match `request.time`; all IDs match `^[a-zA-Z0-9_\-]+$`; all string fields have strict `.size()` limits; shadow fields are rejected via `hasOnly()`.

## Dirty Dozen Adversarial Payloads (all MUST be denied)
1. **Role Self-Escalation**: `POST /users/{uid}` with `{ role: "admin" }`.
2. **Shadow Field Injection**: `PATCH /users/{uid}` adding `{ isVerified: true }`.
3. **Cross-User Profile Read**: Customer A calling `GET /users/{customerB}`.
4. **Cross-User Order List**: Customer A listing `/orders` without `where('userId', '==', A)`.
5. **Unverified Admin Email Spoof**: Token `{ email: "rnmaurya669@gmail.com", email_verified: false }` writing `/products/x`.
6. **Fake Payment Success on Order Create**: `POST /orders/o1` with `{ paymentStatus: "Paid", status: "Delivered" }`.
7. **Negative Price / Total Manipulation**: `POST /orders/o2` with `{ grandTotal: -100, discountAmount: 99999 }`.
8. **Customer Status Skip**: Customer updating own order from `'Pending'` to `'Delivered'`.
9. **Oversized Product Array**: `POST /orders/o3` with `items.size() == 100`.
10. **ID Poisoning**: Creating `/products/` with 500-char junk ID containing `/$`.
11. **Non-Admin Coupon Creation**: Customer creating `/coupons/FREE100`.
12. **Client Timestamp Forgery**: `POST /reviews/r1` with `createdAt: "2020-01-01T00:00:00Z"`.
