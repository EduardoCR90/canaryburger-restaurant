export const categoryIndex = 'categorias';
export const fullMenu = 'toda-la-carta';

// Public URLs already assigned to the CanaryBurger pilot are independent of
// the editable title, translated names and the position in Sanity.
const canaryBurgerAnchors = new Map([
  ['TTinP94Kg6tPCyT6nSefDm', 'smash-burgers'],
  ['cTU41xWA94lxe7FPX3ltTi', 'signature-burgers'],
  ['LdS8tB4RgVaAQJSthqvV3H', 'entrantes'],
  ['cTU41xWA94lxe7FPX3m42A', 'opciones-vegetarianas'],
  ['LdS8tB4RgVaAQJSthqvatJ', 'postres'],
  ['cTU41xWA94lxe7FPX3mD1T', 'bebidas'],
]);

/** @param {{_id: string, name: string}} category */
export function categoryAnchor(category) {
  const title = category.name
    .normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/g, '');
  const id = encodeURIComponent(category._id);
  // Reserved -- separates the immutable ID from a readable (possibly renamed) label.
  return canaryBurgerAnchors.get(category._id) ?? ((title || 'categoria') + '--' + id);
}

/**
 * @param {string} hash
 * @param {readonly {id: string, anchor: string}[]} categories
 */
export function menuDestination(hash, categories) {
  if (!hash || hash === '#' + categoryIndex) return { view: 'categories' };
  if (hash === '#' + fullMenu) return { view: 'all' };
  const key = hash.slice(1);
  const marker = key.indexOf('--');
  const persistedId = marker === -1 ? null : key.slice(marker + 2);
  const category = categories.find(({ id, anchor }) =>
    key === anchor || key === 'categoria-' + id || (persistedId !== null && anchor.endsWith('--' + persistedId)),
  );
  return category ? { view: 'category', id: category.id } : null;
}
