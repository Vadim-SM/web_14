import { requireElement } from './dom.js';
import { FEEDBACK_RULES } from './validators.js';
import { attachValidation, clearAllErrors, createFieldHandlers, createRuleMap, hideErrorSummary, renderErrorSummary, validateForm, } from './form-validation.js';
import { getNow, getToday } from './clock.js';
const form = requireElement('#feedback-form', HTMLFormElement);
const summary = requireElement('#feedback-summary', HTMLElement);
const status = requireElement('#feedback-status', HTMLElement);
const rules = createRuleMap(FEEDBACK_RULES);
const getContext = () => ({ items: [], currentId: null, today: getToday(), now: getNow() });
attachValidation(form, createFieldHandlers(form, rules, {}, getContext));
form.addEventListener('submit', (event) => {
    event.preventDefault();
    status.textContent = '';
    const errors = validateForm(form, rules, getContext());
    if (errors.length > 0) {
        renderErrorSummary(summary, errors);
        return;
    }
    hideErrorSummary(summary);
    form.reset();
    status.textContent = 'Дякуємо! Відгук надіслано.';
});
form.addEventListener('reset', () => {
    clearAllErrors(form);
    hideErrorSummary(summary);
});
//# sourceMappingURL=feedback.js.map