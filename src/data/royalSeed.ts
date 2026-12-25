// Reconstructed seed data (2026-12-25): the original src/data folder was
// excluded from the zip/GitHub by the `data/` rule in .gitignore, so the
// site could not build. Prices below are only those already printed in the
// existing code (hero, marquee, banners); items without a verified price
// use price: 0, which the UI already renders as "Counter Rate".
import type {
  Coupon,
  MenuCategory,
  MenuProduct,
  RestaurantSettings,
} from '../types/royal';

const img = (name: string) => `${import.meta.env.BASE_URL}src/assets/images/${name}`;

export const ROYAL_IMAGES = {
  hero: img('hero_dhaba_feast_1797916927781.jpg'),
  indianCurry: img('rt_indian_royal_curry_1797944892787.jpg'),
  southIndianDosa: img('south_indian_dosa_1797916931663.jpg'),
  realAcEntrance: img('real_ac_entrance.jpg'),
  realBoothDining: img('real_booth_dining.jpg'),
  realChaiSamosa: img('real_chai_samosa.jpg'),
  realDiningClassic: img('real_dining_classic.jpg'),
  realDiningModern: img('real_dining_modern.jpg'),
  realExteriorNight: img('real_exterior_night.jpg'),
  realGlassFacadeNight: img('real_glass_facade_night.jpg'),
  realJalebiLive: img('real_jalebi_live.jpg'),
  realSnacksCounter: img('real_snacks_counter.jpg'),
  realSweetsCounter: img('real_sweets_counter.jpg'),
  realThali: img('real_thali_plate.jpg'),
};

export const ROYAL_HERO_IMAGE = ROYAL_IMAGES.hero;

export const BATOHI_VERIFIED_INFO = {
  googleRating: '3.9★',
  reviewCountLabel: '17,126+ Google reviews',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Batohi+Dhaba+Sawaiya+Hasan+Lucknow+Prayagraj+Hwy+Unchahar+Raebareli+229404',
  gstNote: 'Prices exclusive of 5% GST',
  prepNote: 'Please allow fresh preparation time',
  outsideFoodNote: 'Outside food is not permitted in the dining hall',
};

export const DEFAULT_RESTAURANT_SETTINGS: RestaurantSettings = {
  name: 'Batohi Dhaba',
  tagline: '100% Pure Veg · Open 24 Hours · Sawaiya Hasan, NH-30',
  phone: '+91 99364 50077',
  whatsappNumber: '919936450077',
  address:
    'Sawaiya Hasan, Lucknow–Prayagraj Hwy (NH-30), Unchahar, Raebareli, Uttar Pradesh 229404',
  openingHours: 'Open 24 Hours, every day',
  deliveryCharge: 0,
  freeDeliveryAbove: 0,
  minOrderAmount: 0,
  taxPercent: 5,
  commissionPercent: 0,
  isOpen: true,
  googleMapsUrl: BATOHI_VERIFIED_INFO.googleMapsUrl,
  aboutStory:
    'Batohi Dhaba at Sawaiya Hasan serves 100% pure vegetarian North Indian classics, crispy dosas, snacks, Chinese favorites, and warm highway hospitality 24 hours a day.',
};

