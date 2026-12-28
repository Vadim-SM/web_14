import { handleCatalogClick } from './actions.js';
import { loadCatalog } from './catalog-loader.js';
import { readDataSource } from './config.js';
import { createService } from './create-service.js';
import { debounce } from './debounce.js';
import { requireElement } from './dom.js';
import { DEFAULT_STATE, readFilterState } from './filters.js';
import { createLatestRequest } from './latest-request.js';
import { setupNavigation } from './navigation.js';
const url = new URL(window.location.href);
const service = createService(readDataSource(url), url.search);
setupNavigation(url);
const form = requireElement('#filters-form', HTMLFormElement);
const queryInput = requireElement('#query', HTMLInputElement);
const view = {
    list: requireElement('#catalog-list', HTMLUListElement),
    template: requireElement('#card-template', HTMLTemplateElement),
    skeleton: requireElement('#skeleton-template', HTMLTemplateElement),
    status: requireElement('#results-message', HTMLElement),
    stats: requireElement('#stats-list', HTMLElement),
    counter: requireElement('#favorites-count', HTMLElement),
    empty: requireElement('#catalog-empty', HTMLElement),
    emptyText: requireElement('#empty-message', HTMLElement),
    reset: requireElement('#reset-filters', HTMLButtonElement),
    error: requireElement('#catalog-error', HTMLElement),
    errorText: requireElement('#catalog-error-message', HTMLElement),
    retry: requireElement('#catalog-retry', HTMLButtonElement),
};
const nextSignal = createLatestRequest();
const render = (filters, signal) => void loadCatalog(service, view, filters, signal);
const renderFromForm = () => render(readFilterState(new FormData(form)), nextSignal());
const scheduleSearch = debounce((signal) => {
    if (!signal.aborted)
        render(readFilterState(new FormData(form)), signal);
}, 250);
queryInput.addEventListener('input', () => scheduleSearch(nextSignal()));
form.addEventListener('change', (event) => {
    if (event.target !== queryInput)
        renderFromForm();
});
form.addEventListener('submit', (event) => {
    event.preventDefault();
    renderFromForm();
});
form.addEventListener('reset', () => render(DEFAULT_STATE, nextSignal()));
view.retry.addEventListener('click', renderFromForm);
view.reset.addEventListener('click', () => {
    form.reset();
    queryInput.focus();
});
view.list.addEventListener('click', (event) => handleCatalogClick(event, view.list, view.counter));
queryInput.value = url.searchParams.get('search') ?? '';
renderFromForm();
//# sourceMappingURL=main.js.map