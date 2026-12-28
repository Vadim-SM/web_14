import { createCard } from './card.js';
import type { Exercise } from './types/exercise.js';

export function renderCatalog(
  items: readonly Exercise[], list: HTMLElement, template: HTMLTemplateElement, query: string,
): void {
  list.replaceChildren(...items.map((item) => {
    const row = list.ownerDocument.createElement('li');
    row.append(createCard(item, template, query));
    return row;
  }));
}
