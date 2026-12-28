import { requireElement } from './dom.js';
import { getFields, isFormField } from './form-fields.js';
import { getNativeMessage } from './messages.js';
export function createRuleMap(rules) {
    return new Map(Object.entries(rules));
}
export function getControls(form) {
    const seen = new Set();
    return getFields(form).filter((field) => {
        if (field.name === '' || field.type === 'hidden' || seen.has(field.name)) {
            return false;
        }
        seen.add(field.name);
        return true;
    });
}
export function findControl(form, name) {
    return getControls(form).find((field) => field.name === name);
}
const elementsOf = (form, name) => getFields(form).filter((field) => field.name === name);
export function collectValues(form) {
    const values = {};
    for (const [name, value] of new FormData(form)) {
        if (typeof value === 'string') {
            values[name] = value;
        }
    }
    return values;
}
function readValue(field, form) {
    if (field instanceof HTMLInputElement && field.type === 'radio') {
        const group = form.elements.namedItem(field.name);
        return group instanceof RadioNodeList ? group.value : '';
    }
    if (field instanceof HTMLInputElement && field.type === 'checkbox') {
        return field.checked ? field.value : '';
    }
    return field.value;
}
export function validateField(field, form, rules, context) {
    field.setCustomValidity('');
    const nativeMessage = getNativeMessage(field);
    if (nativeMessage !== '') {
        return nativeMessage;
    }
    for (const rule of rules.get(field.name) ?? []) {
        const message = rule(readValue(field, form), context);
        if (message !== '') {
            field.setCustomValidity(message);
            return message;
        }
    }
    return '';
}
function setErrorText(form, name, message) {
    const target = form.querySelector(`[data-error-for="${name}"]`);
    if (target !== null) {
        target.textContent = message;
    }
}
export function showFieldError(form, field, message) {
    setErrorText(form, field.name, message);
    elementsOf(form, field.name).forEach((el) => el.setAttribute('aria-invalid', 'true'));
}
export function clearFieldError(form, field) {
    setErrorText(form, field.name, '');
    elementsOf(form, field.name).forEach((el) => el.removeAttribute('aria-invalid'));
}
export function clearAllErrors(form) {
    getControls(form).forEach((field) => {
        field.setCustomValidity('');
        clearFieldError(form, field);
    });
}
export function validateForm(form, rules, context) {
    const fullContext = { ...context, values: collectValues(form) };
    const errors = [];
    for (const field of getControls(form)) {
        const message = validateField(field, form, rules, fullContext);
        if (message === '') {
            clearFieldError(form, field);
        }
        else {
            showFieldError(form, field, message);
            errors.push({ field, message });
        }
    }
    return errors;
}
function getFieldLabel(field) {
    if (field instanceof HTMLInputElement && field.type === 'radio') {
        return field.closest('fieldset')?.querySelector('legend')?.textContent?.trim() ?? field.name;
    }
    return field.labels?.[0]?.textContent?.trim() ?? field.name;
}
export function renderErrorSummary(summary, errors) {
    const doc = summary.ownerDocument;
    requireElement('[data-summary-title]', HTMLElement, summary).textContent = `У формі є помилки: ${errors.length}`;
    requireElement('[data-summary-list]', HTMLElement, summary).replaceChildren(...errors.map(({ field, message }) => {
        const item = doc.createElement('li');
        const link = doc.createElement('a');
        link.href = `#${field.id}`;
        link.textContent = `${getFieldLabel(field)}: ${message}`;
        item.append(link);
        return item;
    }));
    summary.hidden = false;
    summary.focus();
}
export function hideErrorSummary(summary) {
    summary.hidden = true;
}
export function createFieldHandlers(form, rules, dependents, getContext) {
    const buildContext = () => ({ ...getContext(), values: collectValues(form) });
    function check(field) {
        const message = validateField(field, form, rules, buildContext());
        if (message === '') {
            clearFieldError(form, field);
        }
        else {
            showFieldError(form, field, message);
        }
    }
    function recheckDependents(field) {
        for (const name of dependents[field.name] ?? []) {
            const dependent = findControl(form, name);
            if (dependent !== undefined && dependent.getAttribute('aria-invalid') === 'true') {
                check(dependent);
            }
        }
    }
    function controlOf(event) {
        const target = event.target;
        return target instanceof Element && isFormField(target) && target.name !== ''
            ? findControl(form, target.name)
            : undefined;
    }
    return {
        focusout(event) {
            const field = controlOf(event);
            if (field !== undefined) {
                check(field);
                recheckDependents(field);
            }
        },
        input(event) {
            const field = controlOf(event);
            if (field !== undefined && field.getAttribute('aria-invalid') === 'true') {
                check(field);
                recheckDependents(field);
            }
        },
        change(event) {
            const field = controlOf(event);
            if (field !== undefined && ['radio', 'checkbox', 'select-one'].includes(field.type)) {
                check(field);
                recheckDependents(field);
            }
        },
    };
}
export function attachValidation(form, handlers) {
    form.noValidate = true;
    form.addEventListener('focusout', handlers.focusout);
    form.addEventListener('input', handlers.input);
    form.addEventListener('change', handlers.change);
}
//# sourceMappingURL=form-validation.js.map