export const REAL_DHABA_GALLERY = [
  { id: 'g1', tag: 'Night Exterior', caption: 'Batohi Dhaba at night on NH-30', imageUrl: ROYAL_IMAGES.realExteriorNight },
  { id: 'g2', tag: 'Glass Facade', caption: 'AC family dining hall entrance', imageUrl: ROYAL_IMAGES.realGlassFacadeNight },
  { id: 'g3', tag: 'AC Entrance', caption: 'Pure veg AC dining entrance', imageUrl: ROYAL_IMAGES.realAcEntrance },
  { id: 'g4', tag: 'Modern Dining Hall', caption: 'Clean, spacious family seating', imageUrl: ROYAL_IMAGES.realDiningModern },
  { id: 'g5', tag: 'Classic Dining Hall', caption: 'Comfortable booth seating for families', imageUrl: ROYAL_IMAGES.realDiningClassic },
  { id: 'g6', tag: 'Booth Dining', caption: 'Relaxed highway halt seating', imageUrl: ROYAL_IMAGES.realBoothDining },
  { id: 'g7', tag: 'Snacks Counter', caption: 'Fresh snacks counter', imageUrl: ROYAL_IMAGES.realSnacksCounter },
  { id: 'g8', tag: 'Sweets Display', caption: 'Fresh sweets and namkeen display', imageUrl: ROYAL_IMAGES.realSweetsCounter },
  { id: 'g9', tag: 'Batohi Thali', caption: 'Batohi Special Veg Thali', imageUrl: ROYAL_IMAGES.realThali },
  { id: 'g10', tag: 'Live Jalebi', caption: 'Hot desi ghee jalebi, made live', imageUrl: ROYAL_IMAGES.realJalebiLive },
  { id: 'g11', tag: 'Chai & Samosa', caption: 'Highway chai with hot samosa', imageUrl: ROYAL_IMAGES.realChaiSamosa },
];

export const DEMO_CATEGORIES: MenuCategory[] = [
  { id: 'thali', name: 'Thali', slug: 'thali', description: 'Complete pure veg highway meals', imageUrl: ROYAL_IMAGES.realThali, sortOrder: 1, isActive: true },
  { id: 'south-indian', name: 'South Indian', slug: 'south-indian', description: 'Crispy dosas with sambar & chutneys', imageUrl: ROYAL_IMAGES.southIndianDosa, sortOrder: 2, isActive: true },
  { id: 'snacks-chaat', name: 'Snacks & Chaat', slug: 'snacks-chaat', description: 'Hot snacks and tangy chaat', imageUrl: img('menu_chaat_samosa_1797921247884.jpg'), sortOrder: 3, isActive: true },
  { id: 'north-indian', name: 'North Indian', slug: 'north-indian', description: 'Paneer, dal and seasonal sabzi', imageUrl: img('menu_dal_makhani_1797921249138.jpg'), sortOrder: 4, isActive: true },
  { id: 'chinese', name: 'Chinese', slug: 'chinese', description: 'Noodles and Indo-Chinese favorites', imageUrl: img('menu_chinese_noodles_1797921245712.jpg'), sortOrder: 5, isActive: true },
  { id: 'tandoori-breads', name: 'Tandoori Breads', slug: 'tandoori-breads', description: 'Fresh from the tandoor', imageUrl: img('menu_tandoori_breads_1797921249801.jpg'), sortOrder: 6, isActive: true },
  { id: 'pizza-continental', name: 'Pizza & Continental', slug: 'pizza-continental', description: 'Pizza, burgers and more', imageUrl: img('menu_pizza_continental_1797921246948.jpg'), sortOrder: 7, isActive: true },
  { id: 'sweets', name: 'Sweets', slug: 'sweets', description: 'Fresh mithai, made daily', imageUrl: ROYAL_IMAGES.realSweetsCounter, sortOrder: 8, isActive: true },
  { id: 'beverages', name: 'Beverages', slug: 'beverages', description: 'Chai, lassi and cold drinks', imageUrl: img('menu_chai_sweets_1797921249106.jpg'), sortOrder: 9, isActive: true },
];

const p = (
  id: string,
  name: string,
  categoryId: string,
  categoryName: string,
  price: number,
  imageUrl: string,
  description: string,
  extra: Partial<MenuProduct> = {},
): MenuProduct => ({
  id,
  name,
  description,
  categoryId,
  categoryName,
  imageUrl,
  price,
  isVeg: true,
  isAvailable: true,
  isFeatured: false,
  prepTimeMinutes: 15,
  isDemo: true,
  ...extra,
});

