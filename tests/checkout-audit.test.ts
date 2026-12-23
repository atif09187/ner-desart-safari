import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateBookingPrice } from '../src/utils/pricing-engine.ts';
import { SAFARI_PACKAGES } from '../src/config/package-data.ts';

const pkg = SAFARI_PACKAGES.find(p => p.slug === 'evening-safari') ?? SAFARI_PACKAGES[0];
const offer = { id: 'audit', status: 'active', isActive: true, packageId: pkg.id,
  couponCode: 'AUDIT20', offerType: 'fixed_amount', discountScope: 'single_guest',
  fixedDiscountAed: 20, discountValue: 20 };
function price(code: string, change: Record<string, unknown> = {}, selected = 'audit') {
  return calculateBookingPrice({ pkg, adults: 2, children: 0, couponCode: code,
    selectedOfferId: selected, offers: [{ ...offer, ...change }] } as unknown as Parameters<typeof calculateBookingPrice>[0]);
}
const base = calculateBookingPrice({ pkg, adults: 2, children: 0, offers: [] });
test('trim and normalize, deduct once for two guests', () => {
  const result = price(' audit20 ');
  assert.equal(result.couponStatus,'applied');
  assert.equal(result.finalTotalAed,base.finalTotalAed - 20);
});
test('a selected ID cannot substitute for a required code', () => {
  assert.equal(price('').finalTotalAed,base.finalTotalAed);
  assert.equal(price('WRONG').finalTotalAed,base.finalTotalAed);
});
for (const [label, patch] of Object.entries({
  disabled: { isActive:false }, paused: {status:'paused'}, expired: {endAt:'2020-01-01T00:00:00Z'},
  future: {startAt:'2099-01-01T00:00:00Z'}, capped: {maxTotalUses:1,currentUses:1},
  excluded: {excludedPackageIds:[pkg.id]}, unpublished: {isPublished:false}
})) test(label, () => {
  const result = price('AUDIT20',patch);
  assert.equal(result.couponStatus,'invalid');
  assert.equal(result.finalTotalAed,base.finalTotalAed);
});
test('one guest cap and no stacking', () => {
  const result = price('AUDIT20',{ fixedDiscountAed:999999, discountValue:999999 });
  assert.ok(result.finalTotalAed >= base.finalTotalAed / 2);
  const stacked = calculateBookingPrice({pkg,adults:2,children:0,couponCode:'AUDIT20',
    offers:[offer,{...offer,id:'auto',autoApply:true,couponCode:''}]} as unknown as Parameters<typeof calculateBookingPrice>[0]);
  assert.equal(stacked.finalTotalAed,base.finalTotalAed - 20);
});
