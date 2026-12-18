import { BUSINESS_CONFIG, buildBusinessWhatsAppUrl } from '../config/business.js';
import { SafariPackage } from '../config/package-data';
import { PricingBreakdownResult } from './pricing-engine';

export interface WhatsAppBookingInput {
  referenceId: string;
  pkg: SafariPackage;
  date: string;
  preferredTime: string;
  adults: number;
  freeChildrenCount: number;
  privateVehicle: boolean;
  selectedAddOnIds: string[];
  customer: {
    fullName: string;
    phoneWhatsapp: string;
    email?: string;
    pickupLocation: string;
    pickupDetails?: string;
    specialRequests?: string;
  };
  pricing: PricingBreakdownResult;
}

export function isValidPhoneNumber(phone: string): boolean {
  const cleaned = phone.trim();
  if (!cleaned) return false;
  const digits = cleaned.replace(/[^\d]/g, '');
  return digits.length >= 7 && digits.length <= 16 && /^[+\d\s().-]+$/.test(cleaned);
}

export function generateBookingReferenceId(): string {
  const yr = new Date().getFullYear().toString().slice(-2);
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `DDST-${yr}${rand}`;
}

export function formatWhatsAppBookingMessage(input: WhatsAppBookingInput): string {
  const {
    referenceId,
    pkg,
    date,
    preferredTime,
    adults,
    freeChildrenCount,
    privateVehicle,
    selectedAddOnIds,
    customer,
    pricing,
  } = input;

  const isPrivateRate = pricing.isFixedPackage || Boolean(privateVehicle && pkg.privateVehiclePrice);
  const effectiveUnitRate =
    !pricing.isFixedPackage && privateVehicle && pkg.privateVehiclePrice
      ? pkg.privateVehiclePrice
      : pricing.unitAdultSaleAed;
  const vehiclesSuffix = pricing.vehiclesCount > 1 ? ` × ${pricing.vehiclesCount}` : '';
  const unitPriceLabel = isPrivateRate
    ? `AED ${effectiveUnitRate.toLocaleString('en-US')} (${pkg.unitDisplayLabel || 'Private / Fixed Rate'}${vehiclesSuffix})`
    : `AED ${pricing.unitAdultSaleAed.toLocaleString('en-US')} per guest`;

  const selectedAddOnNames = selectedAddOnIds
    .map((id) => pkg.addOns.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
    .filter(
      (a) =>
        !(
          a.id === 'private-transfer' &&
          ((privateVehicle && pkg.privateVehiclePrice) || pkg.pricingModel === 'per_vehicle')
        )
    )
    .map((a) => `${a.name} (+AED ${a.priceAed})`);

  const lines: string[] = [
    `🏜️ *${BUSINESS_CONFIG.businessName} — Booking Inquiry*`,
    `🔖 *Booking Ref:* ${referenceId}`,
    '',
    '👤 *Customer Information*',
    `• Full Name: ${customer.fullName.trim()}`,
    `• WhatsApp / Phone: ${customer.phoneWhatsapp.trim()}`,
  ];

  if (customer.email && customer.email.trim()) {
    lines.push(`• Email: ${customer.email.trim()}`);
  }

  lines.push(
    '',
    '📅 *Safari & Schedule*',
    `• Package: ${pkg.name}${!pricing.isFixedPackage && privateVehicle ? ' (Private 4x4 Upgrade)' : ''}`,
    `• Package Rate: ${unitPriceLabel}`,
    `• Tour Date: ${date}`,
    `• Pickup Time: ${preferredTime}`,
    `• Paying Guests: ${adults}`
  );

  if (pricing.freeAdults > 0) {
    lines.push(`• Bonus Guests: ${pricing.freeAdults} Complimentary (Pay ${pricing.payingAdults})`);
  }

  if (freeChildrenCount > 0) {
    lines.push(`• Children (Ages 1–5): ${freeChildrenCount} (FREE · Included in vehicle seating)`);
  }

  lines.push(`• Vehicles Required: ${pricing.vehiclesCount}`);

  if (selectedAddOnNames.length > 0) {
    lines.push(`• Optional Activities: ${selectedAddOnNames.join(', ')}`);
  }

  lines.push(
    '',
    '📍 *Pickup Details*',
    `• Hotel / Location: ${customer.pickupLocation.trim()}`
  );

  if (customer.pickupDetails && customer.pickupDetails.trim()) {
    lines.push(`• Room / Landmark: ${customer.pickupDetails.trim()}`);
  }

  const originalPayableBeforeCoupon = pricing.baselineTotalAed + pricing.addOnsTotalAed;

  lines.push(
    '',
    '💳 *Fare Breakdown*',
    `• Original Subtotal: AED ${originalPayableBeforeCoupon.toLocaleString('en-US')}`
  );

  if (pricing.addOnsTotalAed > 0) {
    lines.push(`• Extras Included: +AED ${pricing.addOnsTotalAed.toLocaleString('en-US')}`);
  }

  if (pricing.promotionalSavingsAed > 0) {
    const couponSuffix = pricing.appliedCouponCode ? ` (${pricing.appliedCouponCode})` : '';
    lines.push(
      `• Coupon Discount${couponSuffix}: -AED ${pricing.promotionalSavingsAed.toLocaleString('en-US')}`
    );
  } else {
    lines.push('• Coupon Discount: AED 0');
  }

  lines.push(`• *Final Payable Total:* AED ${pricing.finalTotalAed.toLocaleString('en-US')}`);

  if (customer.specialRequests && customer.specialRequests.trim()) {
    lines.push('', '📝 *Special Requests*', `• ${customer.specialRequests.trim()}`);
  }

  lines.push('', 'Please confirm availability and exact pickup time. Thank you!');

  return lines.join('\n');
}

export function buildBookingWhatsAppUrl(input: WhatsAppBookingInput): {
  message: string;
  url: string;
} {
  const message = formatWhatsAppBookingMessage(input);
  const url = buildBusinessWhatsAppUrl(message);
  return { message, url };
}
