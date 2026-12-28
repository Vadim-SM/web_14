import { renderCatalogState } from './catalog-view.js';
import type { CatalogView } from './catalog-view.js';
import { applyFilters } from './collection.js';
import type { ExerciseService } from './exercise-service.js';
import { describeError, toListState } from './load-state.js';
import type { FilterState } from './types/filter-state.js';

export async function loadCatalog(
  service: ExerciseService, view: CatalogView, filters: FilterState, signal: AbortSignal,
): Promise<void> {
  renderCatalogState(view, { status: 'loading' }, filters);
  try {
    const found = await service.searchItems(filters.query, signal);
    if (signal.aborted) return;
    const items = applyFilters(found, { ...filters, query: '' });
    renderCatalogState(view, toListState(items), filters);
  } catch (error) {
    if (signal.aborted) return;
    console.error(error);
    renderCatalogState(view, { status: 'error', ...describeError(error) }, filters);
  }
}
