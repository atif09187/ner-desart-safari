/**
 * Firestore Security Rules Test Scenarios (Emulator Suite)
 * Run with: npx firebase emulators:exec --only firestore "node --test firestore.rules.test.ts"
 * Requires @firebase/rules-unit-testing installed when running locally against the emulator.
 */

export const SECURITY_RULE_TEST_CASES = [
  { name: 'unauthenticated user can read published gallery items', expect: 'ALLOW' },
  { name: 'unauthenticated user cannot read unpublished gallery items', expect: 'DENY' },
  { name: 'unauthenticated user can read approved reviews only', expect: 'ALLOW' },
  { name: 'unauthenticated user cannot read pending reviews', expect: 'DENY' },
  { name: 'unauthenticated user cannot read bookings or customers PII', expect: 'DENY' },
  { name: 'unauthenticated user cannot read scratch_rewards or scratch_claims', expect: 'DENY' },
  { name: 'unauthenticated user cannot read contact_inquiries or payment_records', expect: 'DENY' },
  { name: 'unauthenticated user cannot read review_verifications', expect: 'DENY' },
  { name: 'signed-in non-admin cannot read bookings or notifications', expect: 'DENY' },
  { name: 'signed-in unverified email cannot perform admin actions', expect: 'DENY' },
  { name: 'signed-in non-admin cannot escalate role in admins/{uid}', expect: 'DENY' },
  { name: 'signed-in owner can read their own support_conversation only', expect: 'ALLOW' },
  { name: 'signed-in user cannot read another user support_conversation', expect: 'DENY' },
  { name: 'verified admin can read and moderate bookings, offers, and reviews', expect: 'ALLOW' },
  { name: 'admin cannot update or delete immutable admin_activity_logs', expect: 'DENY' },
  { name: 'unmatched collection paths are denied by default', expect: 'DENY' },
] as const;
