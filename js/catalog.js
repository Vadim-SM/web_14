import { createCard } from './card.js';
export function renderCatalog(items, list, template, query) {
    list.replaceChildren(...items.map((item) => {
        const row = list.ownerDocument.createElement('li');
        row.append(createCard(item, template, query));
        return row;
    }));
}
//# sourceMappingURL=catalog.js.map