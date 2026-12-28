import { requireElement } from './dom.js';
import { pluralize } from './format.js';

export const CARD_ACTIONS = ['favorite', 'toggle-description'] as const;
export type CardAction = (typeof CARD_ACTIONS)[number];

const FORMS = { one: 'вправа', few: 'вправи', many: 'вправ', other: 'вправи' };

export function isCardAction(value: string | undefined): value is CardAction {
  return CARD_ACTIONS.some((action) => action === value);
}

export function updateFavoritesCount(list: HTMLElement, counter: HTMLElement): void {
  const count = list.querySelectorAll('[data-action="favorite"][aria-pressed="true"]').length;
  counter.textContent = `У вибраному ${count} ${pluralize(count, FORMS)}`;
}

function toggleFavorite(button: HTMLButtonElement): void {
  const pressed = button.getAttribute('aria-pressed') === 'true';
  button.setAttribute('aria-pressed', String(!pressed));
  button.textContent = pressed ? 'У вибране' : 'У вибраному';
}

function toggleDescription(button: HTMLButtonElement, card: Element): void {
  const expanded = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', String(!expanded));
  button.textContent = expanded ? 'Показати опис' : 'Сховати опис';
  requireElement('.card__full', HTMLElement, card).hidden = expanded;
}

function runAction(action: CardAction, button: HTMLButtonElement, card: Element): void {
  switch (action) {
    case 'favorite':
      toggleFavorite(button);
      break;
    case 'toggle-description':
      toggleDescription(button, card);
      break;
    default: {
      const unreachable: never = action;
      throw new Error(`Невідома дія ${String(unreachable)}`);
    }
  }
}

export function handleCatalogClick(event: MouseEvent, list: HTMLElement, counter: HTMLElement): void {
  if (!(event.target instanceof Element)) {
    return;
  }
  const button = event.target.closest('[data-action]');
  if (!(button instanceof HTMLButtonElement) || !list.contains(button)) {
    return;
  }
  const card = button.closest('.card');
  const action = button.dataset.action;
  if (card === null || !isCardAction(action)) {
    return;
  }
  runAction(action, button, card);
  updateFavoritesCount(list, counter);
}
