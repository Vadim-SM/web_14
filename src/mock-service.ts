import { filterByQuery } from './collection.js';
import { items } from './data.js';
import { delay } from './delay.js';
import { NetworkError, NotFoundError, ServiceError } from './errors.js';
import type { ExerciseService } from './exercise-service.js';
import { parseOptionalNumber } from './form-values.js';
import { isExercise, isReview, parseList, parseOne } from './parse.js';
import { reviews } from './reviews-data.js';
import type { Exercise } from './types/exercise.js';
import type { Review } from './types/review.js';

export interface MockOptions {
  minDelayMs: number;
  maxDelayMs: number;
  failureRate: number;
  random: () => number;
}

export interface MockData {
  items: readonly Exercise[];
  reviews: readonly Review[];
}

export const DEFAULT_MOCK_OPTIONS: MockOptions = {
  minDelayMs: 300,
  maxDelayMs: 1200,
  failureRate: 0,
  random: Math.random,
};

export function readMockOptions(search: string): MockOptions {
  const params = new URLSearchParams(search);
  const delayMs = parseOptionalNumber(params.get('delay') ?? '');
  const rate = parseOptionalNumber(params.get('failureRate') ?? '');
  const fixed = delayMs !== null && delayMs >= 0 ? delayMs : null;
  return {
    ...DEFAULT_MOCK_OPTIONS,
    minDelayMs: fixed ?? DEFAULT_MOCK_OPTIONS.minDelayMs,
    maxDelayMs: fixed ?? DEFAULT_MOCK_OPTIONS.maxDelayMs,
    failureRate: rate !== null && rate >= 0 && rate <= 1 ? rate : DEFAULT_MOCK_OPTIONS.failureRate,
  };
}

function pickDelay(options: MockOptions): number {
  const span = options.maxDelayMs - options.minDelayMs;
  return options.minDelayMs + Math.floor(options.random() * (span + 1));
}

async function respond(body: unknown, options: MockOptions, signal?: AbortSignal): Promise<string> {
  await delay(pickDelay(options), signal);
  if (options.random() < options.failureRate) {
    throw new NetworkError();
  }
  return JSON.stringify(body);
}

export function createMockService(
  options: MockOptions = DEFAULT_MOCK_OPTIONS,
  data: MockData = { items, reviews },
): ExerciseService {
  return {
    async getItems(signal) {
      return parseList(await respond(data.items, options, signal), isExercise);
    },
    async getItem(id, signal) {
      const found = data.items.find((item) => item.id === id);
      const json = await respond(found ?? null, options, signal);
      if (found === undefined) {
        throw new NotFoundError(id);
      }
      const item = parseOne(json, isExercise);
      if (item === null) {
        throw new ServiceError('Сервіс повернув некоректні дані');
      }
      return item;
    },
    async getItemsByCategory(category, signal, excludeLevel) {
      const body = data.items.filter((item) => item.category === category && item.level !== excludeLevel);
      return parseList(await respond(body, options, signal), isExercise);
    },
    async searchItems(query, signal) {
      return parseList(await respond(filterByQuery(data.items, query), options, signal), isExercise);
    },
    async getReviews(itemId, signal) {
      const body = data.reviews.filter((review) => review.itemId === itemId);
      return parseList(await respond(body, options, signal), isReview);
    },
  };
}
