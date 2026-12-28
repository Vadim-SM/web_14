import { isFormField } from './form-fields.js';
import { isCategory, isLevel } from './guards.js';
import { parseOptionalNumber, readText } from './form-values.js';
import type { Exercise, NewExercise } from './types/exercise.js';

export type ParseResult =
  | { ok: true; item: NewExercise }
  | { ok: false; field: keyof NewExercise };

export function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function formDataToItem(data: FormData): ParseResult {
  const category = readText(data, 'category');
  if (!isCategory(category)) {
    return { ok: false, field: 'category' };
  }
  const level = readText(data, 'level');
  if (!isLevel(level)) {
    return { ok: false, field: 'level' };
  }
  const duration = parseOptionalNumber(readText(data, 'duration'));
  if (duration === null) {
    return { ok: false, field: 'duration' };
  }
  const reps = parseOptionalNumber(readText(data, 'reps'));
  if (reps === null) {
    return { ok: false, field: 'reps' };
  }
  const title = normalizeText(readText(data, 'title'));
  const description = normalizeText(readText(data, 'description'));
  const image = normalizeText(readText(data, 'image'));
  return {
    ok: true,
    item: {
      title,
      code: normalizeText(readText(data, 'code')),
      category,
      level,
      duration,
      reps,
      addedAt: readText(data, 'addedAt'),
      description,
      fullDescription: description,
      done: data.has('done'),
      image: image === '' ? null : image,
      imageAlt: `Зображення вправи «${title}»`,
      programLevels: [],
    },
  };
}

function setValue(form: HTMLFormElement, name: string, value: string): void {
  const field = form.elements.namedItem(name);
  if (field instanceof RadioNodeList) {
    field.value = value;
  } else if (field !== null && isFormField(field)) {
    field.value = value;
  }
}

export function fillForm(form: HTMLFormElement, item: Exercise, baseUrl: string): void {
  const imageUrl = item.image === null ? '' : new URL(`${item.image}-800.jpg`, baseUrl).href;
  setValue(form, 'title', item.title);
  setValue(form, 'code', item.code);
  setValue(form, 'category', item.category);
  setValue(form, 'image', imageUrl);
  setValue(form, 'level', item.level);
  setValue(form, 'duration', String(item.duration));
  setValue(form, 'reps', String(item.reps));
  setValue(form, 'addedAt', item.addedAt);
  setValue(form, 'description', item.description);
  setValue(form, 'id', item.id);
  const done = form.elements.namedItem('done');
  if (done instanceof HTMLInputElement) {
    done.checked = item.done;
  }
}
