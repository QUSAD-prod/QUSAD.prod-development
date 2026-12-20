import { reducedMotion } from './motion';

export function setupFilters(catalog: HTMLElement) {
  const grid = catalog.querySelector('.projects-grid')!;
  const cards = [...grid.querySelectorAll<HTMLLIElement>(':scope > li')];
  const filters = [...catalog.querySelectorAll<HTMLButtonElement>('.project-filter')];
  const select = catalog.querySelector<HTMLSelectElement>('.project-year')!;
  const options = [...select.options];
  const allYears = options[0].text;
  const yearsOf = (card: HTMLLIElement) => (card.dataset.year ?? '').split(' ');
  let kind = 'all';
  let year = '';

  function apply(next: string, requestedYear: string) {
    const group = cards.filter(card => next === 'all' || card.dataset.kind === next);
    const years = new Set(group.flatMap(yearsOf));
    const available = options.filter(option => years.has(option.value));
    kind = next;
    year = years.has(requestedYear) ? requestedYear : '';
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.value === kind)));
    select.disabled = available.length <= 1;
    select.replaceChildren(...(select.disabled ? available : [new Option(allYears, ''), ...available]));
    if (!select.disabled) select.value = year;
    // Keep the grid's :nth-child and :only-child rules aligned with the visible set.
    grid.replaceChildren(...group.filter(card => !year || yearsOf(card).includes(year)));
  }

  function change(next: string, nextYear: string) {
    if (next === kind && nextYear === year) return;
    const commit = () => {
      apply(next, nextYear);
      const url = new URL(location.href);
      if (kind === 'all') url.searchParams.delete('type');
      else url.searchParams.set('type', kind);
      if (year) url.searchParams.set('year', year);
      else url.searchParams.delete('year');
      history.replaceState(history.state, '', url);
    };
    if (document.startViewTransition && !reducedMotion()) document.startViewTransition(commit);
    else commit();
  }

  const params = new URLSearchParams(location.search);
  const initial = filters.find(button => !button.disabled && button.value === params.get('type'))?.value ?? 'all';
  if (initial !== 'all' || params.has('year')) apply(initial, params.get('year') ?? '');
  filters.forEach(button => button.onclick = () => change(button.value, button.value === kind ? year : ''));
  select.onchange = () => change(kind, select.value);
}
