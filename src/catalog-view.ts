import { updateFavoritesCount } from './actions.js';
import { renderCatalog } from './catalog.js';
import { calculateStats, countByCategory, countByLevel } from './collection.js';
import { categoryLabel, pluralize } from './format.js';
import type { LoadState } from './load-state.js';
import { renderStats } from './stats.js';
import type { Exercise } from './types/exercise.js';
import type { FilterState } from './types/filter-state.js';

export interface CatalogView {
  list: HTMLElement;
  template: HTMLTemplateElement;
  skeleton: HTMLTemplateElement;
  status: HTMLElement;
  stats: HTMLElement;
  counter: HTMLElement;
  empty: HTMLElement;
  emptyText: HTMLElement;
  reset: HTMLButtonElement;
  error: HTMLElement;
  errorText: HTMLElement;
  retry: HTMLButtonElement;
}

const FORMS = { one: 'вправу', few: 'вправи', many: 'вправ', other: 'вправи' };

function emptyMessage({ query, category }: FilterState): string {
  const group = category === 'all' ? '' : ` у групі «${categoryLabel(category)}»`;
  if (query.trim() !== '') return `За запитом «${query.trim()}»${group} нічого не знайдено.`;
  return group === '' ? 'Каталог поки порожній.' : `Немає вправ${group}.`;
}

export function renderCatalogState(
  view: CatalogView, state: LoadState<readonly Exercise[]>, filters: FilterState,
): void {
  const { list, stats, status } = view;
  const loading = state.status === 'loading';
  list.setAttribute('aria-busy', String(loading));
  list.hidden = state.status === 'empty' || state.status === 'error';
  view.empty.hidden = state.status !== 'empty';
  view.error.hidden = state.status !== 'error';
  view.retry.hidden = state.status !== 'error' || !state.canRetry;
  const items = state.status === 'success' ? state.data : [];
  renderStats(calculateStats(items), countByCategory(items), countByLevel(items), stats);
  // Резервуємо місце під ті самі підписи, але не показуємо хибних нулів.
  if (loading || state.status === 'error') {
    for (const value of stats.querySelectorAll('dd')) value.textContent = '—';
  }
  switch (state.status) {
    case 'loading':
      status.textContent = 'Завантаження…';
      list.replaceChildren(...Array.from({ length: 6 }, () => view.skeleton.content.cloneNode(true)));
      break;
    case 'success':
      renderCatalog(state.data, list, view.template, filters.query);
      status.textContent = `Знайдено ${items.length} ${pluralize(items.length, FORMS)}`;
      break;
    case 'empty':
      list.replaceChildren();
      status.textContent = 'Нічого не знайдено';
      view.emptyText.textContent = emptyMessage(filters);
      view.reset.hidden = filters.query.trim() === '' && filters.category === 'all';
      break;
    case 'error':
      list.replaceChildren();
      status.textContent = 'Помилка завантаження';
      view.errorText.textContent = state.message;
      break;
    default: {
      const unreachable: never = state;
      return unreachable;
    }
  }
  updateFavoritesCount(list, view.counter);
}