export const DEMO_PRODUCTS: MenuProduct[] = [
  p('batohi-thali-1', 'Batohi Special Veg Thali', 'thali', 'Thali', 219, ROYAL_IMAGES.realThali, 'Dal, seasonal sabzi, rice, roti, salad and sweet — a complete highway meal.', { isFeatured: true, isPopular: true }),
  p('batohi-thali-2', 'Highway Paratha Thali', 'thali', 'Thali', 0, img('batohi_highway_paratha_1797916931220.jpg'), 'Stuffed parathas with curd, butter and pickle.'),
  p('batohi-dosa-8', 'Batohi Special Dosa', 'south-indian', 'South Indian', 250, img('kinetic_masala_dosa_1797920514031.jpg'), "Chef's special crispy dosa served hot with sambar & chutneys.", { isFeatured: true, isPopular: true }),
  p('batohi-dosa-2', 'Butter Masala Dosa', 'south-indian', 'South Indian', 180, ROYAL_IMAGES.southIndianDosa, 'Golden butter-roasted dosa with spiced potato masala.', { isPopular: true }),
  p('batohi-dosa-3', 'Ghee Roast Dosa', 'south-indian', 'South Indian', 210, img('rt_south_indian_dosa_1797944894669.jpg'), 'Crisp dosa roasted in pure desi ghee.'),
  p('batohi-si-1', 'Idli Sambhar', 'south-indian', 'South Indian', 0, img('dish_idli_sambhar_1797921750454.jpg'), 'Soft steamed idlis with hot sambar and coconut chutney.'),
  p('batohi-snk-13', 'Paneer Tikka', 'snacks-chaat', 'Snacks & Chaat', 280, img('kinetic_paneer_tikka_1797920513258.jpg'), 'Smoky tandoor-grilled paneer with mint chutney.', { isFeatured: true, isPopular: true }),
  p('batohi-snk-12', 'Pav Bhaji (Amul Butter)', 'snacks-chaat', 'Snacks & Chaat', 140, img('dish_pav_bhaji_1797921751464.jpg'), 'Mumbai-style bhaji topped with Amul butter, served with pav.'),
  p('batohi-snk-1', 'Chole Bhature', 'snacks-chaat', 'Snacks & Chaat', 0, img('dish_chole_bhature_1797921749250.jpg'), 'Fluffy bhature with spicy chole and pickle.'),
  p('batohi-snk-2', 'Pani Puri', 'snacks-chaat', 'Snacks & Chaat', 0, img('dish_pani_puri_1797921751748.jpg'), 'Crisp puris with tangy mint water and spiced filling.'),
  p('batohi-snk-3', 'Dhokla & Pakodi', 'snacks-chaat', 'Snacks & Chaat', 0, img('dish_dhokla_pakodi_1797921752017.jpg'), 'Light, fluffy dhokla with hot pakodis.'),
  p('batohi-snk-4', 'Hot Samosa', 'snacks-chaat', 'Snacks & Chaat', 20, img('real_samosa_plate.jpg'), 'Crispy samosa with imli chutney.'),
  p('batohi-ni-1', 'Kadhai Paneer', 'north-indian', 'North Indian', 0, img('kinetic_kadhai_paneer_1797920510748.jpg'), 'Paneer tossed with capsicum in a spicy kadhai masala.', { isPopular: true }),
  p('batohi-ni-2', 'Dal Makhani', 'north-indian', 'North Indian', 0, img('menu_dal_makhani_1797921249138.jpg'), 'Slow-simmered black dal finished with butter and cream.'),
  p('batohi-ni-3', 'Palak Paneer', 'north-indian', 'North Indian', 0, img('dish_palak_paneer_1797921751560.jpg'), 'Paneer in a rich spinach gravy.'),
  p('batohi-chi-6', 'Honey Chilli Potato', 'chinese', 'Chinese', 180, img('menu_chinese_noodles_1797921245712.jpg'), 'Crisp potato fingers glazed in honey-chilli sauce.', { isPopular: true }),
  p('batohi-chi-1', 'Hakka Noodles', 'chinese', 'Chinese', 0, img('menu_chinese_noodles_1797921245712.jpg'), 'Wok-tossed noodles with crunchy vegetables.'),
  p('batohi-br-1', 'Tandoori Roti & Naan', 'tandoori-breads', 'Tandoori Breads', 0, img('menu_tandoori_breads_1797921249801.jpg'), 'Fresh breads from the clay tandoor.'),
  p('batohi-pz-1', 'Artisan Pizza', 'pizza-continental', 'Pizza & Continental', 0, img('rt_artisan_pizza_1797944891336.jpg'), 'Hand-stretched pizza with a rich tomato base and cheese.'),
  p('batohi-pz-2', 'Gourmet Veg Burger', 'pizza-continental', 'Pizza & Continental', 0, img('rt_gourmet_burger_1797944893608.jpg'), 'Crispy veg patty burger with house sauce.'),
  p('batohi-swt-1', 'Hot Desi Ghee Jalebi', 'sweets', 'Sweets', 60, ROYAL_IMAGES.realJalebiLive, 'Made live in desi ghee — crisp, hot and syrupy.', { isPopular: true }),
  p('batohi-bev-1', 'Hot Chai', 'beverages', 'Beverages', 25, ROYAL_IMAGES.realChaiSamosa, 'Kadak highway chai, brewed fresh.'),
  p('batohi-bev-2', 'Sweet Lassi', 'beverages', 'Beverages', 80, img('menu_chai_sweets_1797921249106.jpg'), 'Thick, creamy Punjabi-style sweet lassi.'),
];

