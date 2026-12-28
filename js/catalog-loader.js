import { renderCatalogState } from './catalog-view.js';
import { applyFilters } from './collection.js';
import { describeError, toListState } from './load-state.js';
export async function loadCatalog(service, view, filters, signal) {
    renderCatalogState(view, { status: 'loading' }, filters);
    try {
        const found = await service.searchItems(filters.query, signal);
        if (signal.aborted)
            return;
        const items = applyFilters(found, { ...filters, query: '' });
        renderCatalogState(view, toListState(items), filters);
    }
    catch (error) {
        if (signal.aborted)
            return;
        console.error(error);
        renderCatalogState(view, { status: 'error', ...describeError(error) }, filters);
    }
}
//# sourceMappingURL=catalog-loader.js.map