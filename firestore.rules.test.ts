/**
 * Real Firestore rules tests. Start a LOCAL emulator first (see PRODUCTION-FIXES.md).
 * The demo project ID prevents touching production Firebase.
 */
import { test } from 'node:test';
import fs from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

test('Firestore browser permissions: public catalog, private PII, role separation, server-only writes', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST,
}, async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST!;
  if (!/^(localhost|127\.0\.0\.1):\d+$/.test(host)) throw new Error('Only a local Firestore emulator is permitted.');
  const env = await initializeTestEnvironment({ projectId: 'demo-red-desert-safari', firestore: {
    host: host.split(':')[0], port: Number(host.split(':')[1]), rules: fs.readFileSync('firestore.rules', 'utf8'),
  } });
  try {
    await env.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore();
      for (const [p, data] of [
        ['gallery/public', { isPublished: true }], ['gallery/draft', { isPublished: false }],
        ['reviews/approved', { status: 'approved' }], ['reviews/pending', { status: 'pending' }],
        ['bookings/example', { customerName: 'Test' }], ['scratch_claims/example', { visitorKey: 'test' }],
        ['admins/super', { role: 'super_admin', email: 'super@example.com', isActive: true }],
        ['admins/offer', { role: 'offer_admin', email: 'offer@example.com', isActive: true }],
        ['admins/disabled', { role: 'super_admin', email: 'disabled@example.com', isActive: false }],
        ['support_conversations/chat', { ownerUid: 'owner' }],
        ['server_state/store', { revision: 'secret' }], ['admin_activity_logs/item', { action: 'test' }],
      ] as const) await setDoc(doc(db, p), data);
    });
    const anon = env.unauthenticatedContext().firestore();
    const visitor = env.authenticatedContext('visitor', { email_verified: true }).firestore();
    const owner = env.authenticatedContext('owner').firestore();
    const superAdmin = env.authenticatedContext('super', { email_verified: true }).firestore();
    const offerAdmin = env.authenticatedContext('offer', { email_verified: true }).firestore();
    const disabled = env.authenticatedContext('disabled', { email_verified: true }).firestore();
    await assertSucceeds(getDoc(doc(anon, 'gallery/public')));
    await assertFails(getDoc(doc(anon, 'gallery/draft')));
    await assertSucceeds(getDoc(doc(anon, 'reviews/approved')));
    await assertFails(getDoc(doc(anon, 'reviews/pending')));
    await assertFails(getDoc(doc(anon, 'bookings/example')));
    await assertFails(getDoc(doc(anon, 'scratch_claims/example')));
    await assertFails(setDoc(doc(visitor, 'admins/visitor'), { role: 'super_admin', isActive: true }));
    await assertSucceeds(getDoc(doc(owner, 'support_conversations/chat')));
    await assertFails(getDoc(doc(visitor, 'support_conversations/chat')));
    await assertSucceeds(getDoc(doc(superAdmin, 'bookings/example')));
    await assertFails(getDoc(doc(offerAdmin, 'bookings/example')));
    await assertFails(getDoc(doc(disabled, 'bookings/example')));
    await assertFails(setDoc(doc(superAdmin, 'bookings/example'), { customerName: 'No direct writes' }));
    await assertFails(setDoc(doc(superAdmin, 'admin_activity_logs/item'), { action: 'overwrite' }));
    await assertFails(getDoc(doc(superAdmin, 'server_state/store')));
  } finally { await env.cleanup(); }
});
