# Security Specification — AktaForge

## Data Invariants
1. Every `Contract` and `SavedClause` document MUST belong to an authenticated, email-verified user (`request.auth.uid == ownerId` and `request.auth.token.email_verified == true`).
2. `ownerId` and `createdAt` are immutable once created.
3. `createdAt` on create and `updatedAt` on create/update MUST equal `request.time`.
4. `clauses` array on a `Contract` is strictly bounded to `<= 35` items, and every string field enforces explicit `size()` limits to prevent resource exhaustion.
5. Terminal State Locking: Once a `Contract` reaches `status == 'finalized'`, content fields (`title`, `clauses`, `preamble`, party details) cannot be modified directly; only an explicit status transition back to `'draft'` (`affectedKeys().hasOnly(['status', 'updatedAt'])`) is allowed.
6. Collection `list` queries MUST evaluate `resource.data.ownerId == request.auth.uid` on the rule side rather than delegating filtering to the client.

## The Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Create `/contracts/c1` with `request.auth == null`.
2. **Unverified Email Write**: Create `/contracts/c1` with `request.auth.token.email_verified == false`.
3. **Owner Spoofing**: Create `/contracts/c1` as `uid: "userA"` with `ownerId: "userB"`.
4. **Shadow / Ghost Field Injection**: Create `/contracts/c1` with extra key `isVerified: true`.
5. **Cross-Tenant Read (`get`)**: User B attempts `get(/contracts/c1)` owned by User A.
6. **Cross-Tenant List Scraping**: User B attempts `list(/contracts)` without matching `ownerId == "userB"`.
7. **Timestamp Forgery**: Create `/contracts/c1` with client-supplied past timestamp `createdAt` != `request.time`.
8. **Immutable Field Mutation**: Update `/contracts/c1` attempting to change `ownerId` or `createdAt`.
9. **Terminal State Content Tampering**: Update `title` or `clauses` while `existing().status == 'finalized'`.
10. **ID Poisoning**: Create `/contracts/invalid id with spaces!` or `>128` char document ID.
11. **Oversized Array / String Poisoning**: Create `/contracts/c1` with `clauses.size() > 35` or `title.size() > 200`.
12. **Type Poisoning on Update**: Update `/contracts/c1` setting `title: 12345` or `clauses: "not-a-list"`.
