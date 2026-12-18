import { SafariPackage } from '../config/package-data';
import { ContactConfig } from '../config/contact-config';
import { MediaAsset } from '../config/image-config';
import { SpecialOffer } from '../config/website-config';

export interface SiteSettings extends ContactConfig {
  id: string;
  logoUrl?: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementLink: string;
  heroEyebrow?: string;
  heroHeadlineLine1?: string;
  heroHeadlineLine2?: string;
  heroSupporting?: string;
  childMinAge: number;
  childFreeMaxAge: number;
  childMaxAge: number;
  childDiscountPercentage: number;
  googleReviewUrl: string;
  supportOnline?: boolean;
}

export type CustomerReviewSource = 'company' | 'google';
export type CustomerReviewStatus = 'pending' | 'approved' | 'rejected';

export interface CustomerReview {
  id: string;
  customerName: string;
  customerLocation?: string;
  source: CustomerReviewSource;
  status: CustomerReviewStatus;
  isFeatured: boolean;
  rating: number;
  reviewText: string;
  bookingReference?: string;
  packageId?: string;
  packageName?: string;
  travelDate?: string;
  travelerType?: string;
  photoUrl?: string;
  isVerifiedBooking: boolean;
  importedByAdmin?: boolean;
  submittedAt: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ReviewStats {
  totalCount: number;
  companyCount: number;
  googleCount: number;
  featuredCount: number;
  averageRating: number;
  counts: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface ManagedSafariPackage extends SafariPackage {
  isPublished: boolean;
  sortOrder: number;
  ogImage?: string;
}

export interface ManagedGalleryAsset extends MediaAsset {
  sortOrder: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ManagedOffer extends SpecialOffer {
  sortOrder: number;
  isPublished: boolean;
}

export interface ManagedFaq {
  id: string;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface PageSeoOverride {
  path: string;
  title: string;
  description: string;
  ogImage?: string;
}

export type SupportMessageDeliveryStatus = 'sent' | 'delivered' | 'seen';

export interface SupportMessage {
  id: string;
  conversationId: string;
  sender: 'customer' | 'agent';
  text: string;
  timestamp: string;
  status?: SupportMessageDeliveryStatus;
  deliveredAt?: string;
  seenAt?: string;
  isAutoAck?: boolean;
}

export interface SupportConversation {
  id: string;
  ownerUid?: string;
  customerName: string;
  customerEmail: string;
  customerWhatsapp?: string;
  topic?: string;
  status?: 'open' | 'pending' | 'resolved';
  ackSent?: boolean;
  unreadCount?: number;
  customerTypingAt?: string | null;
  agentTypingAt?: string | null;
  updatedAt: string;
  messages: SupportMessage[];
}
