import { isCategory, isLevel } from './guards.js';
import type { Exercise, ProgramLevel } from './types/exercise.js';
import type { Review } from './types/review.js';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDateString(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isInteger(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

function isProgramLevel(value: unknown): value is ProgramLevel {
  return isRecord(value)
    && typeof value['level'] === 'string'
    && typeof value['sets'] === 'number'
    && typeof value['reps'] === 'number';
}

export function isExercise(value: unknown): value is Exercise {
  if (!isRecord(value)) {
    return false;
  }
  const { id, title, code, category, level, duration, reps, addedAt, done,
    description, fullDescription, image, imageAlt, programLevels } = value;
  if (!Array.isArray(programLevels)) {
    return false;
  }
  const levels: readonly unknown[] = programLevels;
  return typeof id === 'string' && typeof title === 'string' && typeof code === 'string'
    && typeof category === 'string' && isCategory(category)
    && typeof level === 'string' && isLevel(level)
    && isInteger(duration, 5, 600) && isInteger(reps, 1, 100)
    && isDateString(addedAt) && typeof done === 'boolean'
    && typeof description === 'string' && typeof fullDescription === 'string'
    && (image === null || typeof image === 'string') && typeof imageAlt === 'string'
    && levels.every(isProgramLevel);
}

export function isReview(value: unknown): value is Review {
  return isRecord(value)
    && typeof value['id'] === 'string'
    && typeof value['itemId'] === 'string'
    && typeof value['author'] === 'string'
    && isInteger(value['rating'], 1, 5)
    && typeof value['text'] === 'string'
    && isDateString(value['createdAt']);
}

export function parseList<T>(
  json: string,
  isItem: (value: unknown) => value is T,
  mode: 'filter' | 'strict' = 'filter',
): T[] {
  const data: unknown = JSON.parse(json);
  if (!Array.isArray(data)) {
    if (mode === 'strict') throw new TypeError('Очікувався масив');
    return [];
  }
  const values: readonly unknown[] = data;
  const items = values.filter(isItem);
  if (mode === 'strict' && items.length !== values.length) {
    throw new TypeError('У списку є некоректний запис');
  }
  return items;
}

export function parseOne<T>(json: string, isItem: (value: unknown) => value is T): T | null {
  const data: unknown = JSON.parse(json);
  return isItem(data) ? data : null;
}
