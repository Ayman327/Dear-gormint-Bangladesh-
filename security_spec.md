# Dear Gormint BD — Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every unmatched path under `/databases/{database}/documents` is denied for all reads and writes.
2. **Public Civic Map without PII**: `/potholes/{potholeId}` and `/incidents/{incidentId}` store zero PII (no emails, phone numbers, or addresses) and require `isPublic == true`. Public `list` queries are enforced via `resource.data.isPublic == true`.
3. **Private Ride History Isolation**: `/rides/{rideId}` is strictly scoped to `resource.data.ownerId == request.auth.uid` for both `get` and `list`.
4. **Verified Identity & Immutability**: All creates require `request.auth != null && request.auth.token.email_verified == true`, exact UID binding (`reporterId == request.auth.uid` or `ownerId == request.auth.uid`), server-timestamp integrity (`createdAt == request.time`, `updatedAt == request.time`), and `isValidId()` path hardening.
5. **Action-Based Updates & Terminal Locking**: Pothole updates are restricted to explicit actions (`confirmStillThere`, `markFixed`, or creator notes/severity edit) via `affectedKeys().hasOnly(...)` wrapped by `isValidPothole(incoming())`, and locked once `existing().status == 'fixed'` (except verified admin).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Pothole Create**: Includes `isVerified: true` alongside required fields. Expected: `PERMISSION_DENIED`.
2. **Identity Spoofing on Pothole Create**: Sets `reporterId` to another user's UID. Expected: `PERMISSION_DENIED`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` creates a pothole. Expected: `PERMISSION_DENIED`.
4. **Coordinates Out of Bangladesh Bounds**: Sets `lat: 51.5, lng: -0.1` (London) on a Bangladesh pothole. Expected: `PERMISSION_DENIED`.
5. **Backdated Timestamp Forgery**: Sets `createdAt` to a client-supplied past timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
6. **ID Poisoning**: Attempts to create `/potholes/../../evil$id!` with invalid characters or length > 128. Expected: `PERMISSION_DENIED`.
7. **Terminal State Bypass**: Attempts to update a pothole whose `existing().status == 'fixed'`. Expected: `PERMISSION_DENIED`.
8. **Counter Jump / Value Poisoning**: Attempts to jump `stillThereVotes` by +500 in a single update instead of +1. Expected: `PERMISSION_DENIED`.
9. **Immutable Field Tampering**: Attempts to change `reporterId` or `createdAt` during an update. Expected: `PERMISSION_DENIED`.
10. **Cross-User Ride Read**: User B tries to `get` or `list` User A's `/rides/{rideId}`. Expected: `PERMISSION_DENIED`.
11. **Oversized Notes DoS**: Sends a 2,000-character string in `notes` (limit 400). Expected: `PERMISSION_DENIED`.
12. **Admin Email Spoof**: Sets `email: 'aymantwo1198913@gmail.com'` with `email_verified: false` to edit another user's fixed pothole. Expected: `PERMISSION_DENIED`.
