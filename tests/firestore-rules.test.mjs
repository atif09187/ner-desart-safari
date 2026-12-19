import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const PROJECT_ID = 'dubai-desert-safari-73361';
const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');

async function run() {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');
  const testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules },
  });

  let passed = 0;
  async function test(name, fn) {
    try {
      await fn();
      passed += 1;
      console.log(`PASS: ${name}`);
    } catch (err) {
      console.error(`FAIL: ${name}`);
      throw err;
    }
  }

  try {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'admins', 'super-uid'), {
        uid: 'super-uid',
        email: 'owner@example.com',
        role: 'super_admin',
        isActive: true,
      });
      await setDoc(doc(db, 'admins', 'offer-uid'), {
        uid: 'offer-uid',
        email: 'offers@example.com',
        role: 'offer_admin',
        isActive: true,
      });
      await setDoc(doc(db, 'bookings', 'bk_001'), {
        id: 'bk_001',
        bookingReference: 'DXB-TEST-001',
        customerName: 'Test Guest',
        totalAmount: 299,
      });
      await setDoc(doc(db, 'customers', 'cust_001'), {
        id: 'cust_001',
        name: 'Test Guest',
        email: 'guest@example.com',
      });
      await setDoc(doc(db, 'payment_records', 'pay_001'), {
        id: 'pay_001',
        amount: 299,
        status: 'paid',
      });
      await setDoc(doc(db, 'contact_inquiries', 'inq_001'), {
        id: 'inq_001',
        source: 'contact',
        customerName: 'Guest',
        message: 'Pickup timing question',
        status: 'new',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      await setDoc(doc(db, 'scratch_claims', 'sc_001'), {
        id: 'sc_001',
        couponCode: 'WIN10',
      });
      await setDoc(doc(db, 'scratch_redemptions', 'sr_001'), {
        id: 'sr_001',
        couponCode: 'WIN10',
      });
      await setDoc(doc(db, 'notifications', 'notif_001'), {
        id: 'notif_001',
        title: 'New booking',
      });
      await setDoc(doc(db, 'reviews', 'rev_approved'), {
        id: 'rev_approved',
        customerName: 'Sarah K',
        source: 'company',
        status: 'approved',
        isFeatured: false,
        rating: 5,
        reviewText: 'Amazing red dunes sunset safari experience with friendly driver.',
        isVerifiedBooking: true,
        createdAt: new Date().toISOString(),
      });
      await setDoc(doc(db, 'review_verifications', 'rev_approved'), {
        reviewId: 'rev_approved',
        bookingReference: 'DXB-TEST-001',
      });
      await setDoc(doc(db, 'offers', 'off_active'), {
        id: 'off_active',
        title: 'Summer Deal',
        status: 'active',
      });
      await setDoc(doc(db, 'offer_redemptions', 'ored_001'), {
        id: 'ored_001',
        offerId: 'off_active',
      });
      await setDoc(doc(db, 'gallery', 'gal_001'), {
        id: 'gal_001',
        src: '/images/gallery/desert-01.jpg',
        alt: 'Sunset dunes',
        category: 'landscapes',
        sortOrder: 1,
        isPublished: true,
      });
      await setDoc(doc(db, 'site_settings', 'default'), {
        supportOnline: true,
      });
    });

    const unauthDb = testEnv.unauthenticatedContext().firestore();
    const custADb = testEnv.authenticatedContext('anon-customer-a', {
      firebase: { sign_in_provider: 'anonymous' },
    }).firestore();
    const custBDb = testEnv.authenticatedContext('anon-customer-b', {
      firebase: { sign_in_provider: 'anonymous' },
    }).firestore();
    const offerAdminDb = testEnv.authenticatedContext('offer-uid', {
      email: 'offers@example.com',
      email_verified: true,
      role: 'offer_admin',
    }).firestore();
    const superAdminDb = testEnv.authenticatedContext('super-uid', {
      email: 'owner@example.com',
      email_verified: true,
      role: 'super_admin',
      admin: true,
    }).firestore();
    const unverifiedAdminDb = testEnv.authenticatedContext('super-uid', {
      email: 'owner@example.com',
      email_verified: false,
      role: 'super_admin',
      admin: true,
    }).firestore();

    // 1. Unauthenticated denials
    await test('unauth denied on private collections', async () => {
      for (const col of [
        'bookings',
        'customers',
        'payment_records',
        'contact_inquiries',
        'support_conversations',
        'scratch_claims',
        'review_verifications',
        'admin_activity_logs',
        'notifications',
      ]) {
        await assertFails(getDocs(collection(unauthDb, col)));
      }
      await assertFails(getDoc(doc(unauthDb, 'bookings', 'bk_001')));
      await assertFails(getDoc(doc(unauthDb, 'review_verifications', 'rev_approved')));
    });

    await test('unverified email admin claim denied on private collections', async () => {
      await assertFails(getDoc(doc(unverifiedAdminDb, 'bookings', 'bk_001')));
      await assertFails(getDoc(doc(unverifiedAdminDb, 'customers', 'cust_001')));
    });

    // 2. Private chat creation & strict UID ownership
    await test('customer A creates own conversation and sends customer message', async () => {
      await assertSucceeds(
        setDoc(doc(custADb, 'support_conversations', 'conv_a_001'), {
          id: 'conv_a_001',
          ownerUid: 'anon-customer-a',
          customerName: 'Alice Guest',
          status: 'open',
          lastSender: 'customer',
          unreadByAdmin: true,
          unreadCount: 1,
          ackSent: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertSucceeds(
        setDoc(doc(custADb, 'support_conversations', 'conv_a_001', 'messages', 'msg_a_1'), {
          id: 'msg_a_1',
          conversationId: 'conv_a_001',
          ownerUid: 'anon-customer-a',
          sender: 'customer',
          text: 'Hello, what time is pickup?',
          status: 'delivered',
          createdAt: serverTimestamp(),
        })
      );
      const snap = await assertSucceeds(getDoc(doc(custADb, 'support_conversations', 'conv_a_001')));
      assert.equal(snap.data().ownerUid, 'anon-customer-a');
    });

    // 3. Anti-impersonation checks (isAutoAck & sender: 'agent')
    await test('customer A cannot send sender=agent or isAutoAck=true or spoof ackSent', async () => {
      await assertFails(
        setDoc(doc(custADb, 'support_conversations', 'conv_a_001', 'messages', 'msg_fake_agent'), {
          id: 'msg_fake_agent',
          conversationId: 'conv_a_001',
          ownerUid: 'anon-customer-a',
          sender: 'agent',
          text: 'Fake agent reply',
          createdAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(custADb, 'support_conversations', 'conv_a_001', 'messages', 'msg_fake_ack'), {
          id: 'msg_fake_ack',
          conversationId: 'conv_a_001',
          ownerUid: 'anon-customer-a',
          sender: 'customer',
          isAutoAck: true,
          text: 'Spoofed auto-ack flag',
          createdAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(custADb, 'support_conversations', 'conv_a_spoof_ack'), {
          id: 'conv_a_spoof_ack',
          ownerUid: 'anon-customer-a',
          customerName: 'Alice Guest',
          status: 'open',
          ackSent: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(custADb, 'support_conversations', 'conv_a_001'), {
          lastSender: 'agent',
        })
      );
      await assertFails(
        updateDoc(doc(custADb, 'support_conversations', 'conv_a_001'), {
          ackSent: true,
        })
      );
    });

    // 4. Cross-customer private chat isolation
    await test('customer B cannot read, list, update, or write to customer A chat', async () => {
      await assertFails(getDoc(doc(custBDb, 'support_conversations', 'conv_a_001')));
      await assertFails(getDocs(collection(custBDb, 'support_conversations')));
      await assertFails(getDocs(collection(custBDb, 'support_conversations', 'conv_a_001', 'messages')));
      await assertFails(
        updateDoc(doc(custBDb, 'support_conversations', 'conv_a_001'), {
          customerTypingAt: new Date().toISOString(),
        })
      );
      await assertFails(
        setDoc(doc(custBDb, 'support_conversations', 'conv_a_001', 'messages', 'msg_b_intrude'), {
          id: 'msg_b_intrude',
          conversationId: 'conv_a_001',
          ownerUid: 'anon-customer-b',
          sender: 'customer',
          text: 'Intrusion attempt',
          createdAt: serverTimestamp(),
        })
      );
    });

    // 5. Super admin writes trusted agent message & customer can still update typing afterward
    await test('super_admin sends agent auto-ack and customer A can still update typing', async () => {
      await assertSucceeds(
        setDoc(doc(superAdminDb, 'support_conversations', 'conv_a_001', 'messages', 'msg_a_ack'), {
          id: 'msg_a_ack',
          conversationId: 'conv_a_001',
          ownerUid: 'anon-customer-a',
          sender: 'agent',
          isAutoAck: true,
          text: "Thanks for reaching out! We've received your message.",
          createdAt: serverTimestamp(),
        })
      );
      await assertSucceeds(
        updateDoc(doc(superAdminDb, 'support_conversations', 'conv_a_001'), {
          ackSent: true,
          lastSender: 'agent',
        })
      );
      await assertSucceeds(
        updateDoc(doc(custADb, 'support_conversations', 'conv_a_001'), {
          customerTypingAt: new Date().toISOString(),
        })
      );
    });

    // 6. offer_admin strict scoping
    await test('offer_admin can manage offers/promotion_settings and read offer_redemptions', async () => {
      await assertSucceeds(
        setDoc(doc(offerAdminDb, 'offers', 'off_new'), {
          id: 'off_new',
          title: 'Weekend Promo',
          status: 'draft',
        })
      );
      await assertSucceeds(getDoc(doc(offerAdminDb, 'offer_redemptions', 'ored_001')));
      await assertSucceeds(
        setDoc(doc(offerAdminDb, 'promotion_settings', 'default'), {
          showPopup: true,
        })
      );
      await assertSucceeds(getDoc(doc(offerAdminDb, 'admins', 'offer-uid')));
      await assertSucceeds(
        setDoc(doc(offerAdminDb, 'admin_activity_logs', 'log_offer_1'), {
          id: 'log_offer_1',
          actorUid: 'offer-uid',
          action: 'update_offer',
          targetCollection: 'offers',
          summary: 'Updated Weekend Promo',
          createdAt: serverTimestamp(),
        })
      );
    });

    await test('offer_admin denied on bookings, customers, payments, chats, reviews, logs, etc.', async () => {
      await assertFails(getDoc(doc(offerAdminDb, 'bookings', 'bk_001')));
      await assertFails(getDoc(doc(offerAdminDb, 'customers', 'cust_001')));
      await assertFails(getDoc(doc(offerAdminDb, 'payment_records', 'pay_001')));
      await assertFails(getDoc(doc(offerAdminDb, 'contact_inquiries', 'inq_001')));
      await assertFails(getDoc(doc(offerAdminDb, 'support_conversations', 'conv_a_001')));
      await assertFails(getDocs(collection(offerAdminDb, 'support_conversations')));
      await assertFails(getDoc(doc(offerAdminDb, 'review_verifications', 'rev_approved')));
      await assertFails(getDoc(doc(offerAdminDb, 'scratch_claims', 'sc_001')));
      await assertFails(getDoc(doc(offerAdminDb, 'scratch_redemptions', 'sr_001')));
      await assertFails(getDoc(doc(offerAdminDb, 'notifications', 'notif_001')));
      await assertFails(getDocs(collection(offerAdminDb, 'admins')));
      await assertFails(getDocs(collection(offerAdminDb, 'admin_activity_logs')));
      await assertFails(
        setDoc(doc(offerAdminDb, 'gallery', 'gal_002'), {
          id: 'gal_002',
          src: '/images/test.jpg',
          alt: 'Test',
          category: 'landscapes',
          sortOrder: 2,
          isPublished: true,
        })
      );
      await assertFails(
        setDoc(doc(offerAdminDb, 'site_settings', 'default'), {
          supportOnline: false,
        })
      );
      await assertFails(
        setDoc(doc(offerAdminDb, 'admin_activity_logs', 'log_forbidden'), {
          id: 'log_forbidden',
          actorUid: 'offer-uid',
          action: 'touch_booking',
          targetCollection: 'bookings',
          summary: 'Should fail',
          createdAt: serverTimestamp(),
        })
      );
    });

    // 7. Public reviews privacy (no bookingReference, no data: URL)
    await test('public reviews allow safe submissions and reject bookingReference and data URLs', async () => {
      const publicRev = await assertSucceeds(getDoc(doc(unauthDb, 'reviews', 'rev_approved')));
      assert.equal('bookingReference' in publicRev.data(), false);

      await assertSucceeds(
        setDoc(doc(unauthDb, 'reviews', 'rev_valid_1'), {
          id: 'rev_valid_1',
          customerName: 'Daniel M',
          source: 'company',
          status: 'pending',
          isFeatured: false,
          rating: 5,
          reviewText: 'Fantastic dune bashing and evening BBQ camp in Dubai desert.',
          isVerifiedBooking: false,
          createdAt: serverTimestamp(),
        })
      );

      await assertFails(
        setDoc(doc(unauthDb, 'reviews', 'rev_with_ref'), {
          id: 'rev_with_ref',
          customerName: 'Daniel M',
          source: 'company',
          status: 'pending',
          isFeatured: false,
          rating: 5,
          reviewText: 'Fantastic dune bashing and evening BBQ camp in Dubai desert.',
          bookingReference: 'DXB-SECRET-999',
          isVerifiedBooking: false,
          createdAt: serverTimestamp(),
        })
      );

      await assertFails(
        setDoc(doc(unauthDb, 'reviews', 'rev_with_data_url'), {
          id: 'rev_with_data_url',
          customerName: 'Daniel M',
          source: 'company',
          status: 'pending',
          isFeatured: false,
          rating: 5,
          reviewText: 'Fantastic dune bashing and evening BBQ camp in Dubai desert.',
          photoUrl: 'data:image/png;base64,iVBORw0KGgo=',
          isVerifiedBooking: false,
          createdAt: serverTimestamp(),
        })
      );
    });

    // 8. super_admin core access
    await test('super_admin can access core admin collections', async () => {
      await assertSucceeds(getDoc(doc(superAdminDb, 'bookings', 'bk_001')));
      await assertSucceeds(getDoc(doc(superAdminDb, 'review_verifications', 'rev_approved')));
      await assertSucceeds(getDocs(collection(superAdminDb, 'admins')));
    });

    console.log(`\nALL ${passed} FIRESTORE SECURITY RULE TESTS PASSED.`);
  } finally {
    await testEnv.cleanup();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
