# Firestore Security Specification — JSUMAHS Majia SRMS

## 1. Data Invariants
1. Default-deny catch-all (`match /{document=**} { allow read, write: if false; }`) protects every unmatched path.
2. Every authenticated write requires `request.auth != null && request.auth.token.email_verified == true`.
3. `admins/{adminId}` records can only be created/updated/deleted by an existing verified admin or the bootstrapped owner email (`abdurrahmanharbo@gmail.com` with `email_verified == true`).
4. `studentDocuments/{docId}` belongs strictly to `ownerUid == request.auth.uid`; reads (`get`/`list`) are restricted to the owner (`resource.data.ownerUid == request.auth.uid`) or verified admin (`isAdmin()`). `docType` must be one of `primary_certificate`, `ssce_certificate`, `passport`, `national_id`, `sizeBytes` <= 10 MB, and `createdAt == request.time`.
5. `auditLogs/{logId}` is append-only for authenticated users (`ownerUid == request.auth.uid`), cannot be updated or deleted by non-admins, and `list` queries are enforced via `isAdmin() || resource.data.ownerUid == request.auth.uid`.

## 2. "Dirty Dozen" Adversarial Test Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `get` / `list` on `/studentDocuments` or `/auditLogs`.
2. Unverified email user (`email_verified: false`) attempting `create` on `/studentDocuments/{docId}`.
3. Email spoofing attempt matching `abdurrahmanharbo@gmail.com` with `email_verified: false` attempting admin write.
4. Cross-user PII `get` on `/studentDocuments/doc-1` where `resource.data.ownerUid != request.auth.uid`.
5. Blank `list` query by non-admin without `where('ownerUid', '==', auth.uid)`.
6. Shadow field injection (`isVerified: true`) in `/studentDocuments` create payload (rejected by `keys().hasOnly(...)`).
7. Identity spoofing (`ownerUid: "victim_uid"`) on `/studentDocuments` or `/auditLogs` create.
8. Oversized ID poisoning (2KB junk string in `{docId}` or `studentId`) rejected by `isValidId()`.
9. Client timestamp forgery (`createdAt` != `request.time`) on `/studentDocuments` or `/auditLogs`.
10. Invalid `docType` enum (`"fake_diploma"`) or oversized `sizeBytes` (> 10485760) in `/studentDocuments`.
11. Non-admin attempting `update` or `delete` on immutable `/auditLogs/{logId}` entries.
12. Privilege escalation attempt creating `/admins/{uid}` by a standard student user.
