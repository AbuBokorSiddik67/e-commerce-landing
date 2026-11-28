export const ADMIN_SECTIONS = [
  'Overview',
  'Orders',
  'Products',
  'Collections',
  'Categories',
  'Marketing & SEO',
  'Settings',
] as const;

export type AdminSection = (typeof ADMIN_SECTIONS)[number];

export function adminSectionSlug(section: string) {
  return section
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function adminSectionFromSlug(
  slug: string | null | undefined,
): AdminSection {
  if (!slug) return 'Overview';
  const normalized = slug.trim().toLowerCase();
  return (
    ADMIN_SECTIONS.find(
      (section) => adminSectionSlug(section) === normalized,
    ) ?? 'Overview'
  );
}
