import { withSource } from './navigation.js';
import { categoryLabels, levels } from './data.js';
import { requireElement } from './dom.js';
import { buildDetailsUrl, buildImageSources, formatDate, formatDuration, formatReps } from './format.js';
import { createHighlightedText } from './highlight.js';
import type { Exercise } from './types/exercise.js';

export function createCard(item: Exercise, template: HTMLTemplateElement, query = ''): HTMLElement {
  const fragment = document.importNode(template.content, true);
  const card = requireElement('.card', HTMLElement, fragment);
  const field = <T extends Element>(name: string, type: new () => T): T =>
    requireElement(`[data-field="${name}"]`, type, card);
  const level = levels[item.level];

  card.dataset.id = item.id;
  card.dataset.category = item.category;

  const link = requireElement('.card__link', HTMLAnchorElement, card);
  link.replaceChildren(...createHighlightedText(item.title, query));
  link.href = withSource(buildDetailsUrl(item.id), new URL(document.baseURI));

  const image = requireElement('.card__image', HTMLImageElement, card);
  const sources = buildImageSources(item.image);
  image.src = sources.src;
  if (sources.srcset === '') {
    image.removeAttribute('srcset');
    image.removeAttribute('sizes');
  } else {
    image.srcset = sources.srcset;
    image.sizes = '(max-width: 600px) 100vw, 400px';
  }
  image.alt = item.imageAlt;

  field('category', HTMLElement).textContent = categoryLabels[item.category];
  const date = field('date', HTMLTimeElement);
  date.textContent = formatDate(item.addedAt);
  date.dateTime = item.addedAt;
  const state = field('state', HTMLElement);
  state.dataset.done = String(item.done);
  state.textContent = item.done ? 'Виконано' : 'Ще не виконано';
  field('description', HTMLParagraphElement).replaceChildren(...createHighlightedText(item.description, query));
  const full = field('full', HTMLParagraphElement);
  full.textContent = item.fullDescription;
  full.id = `description-${item.id}`;
  const duration = field('duration', HTMLDataElement);
  duration.value = String(item.duration);
  duration.textContent = formatDuration(item.duration);
  const reps = field('reps', HTMLDataElement);
  reps.value = String(item.reps);
  reps.textContent = formatReps(item.reps);
  const levelElement = field('level', HTMLElement);
  levelElement.className = `level level--${level.step}`;
  levelElement.textContent = level.label;
  requireElement('[data-action="toggle-description"]', HTMLButtonElement, card)
    .setAttribute('aria-controls', `description-${item.id}`);

  return card;
}
