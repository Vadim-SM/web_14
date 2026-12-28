import { items } from './data.js';
import { requireElement } from './dom.js';
import { ADMIN_RULES, DEPENDENTS } from './validators.js';
import { attachValidation, clearAllErrors, createFieldHandlers, createRuleMap, findControl, hideErrorSummary, renderErrorSummary, showFieldError, validateForm, } from './form-validation.js';
import { formDataToItem } from './form-data.js';
import { renderPreview } from './preview.js';
import { getNow, getToday } from './clock.js';
const form = requireElement('#add-form', HTMLFormElement);
const summary = requireElement('#error-summary', HTMLElement);
const status = requireElement('#form-status', HTMLElement);
const preview = {
    section: requireElement('#preview', HTMLElement),
    list: requireElement('#preview-card', HTMLUListElement),
    json: requireElement('#preview-json', HTMLElement),
    template: requireElement('#card-template', HTMLTemplateElement),
};
const rules = createRuleMap(ADMIN_RULES);
const getContext = () => ({ items, currentId: null, today: getToday(), now: getNow() });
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
    const result = formDataToItem(new FormData(form));
    if (!result.ok) {
        status.textContent = '';
        preview.section.hidden = true;
        const field = findControl(form, result.field);
        if (field !== undefined) {
            showFieldError(form, field, 'Недопустиме значення. Оберіть значення зі списку.');
            field.focus();
        }
        return;
    }
    hideErrorSummary(summary);
    renderPreview({ id: crypto.randomUUID(), ...result.item }, preview);
    status.textContent = 'Дані коректні. Нижче показано попередній перегляд нової вправи.';
});
form.addEventListener('reset', () => {
    clearAllErrors(form);
    hideErrorSummary(summary);
    status.textContent = '';
    preview.section.hidden = true;
});
//# sourceMappingURL=admin-page.js.map