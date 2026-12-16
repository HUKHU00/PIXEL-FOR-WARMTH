# Security Specification — Pixel for Warmth

## 1. Data Invariants
1. A `PixelSponsorship` document at `/pixels/{pixelId}` must have a document ID matching `p_<pixelIndex>` where `pixelIndex` is an integer between `0` and `399`.
2. Every pixel write requires a verified signed-in user (`request.auth != null && request.auth.token.email_verified == true`) and `ownerUid == request.auth.uid`.
3. Tier pricing is strictly enforced: `'standard'` must have `amountCents == 200` and `link == ''`; `'vip'` must have `amountCents == 900` and `link` empty or matching `^https?://[^\s]+$`.
4. `sponsorName` is 1..40 chars, `message` is 1..80 chars, `link` is <= 200 chars, `isPublic` must be `true`.
5. Server timestamps (`request.time`) are required for `createdAt` on create and `updatedAt` on update; `pixelIndex`, `tier`, `amountCents`, `ownerUid`, `isPublic`, and `createdAt` are immutable after creation.
6. Only the pixel's original owner (editing `sponsorName`, `message`, or `link` for VIP) or a verified admin can update; only a verified admin can delete.
7. Public reads (`get` and `list`) only expose records where `resource.data.isPublic == true`, and no PII (`email`, `phone`, `address`) is stored in `/pixels`.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated Create**: Anonymous client attempts `setDoc(/pixels/p_47, validPayload)` -> `PERMISSION_DENIED`.
2. **Unverified Email Create**: Signed-in user with `email_verified: false` attempts create -> `PERMISSION_DENIED`.
3. **Identity Spoofing**: User A sends `ownerUid: "user_B_uid"` on create -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: User adds `isAdmin: true` or `verifiedBadge: true` to create payload -> `PERMISSION_DENIED` (`hasOnly` rejects).
5. **Price Tampering (VIP for $2)**: User sends `tier: "vip", amountCents: 200` -> `PERMISSION_DENIED`.
6. **Standard Tier Link Injection**: User sends `tier: "standard", amountCents: 200, link: "https://spam.test"` -> `PERMISSION_DENIED`.
7. **Resource Exhaustion / Giant String**: User sends `message` of 5,000 characters -> `PERMISSION_DENIED`.
8. **ID Poisoning**: User attempts `setDoc(/pixels/invalid_doc_id_$$$, ...)` or mismatched `pixelId` vs `pixelIndex` -> `PERMISSION_DENIED`.
9. **Out-of-Bounds Pixel Index**: User sends `pixelIndex: 999` or `-1` -> `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: User sends `createdAt: Timestamp(1999-01-01)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
11. **Hijacking Another User's Pixel Update**: User B attempts `updateDoc(/pixels/p_47, { message: "hacked" })` -> `PERMISSION_DENIED`.
12. **Immutable Field Mutation**: Owner attempts to update `tier` from `'standard'` to `'vip'` or mutate `createdAt`/`ownerUid` -> `PERMISSION_DENIED`.
