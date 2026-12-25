// Reconstructed policy defaults (2026-12-25): original src/data folder was
// excluded by the `data/` rule in .gitignore. Short, honest starter text —
// the restaurant owner should review these before launch.
import type { PolicyPageDoc } from '../types/royal';

export const POLICY_SLUGS = [
  'privacy',
  'terms',
  'refund-policy',
  'cancellation-policy',
  'shipping-policy',
  'return-policy',
  'payment-policy',
  'cookie-policy',
  'allergy-disclaimer',
  'account-deletion-policy',
  'data-protection-policy',
  'grievance-policy',
] as const;

export type PolicySlug = (typeof POLICY_SLUGS)[number];

const page = (
  slug: PolicySlug,
  title: string,
  summary: string,
  content: string,
): PolicyPageDoc => ({
  slug,
  title,
  summary,
  content,
  lastUpdated: '2026-12-25',
});

export const POLICY_PAGES_DEFAULT: Record<PolicySlug, PolicyPageDoc> = {
  privacy: page(
    'privacy',
    'Privacy Policy',
    'How Batohi Dhaba handles your information.',
    `## What we collect\n\nWe collect only the details needed to serve you: your name, phone number and order or reservation details when you place an order, book a table, or contact us on WhatsApp.\n\n## How we use it\n\n- To confirm and prepare your order or reservation\n- To contact you about your order status\n- To improve our menu and service\n\nWe do not sell your personal information to anyone.\n\n## Services we use\n\nAccount, order and reservation data is stored using Google Firebase. Orders sent on WhatsApp are handled by WhatsApp (Meta). If online payment is enabled, payments are processed by the payment gateway shown at checkout; we never store your card details.\n\n## Your rights\n\nYou may ask us to show, correct or delete your personal data at any time by calling or messaging +91 99364 50077. Account creation requires your explicit consent, and marketing messages are sent only if you opt in.`,
  ),
  terms: page(
    'terms',
    'Terms & Conditions',
    'Terms for using the Batohi Dhaba website and services.',
    `## Using this website\n\nBy using this website you agree to provide correct contact details for orders and reservations.\n\n## Prices and availability\n\nMenu prices are exclusive of 5% GST. Dishes marked "Counter Rate" are confirmed at the counter or on WhatsApp. Availability may change during the day.\n\n## Orders\n\nAn order is confirmed only after the restaurant accepts it on call or WhatsApp.\n\n## Offers and coupons\n\nCoupon offers (for example BATOHI10) apply only as described on the Offers page, are subject to availability, and may be changed or withdrawn by the restaurant without notice.`,
  ),
  'refund-policy': page(
    'refund-policy',
    'Refund Policy',
    'When refunds are given.',
    `## Refunds\n\nIf we cannot prepare a confirmed prepaid order, the amount paid will be refunded to the original payment method.\n\nFor any refund request, call or WhatsApp us with your order number and we will resolve it at the earliest.`,
  ),
  'cancellation-policy': page(
    'cancellation-policy',
    'Cancellation Policy',
    'How to cancel an order or reservation.',
    `## Cancelling\n\nYou can cancel an order or table reservation by calling or messaging us on WhatsApp before preparation begins.\n\nOnce food preparation has started, cancellation may not be possible.`,
  ),
  'shipping-policy': page(
    'shipping-policy',
    'Delivery Policy',
    'Delivery and pickup information.',
    `## Pickup and delivery\n\nBatohi Dhaba primarily serves guests at the restaurant on NH-30. Takeaway orders can be placed on WhatsApp and collected from the counter.\n\nDelivery, where offered, is confirmed on call or WhatsApp along with any delivery charge.`,
  ),
  'return-policy': page(
    'return-policy',
    'Return Policy',
    'If something is wrong with your order.',
    `## Something wrong?\n\nIf an item is missing or incorrect, please tell us at the counter or on WhatsApp the same day. We will replace the item or adjust your bill.`,
  ),
  'payment-policy': page(
    'payment-policy',
    'Payment Policy',
    'Accepted payment methods.',
    `## Payments\n\nWe accept cash and UPI at the counter. Online orders placed through this website are confirmed on WhatsApp, where payment options will be shared with you.\n\nMenu prices are exclusive of 5% GST.`,
  ),
  'cookie-policy': page(
    'cookie-policy',
    'Cookie Policy',
    'Cookies used on this website.',
    `## Cookies\n\nThis website uses only essential browser storage to remember your cart, preferences and login session. We do not use advertising trackers.`,
  ),
  'allergy-disclaimer': page(
    'allergy-disclaimer',
    'Allergy Disclaimer',
    'Allergen information for our kitchen.',
    `## Allergies\n\nOur kitchen handles milk, wheat, nuts, soy and other common allergens. If you have a food allergy, please inform our staff before ordering so we can guide you.`,
  ),
  'account-deletion-policy': page(
    'account-deletion-policy',
    'Account Deletion Policy',
    'How to delete your account and data.',
    `## Deleting your account\n\nYou can request deletion of your account and personal data by contacting us on WhatsApp or email. We will delete your profile details, keeping only records we must retain for legal or tax reasons.`,
  ),
  'data-protection-policy': page(
    'data-protection-policy',
    'Data Protection Policy',
    'How we protect your data.',
    `## Data protection\n\nYour details are stored securely and accessed only by authorised restaurant staff for order and reservation purposes. We never sell customer data.`,
  ),
  'grievance-policy': page(
    'grievance-policy',
    'Grievance Policy',
    'How to raise a complaint.',
    `## Raising a concern\n\nFor any complaint about food, service or billing, please contact the restaurant manager at the counter or on WhatsApp. We aim to respond within 48 hours.\n\n## Contact\n\nBatohi Dhaba, Sawaiya Hasan, Lucknow–Prayagraj Hwy (NH-30), Unchahar, Raebareli, Uttar Pradesh 229404. Phone / WhatsApp: +91 99364 50077.`,
  ),
};

export const POLICY_FOOTER_LINKS: { route: PolicySlug; label: string }[] = [
  { route: 'privacy', label: 'Privacy Policy' },
  { route: 'terms', label: 'Terms & Conditions' },
  { route: 'refund-policy', label: 'Refund Policy' },
  { route: 'cancellation-policy', label: 'Cancellation Policy' },
  { route: 'shipping-policy', label: 'Delivery Policy' },
  { route: 'return-policy', label: 'Return Policy' },
  { route: 'payment-policy', label: 'Payment Policy' },
  { route: 'cookie-policy', label: 'Cookie Policy' },
  { route: 'allergy-disclaimer', label: 'Allergy Disclaimer' },
  { route: 'account-deletion-policy', label: 'Account Deletion' },
  { route: 'data-protection-policy', label: 'Data Protection' },
  { route: 'grievance-policy', label: 'Grievance Policy' },
];
