# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Admin Authority**: Only the verified bootstrapped admin (`freebuysite@gmail.com` with `email_verified == true`) or a user registered in `/admins/{uid}` with verified email may write to `/settings/site`, create/update/delete `/projects/{projectId}`, or read/update/delete `/inquiries/{inquiryId}`.
2. **Site Settings Integrity**: `/settings/site` must validate `whatsappUrl` matches `^https://(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)/.+$`, enforce strict field keys, and require `updatedAt == request.time`.
3. **Portfolio Project Integrity**: Every `/projects/{projectId}` must pass `isValidProject()`, enforce `authorId == request.auth.uid` on create, keep `authorId` and `createdAt` immutable on update, cap `techStack.size() <= 8` with string type check, and restrict `list` queries to `resource.data.isPublished == true || isAdmin()`.
4. **PII Isolation**: `/inquiries/{inquiryId}` contains client contact PII (`contactInfo`, `clientName`). `get` and `list` are restricted strictly to `isAdmin()` or the owning `senderId == request.auth.uid`, never blanket `isSignedIn()`.
5. **Path ID Hardening**: All single-document operations (`get`, `create`, `update`, `delete`) validate `isValidId(id)` (`^[a-zA-Z0-9_\-]+$` and `<= 128` chars).

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Settings Hijack**: `update /settings/site` with `whatsappUrl: "https://evil.com"` and `auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: `create /projects/p1` with `auth.token.email == "freebuysite@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Project Create**: `create /projects/p1` as admin including `{ ..., isVerifiedOverride: true }` -> `PERMISSION_DENIED`.
4. **Author UID Spoofing**: `create /projects/p1` with `authorId: "other-uid"` -> `PERMISSION_DENIED`.
5. **CreatedAt Backdating**: `create /projects/p1` with client-supplied past timestamp `createdAt` -> `PERMISSION_DENIED`.
6. **Immutable Field Mutation**: `update /projects/p1` changing `authorId` or `createdAt` -> `PERMISSION_DENIED`.
7. **Malicious WhatsApp Redirect URL**: `update /settings/site` with `whatsappUrl: "javascript:alert(1)"` -> `PERMISSION_DENIED`.
8. **Resource Poisoning via Oversized ID**: `create /projects/<1500-char-id>` -> `PERMISSION_DENIED`.
9. **Unbounded Array Bomb**: `create /projects/p1` with `techStack` of 25 elements -> `PERMISSION_DENIED`.
10. **PII Scraping on Inquiries**: Non-admin authenticated user attempts `list /inquiries` without `senderId == uid` filter -> `PERMISSION_DENIED`.
11. **Unpublished Draft Leak**: Anonymous user attempts `get /projects/draft1` where `isPublished == false` -> `PERMISSION_DENIED`.
12. **Self-Assigned Admin Escalation**: Non-admin user attempts `create /admins/{uid}` -> `PERMISSION_DENIED`.
