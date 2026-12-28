import { requireElement } from './dom.js';
import { getFields, isFormField } from './form-fields.js';
import type { FormField } from './form-fields.js';
import { getNativeMessage } from './messages.js';
import type { ValidationContext, Validator } from './types/validation.js';

export interface FieldError {
  field: FormField;
  message: string;
}

export type BaseContext = Omit<ValidationContext, 'values'>;
export type RuleMap = ReadonlyMap<string, readonly Validator[]>;

export interface FieldHandlers {
  focusout: (event: FocusEvent) => void;
  input: (event: Event) => void;
  change: (event: Event) => void;
}

export function createRuleMap(rules: Readonly<Record<string, readonly Validator[]>>): RuleMap {
  return new Map(Object.entries(rules));
}

export function getControls(form: HTMLFormElement): FormField[] {
  const seen = new Set<string>();
  return getFields(form).filter((field) => {
    if (field.name === '' || field.type === 'hidden' || seen.has(field.name)) {
      return false;
    }
    seen.add(field.name);
    return true;
  });
}

export function findControl(form: HTMLFormElement, name: string): FormField | undefined {
  return getControls(form).find((field) => field.name === name);
}

const elementsOf = (form: HTMLFormElement, name: string): FormField[] =>
  getFields(form).filter((field) => field.name === name);

export function collectValues(form: HTMLFormElement): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [name, value] of new FormData(form)) {
    if (typeof value === 'string') {
      values[name] = value;
    }
  }
  return values;
}

function readValue(field: FormField, form: HTMLFormElement): string {
  if (field instanceof HTMLInputElement && field.type === 'radio') {
    const group = form.elements.namedItem(field.name);
    return group instanceof RadioNodeList ? group.value : '';
  }
  if (field instanceof HTMLInputElement && field.type === 'checkbox') {
    return field.checked ? field.value : '';
  }
  return field.value;
}

export function validateField(
  field: FormField,
  form: HTMLFormElement,
  rules: RuleMap,
  context: ValidationContext,
): string {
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

function setErrorText(form: HTMLFormElement, name: string, message: string): void {
  const target = form.querySelector(`[data-error-for="${name}"]`);
  if (target !== null) {
    target.textContent = message;
  }
}

export function showFieldError(form: HTMLFormElement, field: FormField, message: string): void {
  setErrorText(form, field.name, message);
  elementsOf(form, field.name).forEach((el) => el.setAttribute('aria-invalid', 'true'));
}

export function clearFieldError(form: HTMLFormElement, field: FormField): void {
  setErrorText(form, field.name, '');
  elementsOf(form, field.name).forEach((el) => el.removeAttribute('aria-invalid'));
}

export function clearAllErrors(form: HTMLFormElement): void {
  getControls(form).forEach((field) => {
    field.setCustomValidity('');
    clearFieldError(form, field);
  });
}

export function validateForm(form: HTMLFormElement, rules: RuleMap, context: BaseContext): FieldError[] {
  const fullContext: ValidationContext = { ...context, values: collectValues(form) };
  const errors: FieldError[] = [];
  for (const field of getControls(form)) {
    const message = validateField(field, form, rules, fullContext);
    if (message === '') {
      clearFieldError(form, field);
    } else {
      showFieldError(form, field, message);
      errors.push({ field, message });
    }
  }
  return errors;
}

function getFieldLabel(field: FormField): string {
  if (field instanceof HTMLInputElement && field.type === 'radio') {
    return field.closest('fieldset')?.querySelector('legend')?.textContent?.trim() ?? field.name;
  }
  return field.labels?.[0]?.textContent?.trim() ?? field.name;
}

export function renderErrorSummary(summary: HTMLElement, errors: readonly FieldError[]): void {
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

export function hideErrorSummary(summary: HTMLElement): void {
  summary.hidden = true;
}

export function createFieldHandlers(
  form: HTMLFormElement,
  rules: RuleMap,
  dependents: Readonly<Record<string, readonly string[]>>,
  getContext: () => BaseContext,
): FieldHandlers {
  const buildContext = (): ValidationContext => ({ ...getContext(), values: collectValues(form) });

  function check(field: FormField): void {
    const message = validateField(field, form, rules, buildContext());
    if (message === '') {
      clearFieldError(form, field);
    } else {
      showFieldError(form, field, message);
    }
  }
  function recheckDependents(field: FormField): void {
    for (const name of dependents[field.name] ?? []) {
      const dependent = findControl(form, name);
      if (dependent !== undefined && dependent.getAttribute('aria-invalid') === 'true') {
        check(dependent);
      }
    }
  }
  function controlOf(event: Event): FormField | undefined {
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

export function attachValidation(form: HTMLFormElement, handlers: FieldHandlers): void {
  form.noValidate = true;
  form.addEventListener('focusout', handlers.focusout);
  form.addEventListener('input', handlers.input);
  form.addEventListener('change', handlers.change);
}
