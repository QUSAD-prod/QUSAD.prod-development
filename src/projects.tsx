import './services';
import { setupFilters } from './utils/projectFilters';
import { setupGallery } from './utils/projectGallery';

const gallery = document.querySelector<HTMLElement>('.case-gallery');
if (gallery) setupGallery(gallery);

const catalog = document.querySelector<HTMLElement>('.project-catalog');
if (catalog) setupFilters(catalog);
