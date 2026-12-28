import { requireElement } from './dom.js';
import { pluralize } from './format.js';
export const CARD_ACTIONS = ['favorite', 'toggle-description'];
const FORMS = { one: 'вправа', few: 'вправи', many: 'вправ', other: 'вправи' };
export function isCardAction(value) {
    return CARD_ACTIONS.some((action) => action === value);
}
export function updateFavoritesCount(list, counter) {
    const count = list.querySelectorAll('[data-action="favorite"][aria-pressed="true"]').length;
    counter.textContent = `У вибраному ${count} ${pluralize(count, FORMS)}`;
}
function toggleFavorite(button) {
    const pressed = button.getAttribute('aria-pressed') === 'true';
    button.setAttribute('aria-pressed', String(!pressed));
    button.textContent = pressed ? 'У вибране' : 'У вибраному';
}
function toggleDescription(button, card) {
    const expanded = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!expanded));
    button.textContent = expanded ? 'Показати опис' : 'Сховати опис';
    requireElement('.card__full', HTMLElement, card).hidden = expanded;
}
function runAction(action, button, card) {
    switch (action) {
        case 'favorite':
            toggleFavorite(button);
            break;
        case 'toggle-description':
            toggleDescription(button, card);
            break;
        default: {
            const unreachable = action;
            throw new Error(`Невідома дія ${String(unreachable)}`);
        }
    }
}
export function handleCatalogClick(event, list, counter) {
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
//# sourceMappingURL=actions.js.map