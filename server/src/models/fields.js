// Field specifications for validation. Each key is the camelCase API name; the DB column is its snake_case form.

export const PACKAGE_CATEGORIES = [
  'adventure', 'family', 'honeymoon', 'group', 'weekend', 'hill-station', 'beach', 'religious', 'culture', 'luxury',
];
export const DESTINATION_CATEGORIES = [
  'hill-station', 'beach', 'religious', 'adventure', 'culture', 'island', 'city', 'nature', 'honeymoon', 'family',
];
export const ENQUIRY_STATUSES = ['new', 'contacted', 'follow_up', 'confirmed', 'cancelled'];

export const destinationFields = {
  name: { type: 'string', required: true, max: 120, label: 'Name' },
  slug: { type: 'string', max: 90 },
  country: { type: 'string', required: true, max: 80, label: 'Country' },
  region: { type: 'string', required: true, enum: ['domestic', 'international'], label: 'Region' },
  categories: { type: 'stringList', enum: DESTINATION_CATEGORIES },
  shortDescription: { type: 'string', max: 300 },
  overview: { type: 'text' },
  bestTime: { type: 'string', max: 300 },
  attractions: { type: 'stringList', json: true },
  thingsToDo: { type: 'stringList', json: true },
  travelInfo: { type: 'objectList', shape: { label: 'string', value: 'text' } },
  image: { type: 'url', required: true, label: 'Cover image' },
  gallery: { type: 'stringList', json: true, itemType: 'url', itemMax: 1000 },
  startingPrice: { type: 'number', min: 0, label: 'Starting price' },
  mapQuery: { type: 'string', max: 200 },
  isFeatured: { type: 'boolean' },
  isPublished: { type: 'boolean', default: true },
  sortOrder: { type: 'int' },
};

export const packageFields = {
  title: { type: 'string', required: true, max: 160, label: 'Title' },
  slug: { type: 'string', max: 90 },
  destinationId: { type: 'int', min: 1 },
  destinationName: { type: 'string', max: 160 },
  region: { type: 'string', required: true, enum: ['domestic', 'international'], label: 'Region' },
  categories: { type: 'stringList', enum: PACKAGE_CATEGORIES },
  durationDays: { type: 'int', required: true, min: 1, max: 60, label: 'Days' },
  durationNights: { type: 'int', required: true, min: 0, max: 60, label: 'Nights' },
  price: { type: 'number', required: true, min: 0, max: 10000000, label: 'Price' },
  originalPrice: { type: 'number', min: 0 },
  image: { type: 'url', required: true, label: 'Cover image' },
  gallery: { type: 'stringList', json: true, itemType: 'url', itemMax: 1000 },
  overview: { type: 'text' },
  highlights: { type: 'stringList', json: true },
  itinerary: { type: 'objectList', shape: { day: 'number', title: 'string', description: 'text' } },
  hotels: { type: 'objectList', shape: { name: 'string', city: 'string', nights: 'number', category: 'string' } },
  meals: { type: 'string', max: 500 },
  transport: { type: 'string', max: 500 },
  activities: { type: 'stringList', json: true },
  inclusions: { type: 'stringList', json: true },
  exclusions: { type: 'stringList', json: true },
  importantInfo: { type: 'stringList', json: true },
  visaInfo: { type: 'text', max: 3000 },
  faqs: { type: 'objectList', shape: { question: 'string', answer: 'text' } },
  isFeatured: { type: 'boolean' },
  isPublished: { type: 'boolean', default: true },
};

export const testimonialFields = {
  name: { type: 'string', required: true, max: 100, label: 'Name' },
  location: { type: 'string', max: 100 },
  destination: { type: 'string', max: 120 },
  packageId: { type: 'int', min: 1 },
  rating: { type: 'int', required: true, min: 1, max: 5, label: 'Rating' },
  review: { type: 'text', required: true, max: 1500, label: 'Review' },
  image: { type: 'url' },
  isDemo: { type: 'boolean' },
  isPublished: { type: 'boolean', default: true },
  sortOrder: { type: 'int' },
};

export const bannerFields = {
  title: { type: 'string', required: true, max: 160, label: 'Title' },
  subtitle: { type: 'string', max: 300 },
  image: { type: 'url', required: true, label: 'Image' },
  ctaLabel: { type: 'string', max: 40 },
  ctaLink: { type: 'url' },
  placement: { type: 'string', enum: ['hero', 'promo'] },
  isActive: { type: 'boolean', default: true },
  sortOrder: { type: 'int' },
};

const contactBase = {
  fullName: { type: 'string', required: true, min: 2, max: 100, label: 'Full name' },
  email: { type: 'email', required: true, label: 'Email' },
  phone: { type: 'phone', required: true, label: 'Mobile number' },
};

export const bookingEnquiryFields = {
  ...contactBase,
  packageId: { type: 'int', required: true, min: 1, label: 'Package' },
  travelDate: { type: 'date', required: true, label: 'Travel date' },
  adults: { type: 'int', required: true, min: 1, max: 50, label: 'Adults' },
  children: { type: 'int', min: 0, max: 50 },
  departureCity: { type: 'string', max: 100 },
  message: { type: 'text', max: 2000 },
};

export const TRAVEL_TYPES = ['Adventure', 'Honeymoon', 'Family', 'Group', 'Weekend Getaway', 'Solo', 'Business + Leisure', 'Other'];

export const customTripFields = {
  ...contactBase,
  destination: { type: 'string', required: true, max: 120, label: 'Destination' },
  departureCity: { type: 'string', required: true, max: 100, label: 'Departure city' },
  travelDate: { type: 'date', required: true, label: 'Travel date' },
  returnDate: { type: 'date', required: true, label: 'Return date' },
  adults: { type: 'int', required: true, min: 1, max: 50, label: 'Adults' },
  children: { type: 'int', min: 0, max: 50 },
  budget: { type: 'string', required: true, max: 60, label: 'Budget per person' },
  travelType: { type: 'string', required: true, enum: TRAVEL_TYPES, label: 'Travel type' },
  message: { type: 'text', max: 2000 },
};

export const contactFields = {
  ...contactBase,
  subject: { type: 'string', required: true, max: 150, label: 'Subject' },
  message: { type: 'text', required: true, min: 10, max: 3000, label: 'Message' },
};
