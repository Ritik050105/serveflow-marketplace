/**
 * Maps each individual service name (and category fallback) to its own
 * unique photorealistic editorial image served from `/images/`.
 */
const SERVICE_NAME_IMAGE_MAP: Record<string, string> = {
  'AC Gas Refill & Leak Check': '/images/cat-ac.jpg',
  'Split AC Foam-Jet Service': '/images/svc-ac-foam.jpg',
  'Ceiling Fan & Light Fixture Setup': '/images/svc-ceiling-fan.jpg',
  'Switchboard & Socket Installation': '/images/cat-electrical.jpg',
  'Deep Home Cleaning (2 BHK)': '/images/cat-cleaning.jpg',
  'Sofa & Upholstery Shampooing': '/images/svc-sofa-cleaning.jpg',
  'Bathroom Drain Unclogging': '/images/svc-drain-unclog.jpg',
  'Tap, Sink & Pipe Leak Repair': '/images/cat-plumbing.jpg',
};

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  'Home Cleaning': '/images/cat-cleaning.jpg',
  Cleaning: '/images/cat-cleaning.jpg',
  Plumbing: '/images/cat-plumbing.jpg',
  Electrician: '/images/cat-electrical.jpg',
  Electrical: '/images/cat-electrical.jpg',
  'AC Repair': '/images/cat-ac.jpg',
  'Appliance Repair': '/images/cat-ac.jpg',
  Carpentry: '/images/cat-carpentry.jpg',
};

export function getServiceImage(serviceName: string, category: string): string {
  return (
    SERVICE_NAME_IMAGE_MAP[serviceName] ??
    CATEGORY_IMAGE_MAP[category] ??
    '/images/cat-cleaning.jpg'
  );
}

export function getCategoryImage(category: string): string {
  return CATEGORY_IMAGE_MAP[category] ?? '/images/cat-cleaning.jpg';
}
