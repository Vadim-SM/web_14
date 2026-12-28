import { createCard } from './card.js';
import type { Exercise } from './types/exercise.js';

export interface PreviewRefs {
  section: HTMLElement;
  list: HTMLElement;
  json: HTMLElement;
  template: HTMLTemplateElement;
}

export function renderPreview(item: Exercise, refs: PreviewRefs): void {
  const element = refs.list.ownerDocument.createElement('li');
  element.append(createCard(item, refs.template));
  refs.list.replaceChildren(element);
  refs.json.textContent = JSON.stringify(item, null, 2);
  refs.section.hidden = false;
}
