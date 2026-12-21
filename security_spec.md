# Firestore Security Specification

## Core Security Goals
1. **Default Deny**: All unmatched paths are denied by default (`allow read, write: if false;`).
2. **PII Isolation**: `bookings`, `customers`, `payment_records`, `contact_inquiries`, `review_verifications`, `offer_redemptions`, `scratch_rewards`, `scratch_claims`, `scratch_redemptions`, `notifications`, and `admin_activity_logs` are strictly restricted to verified admins.
3. **Public Read Surface (Non-PII Only)**:
   - `site_settings`, `promotion_settings`, `scratch_settings`: readable by storefront clients; writable only by verified admins.
   - `packages`, `gallery`, `testimonials`, `offers`, `reviews`: public `list`/`get` restricted strictly to published/active/approved documents (`isPublished == true`, `isActive == true`, `status == 'approved'`).
4. **Admin Authorization & Verification**:
   - Admin checks require `request.auth != null && request.auth.token.email_verified == true`.
   - Authorization requires an active `admins/{uid}` document (`isActive == true` and valid role in `['super_admin', 'offer_admin', 'analyst']`).
   - Only `super_admin` may create/update/delete `admins/{uid}` documents.
5. **Immutable Audit Logs**: `admin_activity_logs` allows admin `read` and `create` only; `update` and `delete` are permanently denied.
6. **Support Live Chat Scoping**: `support_conversations/{convId}` and its `messages/{msgId}` subcollection are readable/writable only by the conversation owner (`ownerUid == request.auth.uid`) or verified admins.
7. **Anti-Tampering**: Prices, coupon calculations, scratch rewards, and bookings are mutated through server-side API endpoints (`/api/*`) or verified admins—never blindly accepted from untrusted anonymous browser writes.
8. **Input & ID Validation**: Single-document reads/writes validate document ID format (`^[a-zA-Z0-9_-]{1,120}$`), allowed key sets, string lengths, URL schemes, and bounded numeric ranges.
