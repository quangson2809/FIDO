const categoryBanners = [
  { pattern: /\b(vay|dam|dress(?:es)?|skirts?)\b/, image: 'hero-palette-768' },
  {
    pattern: /\b(phu kien|tui|non|mu|accessory|accessories|bags?|hats?)\b/,
    image: 'category-accessories',
  },
  { pattern: /\b(giay|dep|shoes?|sneakers?|footwear)\b/, image: 'category-shoes' },
  { pattern: /\b(quan|pants|jeans|trousers?|shorts)\b/, image: 'category-bottoms' },
  {
    pattern: /\b(ao|shirts?|tees?|tops?|hoodies?|jackets?|blazers?)\b/,
    image: 'category-tops',
  },
  { pattern: /\b(nam|men|menswear)\b/, image: 'hero-details-768' },
  { pattern: /\b(nu|women|womenswear)\b/, image: 'hero-palette-768' },
];

export function resolveCategoryBanner(name: string): string {
  const normalized = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
  const image = categoryBanners.find(({ pattern }) => pattern.test(normalized))?.image;
  return `/images/home/${image ?? 'hero-tailoring-768'}.webp`;
}
