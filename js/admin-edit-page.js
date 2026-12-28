import { items } from './data.js';
import { requireElement } from './dom.js';
import { lookupItem } from './collection.js';
import { ADMIN_RULES, DEPENDENTS } from './validators.js';
import { attachValidation, clearAllErrors, createFieldHandlers, createRuleMap, findControl, hideErrorSummary, renderErrorSummary, showFieldError, validateForm, } from './form-validation.js';
import { fillForm, formDataToItem } from './form-data.js';
import { renderPreview } from './preview.js';
import { getNow, getToday } from './clock.js';
const form = requireElement('#edit-form', HTMLFormElement);
const summary = requireElement('#error-summary', HTMLElement);
const status = requireElement('#form-status', HTMLElement);
const content = requireElement('#edit-content', HTMLElement);
const notFound = requireElement('#not-found', HTMLElement);
const heading = requireElement('#edit-title', HTMLHeadingElement);
const crumb = requireElement('#crumb-current', HTMLLIElement);
const preview = {
    section: requireElement('#preview', HTMLElement),
    list: requireElement('#preview-card', HTMLUListElement),
    json: requireElement('#preview-json', HTMLElement),
    template: requireElement('#card-template', HTMLTemplateElement),
};
const id = new URLSearchParams(window.location.search).get('id');
const result = lookupItem(items, id);
switch (result.status) {
    case 'not-found':
        document.title = 'Вправу не знайдено – Каталог вправ';
        heading.textContent = 'Вправу не знайдено';
        crumb.textContent = 'Не знайдено';
        notFound.hidden = false;
        break;
    case 'found': {
        const item = result.item;
        document.title = `Редагування: ${item.title} – Каталог вправ`;
        heading.textContent = `Редагування: ${item.title}`;
        crumb.textContent = `Редагування: ${item.title}`;
        content.hidden = false;
        fillForm(form, item, document.baseURI);
        const rules = createRuleMap(ADMIN_RULES);
        const getContext = () => ({ items, currentId: item.id, today: getToday(), now: getNow() });
        attachValidation(form, createFieldHandlers(form, rules, DEPENDENTS, getContext));
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            const errors = validateForm(form, rules, getContext());
            if (errors.length > 0) {
                status.textContent = '';
                preview.section.hidden = true;
                renderErrorSummary(summary, errors);
                return;
            }
            const parsed = formDataToItem(new FormData(form));
            if (!parsed.ok) {
                status.textContent = '';
                preview.section.hidden = true;
                const field = findControl(form, parsed.field);
                if (field !== undefined) {
                    showFieldError(form, field, 'Недопустиме значення. Оберіть значення зі списку.');
                    field.focus();
                }
                return;
            }
            hideErrorSummary(summary);
            renderPreview({ id: item.id, ...parsed.item }, preview);
            status.textContent = 'Зміни коректні. Нижче показано попередній перегляд.';
        });
        form.addEventListener('reset', (event) => {
            event.preventDefault();
            fillForm(form, item, document.baseURI);
            clearAllErrors(form);
            hideErrorSummary(summary);
            status.textContent = '';
            preview.section.hidden = true;
        });
        break;
    }
    default: {
        const unreachable = result;
        throw new Error(`Невідомий результат ${String(unreachable)}`);
    }
}
//# sourceMappingURL=admin-edit-page.js.map