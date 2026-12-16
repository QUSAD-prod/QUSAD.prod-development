import './services';
import { setupGallery } from './utils/projectGallery';

const gallery = document.querySelector<HTMLElement>('.case-gallery');
if (gallery) setupGallery(gallery);

// Case pages already contain their content and need no React catalogue or project dataset.
const root = document.getElementById('root');
if (root) void import('./projectCatalog').then(({ mountCatalog })=>mountCatalog(root));