export const DEMO_COUPONS: Coupon[] = [
  {
    id: 'batohi10',
    code: 'BATOHI10',
    title: 'Flat 10% off above ₹299',
    description: 'Flat 10% off online orders above ₹299.',
    discountPercent: 10,
    minOrderAmount: 299,
    isActive: true,
  },
];

// Demo placeholders — replace with real guest reviews before launch.
export const DEMO_TESTIMONIALS = [
  {
    id: 'demo-review-1',
    userName: 'Highway Guest',
    role: 'Demo Review',
    rating: 5,
    comment: 'Clean AC hall, hot fresh food and quick service — a perfect halt on the Lucknow–Prayagraj highway.',
  },
  {
    id: 'demo-review-2',
    userName: 'Family Traveller',
    role: 'Demo Review',
    rating: 5,
    comment: 'The Batohi Special Dosa and hot jalebi were excellent. Parking and washrooms were clean too.',
  },
  {
    id: 'demo-review-3',
    userName: 'Night Driver',
    role: 'Demo Review',
    rating: 4,
    comment: 'Open all night, which is a blessing on this route. Chai and parathas at 2 AM tasted fresh.',
  },
];

export const FAQ_ITEMS = [
  {
    question: 'Is Batohi Dhaba open 24 hours?',
    answer: 'Yes. Batohi Dhaba at Sawaiya Hasan, NH-30 is open 24 hours, every day.',
  },
  {
    question: 'Is the food 100% pure vegetarian?',
    answer: 'Yes, the kitchen serves 100% pure vegetarian food — North Indian, South Indian, snacks, Chinese, pizza and sweets.',
  },
  {
    question: 'Where exactly is Batohi Dhaba located?',
    answer: 'Sawaiya Hasan, Lucknow–Prayagraj Highway (NH-30), Unchahar, Raebareli, Uttar Pradesh 229404. Tap Directions on this site to open Google Maps.',
  },
  {
    question: 'Can I order on WhatsApp or book a table?',
    answer: 'Yes. Add dishes to your cart and send the order on WhatsApp, or use Book a Table to reserve AC family seating in advance.',
  },
  {
    question: 'Is parking available for cars and buses?',
    answer: 'Yes, there is parking space for cars and buses, along with a clean AC dining hall and washrooms.',
  },
  {
    question: 'Are prices inclusive of GST?',
    answer: 'Menu prices are exclusive of 5% GST, which is added at checkout.',
  },
];
