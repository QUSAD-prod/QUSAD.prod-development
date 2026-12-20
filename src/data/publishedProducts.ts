import type { Localized, Project } from '../types';
import { publicProducts } from './independent';

type Product = Pick<Project,'id'|'title'|'description'|'icon'|'links'> & { attribution: Localized };
const data = document.documentElement.dataset.products;
export const publishedProducts: Product[] = data ? JSON.parse(data) : publicProducts;
