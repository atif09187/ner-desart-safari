import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// node --test isolates this file. The service binds its DB and file paths at import.
test('isolated offer lifecycle, authoritative booking totals and gallery permissions', async t => {
  const root = process.cwd();
  const temp = mkdtempSync(join(tmpdir(), 'safari-qa-'));
  t.after(() => { process.chdir(root); rmSync(temp, { recursive: true, force: true }); });
  process.chdir(temp);
  for (const key of Object.keys(process.env)) {
    if (/^(VITE_FIREBASE|FIREBASE|GOOGLE_|GCLOUD|VERCEL|ADMIN_|MEDIA_UPLOADS)/.test(key)) delete process.env[key];
  }
  process.env.NODE_ENV = 'test';
  process.env.ALLOW_LOCAL_JSON_STORE = 'true';
  process.env.ADMIN_PASSCODE = 'local-test-only-12345';
  const api = await import('../src/server/offers-service.ts');
  assert.equal((await api.initializePersistenceStore()).storageMode, 'local_fallback');
  const input = {title:'Test offer',discountType:'fixed_amount',discountValue:12,
    couponCode:'TESTQA12',status:'active',allowedPackageIds:['pkg-evening-safari']};
  const offer = await api.upsertOfferRecord(input);
  const guest = {packageId:'pkg-evening-safari',travelDate:'2030-10-05',adults:2,customerName:'QA only',
    customerPhone:'+12025550139',customerEmail:'qa@example.com',pickupLocation:'Test location',
    visitorKey:'v_00112233445566778899',clientRequestId:'test-order-001',couponCode:input.couponCode};
  const quote = () => api.validateOfferSelection(guest);
  assert.equal((await quote()).savingsAed,12);
  await assert.rejects(api.upsertOfferRecord(input), /assigned/);
  await api.upsertOfferRecord({...input,discountValue:18},offer.id);
  assert.equal((await quote()).savingsAed,18);
  await api.updateOfferStatusRecord(offer.id,'paused');
  assert.equal((await quote()).eligible,false);
  await assert.rejects(api.createServerBooking(guest));
  await api.updateOfferStatusRecord(offer.id,'active');
  assert.ok((await api.getPublicActiveOffers()).some(o => o.id === offer.id));
  await assert.rejects(api.createServerBooking({...guest,couponCode:'NOTREAL',offerId:offer.id}));
  await assert.rejects(api.createServerBooking({...guest,couponCode:'',offerId:offer.id}));
  await assert.rejects(api.createServerBooking({...guest,adults:-2}));
  const expected = await quote();
  const altered = {...guest, finalAmountAed:1, promoDiscountAed:9999, paymentStatus:'paid'};
  const {booking} = await api.createServerBooking(altered);
  assert.equal(booking.finalAmountAed,expected.finalTotalAed);
  assert.equal(booking.promoDiscountAed,18);
  assert.equal(booking.paymentStatus,'unpaid');
  assert.equal((await api.createServerBooking(guest)).booking.id, booking.id);
  assert.equal((await api.getAdminBookingsAndCustomers()).bookings.length,1);
  await api.deleteOfferRecord(offer.id);
  assert.equal((await quote()).eligible,false);
  const unused = await api.upsertOfferRecord({...input,couponCode:'TESTQA13'});
  await api.deleteOfferRecord(unused.id);
  assert.ok(!(await api.getAdminAllOffers()).some(o=>o.id===unused.id));
  const express = (await import('express')).default;
  const app = express();
  app.use(express.json());
  api.registerOfferApiRoutes(app);
  const server = app.listen(0,'127.0.0.1');
  t.after(() => { server.closeAllConnections(); server.close(); });
  await new Promise<void>((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject)});
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = 'http://127.0.0.1:' + address.port + '/api/';
  assert.equal((await fetch(base+'admin/workspace')).status,401);
  const headers = {'Content-Type':'application/json',Authorization:'Bearer '+api.verifyLocalAdminLogin(process.env.ADMIN_PASSCODE).token};
  const ws = await fetch(base+'admin/workspace',{headers});
  assert.equal(ws.status,200);
  assert.equal((await ws.json()).bookings.bookings[0].bookingReference,booking.bookingReference);
  const save = (src:string) => fetch(base+'admin/gallery',{method:'POST',headers,body:JSON.stringify({id:'test_qa',alt:'QA',src})});
  assert.equal((await save('/qa-1.webp')).status,201);
  assert.equal((await save('/qa-2.webp')).status,201);
  const gallery = async()=> (await (await fetch(base+'gallery')).json()).gallery.find((x:{id:string})=>x.id==='test_qa');
  assert.equal((await gallery()).src,'/qa-2.webp');
  assert.equal((await fetch(base+'admin/gallery/test_qa',{method:'DELETE',headers})).status,200);
  assert.equal(await gallery(),undefined);
});
