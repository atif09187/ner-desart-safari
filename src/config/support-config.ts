import { BUSINESS_CONFIG } from './business.js';

export interface SupportConfig {
  assistantTitle: string;
  assistantSubtitle: string;
  welcomeMessage: string;
  quickPrompts: string[];
  storageKeyPrefix: string;
  notice: string;
}

export const SUPPORT_CONFIG: SupportConfig = {
  assistantTitle: 'Reservations Concierge',
  assistantSubtitle: `${BUSINESS_CONFIG.businessName} Support`,
  welcomeMessage: `Welcome to ${BUSINESS_CONFIG.businessName}. Share your preferred safari date, group size, or pickup area and connect directly with our reservations team via WhatsApp.`,
  quickPrompts: [
    'Pickup time from Downtown Dubai?',
    'Private 4x4 for 4 guests',
    'Vegetarian BBQ options',
    'Quad bike age requirement',
  ],
  storageKeyPrefix: 'ddst_support_session_v1',
  notice: 'Messages are sent directly to our Reservations WhatsApp Desk.',
};
