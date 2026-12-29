import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, formatMoney } from '@akknerds/shared';

export interface ChatLink {
  label: string;
  href: string;
}

export interface ChatContext {
  brandName: string;
  supportEmail: string;
  contactEmail: string;
  ordersEmail: string;
  returnsEmail: string;
  privacyEmail: string;
  partnerEmail: string;
  tradeEmail: string;
  freeShippingLabel: string;
  shippingFeeLabel: string;
  storeLine: string;
  /** Compact weekly hours for the physical store. */
  storeHoursSummary: string;
  supportHours: string;
}

export function createChatContext(input: {
  brandName: string;
  supportEmail: string;
  contactEmail?: string;
  ordersEmail?: string;
  returnsEmail?: string;
  privacyEmail?: string;
  partnerEmail?: string;
  tradeEmail?: string;
  storeLine?: string;
  storeHoursSummary?: string;
  supportHours?: string;
}): ChatContext {
  return {
    brandName: input.brandName,
    supportEmail: input.supportEmail,
    contactEmail: input.contactEmail ?? input.supportEmail,
    ordersEmail: input.ordersEmail ?? input.supportEmail,
    returnsEmail: input.returnsEmail ?? input.supportEmail,
    privacyEmail: input.privacyEmail ?? input.supportEmail,
    partnerEmail: input.partnerEmail ?? input.supportEmail,
    tradeEmail: input.tradeEmail ?? input.supportEmail,
    freeShippingLabel: formatMoney(FREE_SHIPPING_THRESHOLD, 'sek'),
    shippingFeeLabel: formatMoney(FLAT_SHIPPING_FEE, 'sek'),
    storeLine: input.storeLine ?? 'Båstad, Sweden',
    storeHoursSummary:
      input.storeHoursSummary ??
      'The Båstad store is closed until further notice after a break-in on Friday night, 25 December. We are aiming to reopen Monday 4 January 2027. Online orders continue. Live updates: Instagram and Facebook.',
    supportHours: input.supportHours ?? 'Monday–Friday, typically within one business day',
  };
}
