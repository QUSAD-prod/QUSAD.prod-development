import { productPath, publicProducts } from '../src/data/independent.ts';
import type { Locale } from './model.ts';

export function productNavigation(id: string, lang: Locale, current: 'product' | 'case') {
  const ru = lang === 'ru';
  const items = [
    ['product', productPath(id), ru ? 'О продукте' : 'Product'],
    ['case', 'projects/' + id + '/', ru ? 'Кейс разработки' : 'Case study'],
  ];
  return `<nav class="product-switch" aria-label="${ru ? 'Продукт и разработка' : 'Product and development'}">
    ${items.map(([view, path, label]) => `<a href="/${lang}/${path}"${current === view ? ' aria-current="page"' : ''}>${label}</a>`).join('')}
  </nav>`;
}

// Older editorial revisions linked MagicFlipper directly to its case.
export function productListingPath(path: string) {
  const product = publicProducts.find(item => path === 'projects/' + item.id + '/');
  return product ? productPath(product.id) : path;
}
