import { normalize } from './collection.js';
import { HttpError, isAbortError, NetworkError, NotFoundError, ParseError } from './errors.js';
import type { ExerciseService } from './exercise-service.js';
import { isExercise, isRecord, isReview, parseList, parseOne } from './parse.js';
import type { Exercise, MuscleGroup } from './types/exercise.js';

export type FetchFn = typeof fetch;

export function buildUrl(
  baseUrl: string, path: string, params: Record<string, string> = {},
): URL {
  const url = new URL(path, baseUrl);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url;
}

export function buildSearchParams(query: string): Record<string, string> {
  const needle = normalize(query);
  if (needle === '') return {};
  const or = [{ title: { contains: needle } }, { technique: { contains: needle } }];
  return { _where: JSON.stringify({ or }) };
}

export async function requestText(fetchFn: FetchFn, url: URL, signal?: AbortSignal): Promise<string> {
  try {
    signal?.throwIfAborted();
    const response = await fetchFn(url, { headers: { Accept: 'application/json' }, signal });
    if (!response.ok) throw new HttpError(response.status, url.pathname);
    return await response.text();
  } catch (error) {
    signal?.throwIfAborted();
    if (isAbortError(error) || error instanceof HttpError) throw error;
    throw new NetworkError({ cause: error });
  }
}

// Назви з варіанта 8 перетворюємо на поля наявної моделі картки.
type ApiExercise = Omit<Exercise, 'category' | 'description'> & {
  muscleGroup: MuscleGroup;
  technique: string;
};

function isApiExercise(value: unknown): value is ApiExercise {
  return isRecord(value)
    && isExercise({ ...value, category: value.muscleGroup, description: value.technique });
}

function toExercise({ muscleGroup, technique, ...rest }: ApiExercise): Exercise {
  return { ...rest, category: muscleGroup, description: technique };
}

function parseOrThrow<T>(parse: () => T): T {
  try {
    return parse();
  } catch (error) {
    throw new ParseError({ cause: error });
  }
}

export function createHttpService(baseUrl: string, fetchFn: FetchFn = fetch): ExerciseService {
  async function getList<T>(
    path: string,
    params: Record<string, string>,
    isItem: (value: unknown) => value is T,
    signal?: AbortSignal,
  ): Promise<T[]> {
    const url = buildUrl(baseUrl, path, params);
    const text = await requestText(fetchFn, url, signal);
    return parseOrThrow(() => parseList(text, isItem, 'strict'));
  }

  async function getExercises(params: Record<string, string>, signal?: AbortSignal) {
    const records = await getList('exercises', params, isApiExercise, signal);
    return records.map(toExercise);
  }

  return {
    getItems(signal) {
      return getExercises({}, signal);
    },
    async getItem(id, signal) {
      if (id === '' || id === '.' || id === '..') throw new NotFoundError(id);
      const url = buildUrl(baseUrl, `exercises/${encodeURIComponent(id)}`);
      try {
        const text = await requestText(fetchFn, url, signal);
        const item = parseOrThrow(() => parseOne(text, isApiExercise));
        if (item === null || item.id !== id) throw new ParseError();
        return toExercise(item);
      } catch (error) {
        if (error instanceof HttpError && error.status === 404) throw new NotFoundError(id);
        throw error;
      }
    },
    getItemsByCategory(muscleGroup, signal, excludeLevel) {
      const params: Record<string, string> = { muscleGroup };
      if (excludeLevel !== undefined) params['level:ne'] = excludeLevel;
      return getExercises(params, signal);
    },
    searchItems(query, signal) {
      return getExercises(buildSearchParams(query), signal);
    },
    getReviews(itemId, signal) {
      return getList('comments', { itemId }, isReview, signal);
    },
  };
}
