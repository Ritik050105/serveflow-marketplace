/**
 * Maps service categories to curated photorealistic editorial thumbnails
 * served from `/images/`. Falls back to the home cleaning hero photo.
 */
const CATEGORY_IMAGE_MAP: Record<string, string> = {
  'Home Cleaning': '/images/cat-cleaning.jpg',
  Cleaning: '/images/cat-cleaning.jpg',
  Plumbing: '/images/cat-plumbing.jpg',
  Electrician: '/images/cat-electrical.jpg',
  Electrical: '/images/cat-electrical.jpg',
  'AC Repair': '/images/cat-ac.jpg',
  Carpentry: '/images/cat-carpentry.jpg',
};

export function getCategoryImage(category: string): string {
  return CATEGORY_IMAGE_MAP[category] ?? '/images/cat-cleaning.jpg';
}
