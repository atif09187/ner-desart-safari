import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Firestore, Transaction } from 'firebase-admin/firestore';
import { commitFirestoreOps, FirestoreStoreConflictError } from '../src/server/firestore-store.ts';
import { getConfirmedBooking } from '../src/lib/booking-receipt.ts';
import { readJsonSafe } from '../src/lib/safe-json.ts';
import { findScratchCouponInFirestore, redeemScratchCouponInFirestore } from '../src/server/firestore-scratch.ts';

// A deterministic in-memory transaction double: writes are staged, and only committed
// when the callback succeeds. Reads after writes intentionally fail, like Firestore.
class MemoryFirestore {
  data = new Map<string, any>();
  collection(path: string) {
    const self = this;
    const query = (filters: Array<[string, any]> = [], limitCount = Infinity): any => ({
      where(field: string, _op: string, value: any) { return query([...filters, [field, value]], limitCount); },
      limit(count: number) { return query(filters, count); },
      doc(id: string) { return { path: path + '/' + id, id, get: async () => self.snapshot(path + '/' + id) }; },
      async get() { return self.querySnapshot(path, filters, limitCount); },
    });
    return query();
  }
  snapshot(path: string) {
    return { id: path.split('/').pop(), exists: this.data.has(path), data: () => this.data.get(path), ref: { path } };
  }
  querySnapshot(path: string, filters: Array<[string, any]>, limitCount: number) {
    const docs = [...this.data.keys()].filter(k => k.startsWith(path + '/') && k.split('/').length === path.split('/').length + 1)
      .filter(k => filters.every(([field, value]) => this.data.get(k)[field] === value)).slice(0, limitCount).map(k => this.snapshot(k));
    return { docs, empty: docs.length === 0, size: docs.length };
  }
  async runTransaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    const writes: (() => void)[] = [];
    const tx = {
      get: async (ref: any) => { assert.equal(writes.length, 0, 'all reads before writes'); return ref.path ? this.snapshot(ref.path) : ref.get(); },
      set: (ref: any, value: any) => { writes.push(() => this.data.set(ref.path, structuredClone(value))); },
      update: (ref: any, value: any) => { writes.push(() => this.data.set(ref.path, { ...this.data.get(ref.path), ...structuredClone(value) })); },
      create: (ref: any, value: any) => { writes.push(() => this.data.set(ref.path, structuredClone(value))); },
      delete: (ref: any) => { writes.push(() => this.data.delete(ref.path)); },
    } as unknown as Transaction;
    const result = await fn(tx);
    for (const write of writes) write();
    return result;
  }
  asDb() { return this as unknown as Firestore; }
}

function scratchDb() {
  const db = new MemoryFirestore();
  db.data.set('scratch_rewards/reward', { id: 'reward', title: 'AED 20 off', badge: 'Gift', couponCode: 'GIFT20', discountAed: 20, currentUses: 0, maxTotalUses: 5, isActive: true, eligiblePackageIds: [], weight: 1 });
  db.data.set('scratch_claims/claim', { id: 'claim', visitorKey: 'visitor-12345', rewardId: 'reward', title: 'AED 20 off', badge: 'Gift', baseCouponCode: 'GIFT20', uniqueCode: 'GIFT20-0123456789ABCDEF', discountAed: 20, eligiblePackageIds: [], status: 'active', expiresAt: new Date(Date.now() + 60000).toISOString(), revealedAt: new Date().toISOString() });
  return db;
}
const redeemParams = {
  rewardId: 'reward', claimId: 'claim', visitorKey: 'visitor-12345', expectedRewardDiscountAed: 20,
  couponCode: 'GIFT20-0123456789ABCDEF', bookingReference: 'DXB-TEST-123', customerIdentifier: '971500000000', customerEmail: null,
  packageId: 'pkg-evening-safari', travelDate: '2099-01-01', adults: 1, children: 0, originalAmountAed: 100,
  discountAmountAed: 20, finalAmountAed: 80,
};

test('HTTP success or an HTML error page is not a booking receipt', async () => {
  assert.equal((await readJsonSafe(new Response('<html>error</html>'))).isJson, false);
  assert.equal(getConfirmedBooking({ ok: true }), null);
  assert.equal(getConfirmedBooking({ booking: { id: 'x' } }), null);
  assert.equal(getConfirmedBooking({ booking: { id: 'x', bookingReference: 'DXB', finalAmountAed: -1, originalAmountAed: 100, promoDiscountAed: 20, selectedAddOns: [] } }), null);
  assert.equal(getConfirmedBooking({ booking: { id: 'x', bookingReference: 'DXB', finalAmountAed: 80, originalAmountAed: 100, promoDiscountAed: 20, selectedAddOns: [] } })?.bookingReference, 'DXB');
});

test('conflicting server instances cannot overwrite a newer store revision', async () => {
  const db = new MemoryFirestore();
  const ops = [{ path: 'bookings', upserts: [{ id: 'one', data: { amount: 100 } }], deletes: [] }];
  const revision = await commitFirestoreOps(db.asDb(), ops, null);
  assert.ok(revision);
  await assert.rejects(commitFirestoreOps(db.asDb(), [{ ...ops[0], upserts: [{ id: 'two', data: { amount: 1 } }] }], null), FirestoreStoreConflictError);
  assert.equal(db.data.has('bookings/two'), false);
  assert.equal(db.data.get('server_state/store').revision, revision);
});

test('scratch claim belongs to its visitor; base code alone is not a reward', async () => {
  const db = scratchDb();
  assert.equal((await findScratchCouponInFirestore(db.asDb(), redeemParams.couponCode, 'other-visitor')).reward, null);
  assert.equal((await findScratchCouponInFirestore(db.asDb(), 'GIFT20', 'other-visitor')).reward, null);
  assert.equal((await findScratchCouponInFirestore(db.asDb(), redeemParams.couponCode, redeemParams.visitorKey)).reward?.id, 'reward');
});
test('booking, payment and scratch redemption share one atomic commit', async () => {
  const db = scratchDb();
  const ops = [{ path: 'bookings', upserts: [{ id: 'booking', data: { total: 80 } }], deletes: [] }, { path: 'payment_records', upserts: [{ id: 'payment', data: { total: 80 } }], deletes: [] }];
  await assert.rejects(commitFirestoreOps(db.asDb(), ops, null, async tx => {
    await redeemScratchCouponInFirestore(db.asDb(), redeemParams, tx);
    throw new Error('simulated failure');
  }));
  assert.equal(db.data.has('bookings/booking'), false);
  assert.equal(db.data.get('scratch_claims/claim').status, 'active');
  assert.equal(db.data.get('scratch_rewards/reward').currentUses, 0);
  const revision = await commitFirestoreOps(db.asDb(), ops, null, async tx => {
    await redeemScratchCouponInFirestore(db.asDb(), redeemParams, tx);
  });
  assert.equal(db.data.get('bookings/booking').total, 80);
  assert.equal(db.data.get('payment_records/payment').total, 80);
  assert.equal(db.data.get('scratch_claims/claim').status, 'redeemed');
  assert.equal(db.data.get('scratch_rewards/reward').currentUses, 1);
  await assert.rejects(commitFirestoreOps(db.asDb(), ops, revision, async tx => {
    await redeemScratchCouponInFirestore(db.asDb(), redeemParams, tx);
  }));
  assert.equal(db.data.get('scratch_rewards/reward').currentUses, 1);
});
