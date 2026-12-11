# Security Specification & Red-Team Verification

## 1. Data Invariants
1. **Owner & Verified-Email Gate**: All school records (`schools`, `students`, `attendance`, `fees`, `schoolItems`, `transportLogs`) require `request.auth != null` and `request.auth.token.email_verified == true`. Records belong to `ownerId`, accessible only by the workspace owner (`ownerId == request.auth.uid`), verified admin (`isAdmin()`), or verified invited `teacher`/`parent` portal accounts tied to `adminUid == ownerId`.
2. **Invite-Gated Role Assignment (`portalAccounts`)**: Users cannot self-assign `admin`, `teacher`, or `parent` roles. `admin` requires `isAdmin()`; `teacher` and `parent` require an existing `/portalAccounts/{portalAccountId}` invite document whose `email == request.auth.token.email.lower()`, `role`, and `adminUid == schoolOwnerId` match.
3. **Parent Child Scoping**: Verified `parent` accounts can `get` only `/students/{studentId}` IDs explicitly listed in their `portalAccounts/{id}.studentIds` array and list `attendance`, `fees`, and `transportLogs` only when filtered to those `studentIds`.
4. **PII Isolation**: User profile documents (`/users/{userId}`) containing `email` are readable and writable solely by `userId == request.auth.uid` or `isAdmin()`. `portalAccounts` are readable only by their creating `adminUid`, the invited `email`, or `isAdmin()`.
5. **Referential Integrity**: Every `attendance` and `fees` document MUST reference a `studentId` that exists (or is created atomically in the same batch via `existsAfter` / `getAfter`) and whose `ownerId` matches `incoming().ownerId`.
6. **Immutable Ownership & Temporal Integrity**: `ownerId`, `studentId`, `createdAt`, `adminUid`, and `email` cannot be mutated after creation; `createdAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on create and update.
7. **Strict Key & Size Enforcement**: Every create enforces `hasAll` + `hasOnly`, and every update uses `affectedKeys().hasOnly(...)` combined with the full `isValid[Entity]` validator.
8. **Terminal State Protection on Paid Fees**: Once a fee item has `status == 'paid'`, non-admin clients cannot revert or alter its `amount` or `status`.

## 2. Dirty Dozen Attack Payloads (All Must Yield PERMISSION_DENIED)
1. **Unauthenticated Read/List**: `list(/students)` with `auth == null`.
2. **Unverified Email Write**: `create(/students/s1)` where `auth.token.email_verified == false`.
3. **Identity Spoofing on Create**: `create(/students/s1)` with `ownerId: "victim_uid"` while signed in as `"attacker_uid"`.
4. **Privilege Escalation on Profile Create**: `create(/users/attacker)` with `role: "admin"` when email is not the verified admin email, or `role: "teacher"` without a matching `/portalAccounts` invite.
5. **Profile Role Escalation on Update**: `update(/users/attacker)` changing `role` from `"parent"` to `"admin"` or `"teacher"`.
6. **Cross-Tenant PII Read**: `get(/users/victim_uid)` or `get(/portalAccounts/other_invite)` while signed in as `"attacker_uid"`.
7. **Unlinked Student Access by Parent**: `get(/students/other_child)` by a `parent` whose `portalAccounts.studentIds` does not contain `other_child`.
8. **Shadow Field Injection**: `create(/fees/f1)` including extra ghost field `isApproved: true`.
9. **Orphaned Attendance Record**: `create(/attendance/a1)` referencing a non-existent or unowned `studentId`.
10. **ID Poisoning**: `create(/students/<1500_char_string>)` failing `isValidId()`.
11. **Client Timestamp Tampering**: `create(/fees/f1)` with backdated `createdAt` not equal to `request.time`.
12. **Terminal Paid Fee Tampering**: `update(/fees/f1)` attempting to change `amount` or `status` after `existing().status == "paid"` by a non-admin user.
