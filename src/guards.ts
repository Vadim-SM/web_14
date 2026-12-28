import { LEVELS, MUSCLE_GROUPS } from './types/exercise.js';
import type { Level, MuscleGroup } from './types/exercise.js';
import { SORT_KEYS } from './types/filter-state.js';
import type { SortKey } from './types/filter-state.js';

export function isCategory(value: string): value is MuscleGroup {
  return MUSCLE_GROUPS.some((group) => group === value);
}

export function isLevel(value: string): value is Level {
  return LEVELS.some((level) => level === value);
}

export function isCategoryFilter(value: string): value is MuscleGroup | 'all' {
  return value === 'all' || isCategory(value);
}

export function isSortKey(value: string): value is SortKey {
  return SORT_KEYS.some((key) => key === value);
}
