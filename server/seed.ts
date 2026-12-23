import type { PlatformDatabase, RestaurantRecord } from './types.ts';

export function createInitialSeedDatabase(): PlatformDatabase {
  const now = new Date().toISOString();

  const batohiDhaba: RestaurantRecord = {
    id: 'rest-batohi-dhaba',
    slug: 'batohi-dhaba',
    ownerId: null,
    name: 'BATOHI DHABA',
    tagline: '100% Pure Vegetarian · Lucknow–Prayagraj Hwy · Open 24 Hours',
    description:
      'A welcoming 24-hour pure vegetarian family dhaba on the Lucknow–Prayagraj Highway serving air-conditioned dining, generous portions, clean restrooms, and over 130 freshly prepared North Indian, South Indian, chaat, paratha, Chinese, and pizza dishes.',
    cuisineSummary: 'North Indian · South Indian · Snacks & Chaat · Chinese · Pizza',
    address:
      'Sawaiya Hasan, Lucknow - Prayagraj Hwy, Unchahar, Raebareli, Uttar Pradesh 229404, India',
    locality: 'Sawaiya Hasan, Unchahar',
    city: 'Raebareli',
    state: 'Uttar Pradesh',
    pincode: '229404',
    phone: '+91 99364 50077',
    whatsapp: '919936450077',
    openingHours: 'Mon–Sun · Open 24 Hours',
    avgCost: '₹200–400 per person',
    isPureVeg: true,
    hasVeganOptions: true,
    services: ['Dine-in', 'Takeout', 'Drive-through', 'Delivery', 'Catering'],
    features: [
      'Air-conditioned dining hall',
      'Clean restrooms',
      'Free parking lot',
      'Wheelchair accessible',
      'Kids menu & high chairs',
      'Cards & NFC payments',
    ],
    gstRatePercent: 5,
    commissionPercent: 10,
    heroImage: '',
    galleryImages: [],
    videoUrl: '',
    lat: 25.9102,
    lng: 81.3095,
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Batohi+Dhaba+Sawaiya+Hasan+Lucknow+Prayagraj+Hwy+Unchahar+Raebareli+229404',
    googleDirectionsUrl:
      'https://www.google.com/maps/dir/?api=1&destination=Batohi+Dhaba+Sawaiya+Hasan+Lucknow+Prayagraj+Hwy+Unchahar+Raebareli+229404',
    externalRating: 3.9,
    externalReviewCount: 17126,
    status: 'approved',
    isFlagship: true,
    createdAt: now,
    menu: [],
  };

  return {
    version: 1,
    users: [],
    restaurants: [batohiDhaba],
    coupons: [],
    orders: [],
    reservations: [],
    reviews: [],
    refunds: [],
    settlements: [],
    counters: {
      order: 1000,
      invoice: 1000,
      reservation: 500,
      settlement: 100,
    },
  };
}
