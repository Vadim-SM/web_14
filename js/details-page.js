import { handleCatalogClick } from './actions.js';
import { readDataSource } from './config.js';
import { createService } from './create-service.js';
import { loadDetailsPage } from './details-state.js';
import { requireElement } from './dom.js';
import { createLatestRequest } from './latest-request.js';
import { setupNavigation } from './navigation.js';
const url = new URL(window.location.href);
const service = createService(readDataSource(url), url.search);
setupNavigation(url);
const view = {
    refs: {
        title: requireElement('#item-title', HTMLHeadingElement),
        crumb: requireElement('#crumb-current', HTMLLIElement),
        image: requireElement('#item-image', HTMLImageElement),
        caption: requireElement('#item-caption', HTMLElement),
        definitions: requireElement('#item-definitions', HTMLElement),
        description: requireElement('#item-description', HTMLParagraphElement),
        program: requireElement('#item-program', HTMLTableSectionElement),
    },
    content: requireElement('#item-content', HTMLElement),
    notFound: requireElement('#not-found', HTMLElement),
    status: requireElement('#details-status', HTMLElement),
    error: requireElement('#details-error', HTMLElement),
    errorText: requireElement('#details-error-message', HTMLElement),
    retry: requireElement('#details-retry', HTMLButtonElement),
    toc: requireElement('.toc', HTMLElement),
    feedback: requireElement('#feedback', HTMLElement),
    reviews: {
        section: requireElement('#reviews', HTMLElement),
        status: requireElement('#reviews-status', HTMLElement),
        list: requireElement('#reviews-list', HTMLElement),
    },
    related: {
        section: requireElement('#related', HTMLElement),
        list: requireElement('#related-list', HTMLElement),
        template: requireElement('#card-template', HTMLTemplateElement),
    },
};
const counter = requireElement('#favorites-count', HTMLElement);
const nextSignal = createLatestRequest();
const render = () => void loadDetailsPage(service, view, url.searchParams.get('id'), nextSignal());
view.retry.addEventListener('click', render);
view.related.list.addEventListener('click', (event) => handleCatalogClick(event, view.related.list, counter));
render();
//# sourceMappingURL=details-page.js.map