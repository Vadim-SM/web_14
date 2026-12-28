import { filterByQuery } from './collection.js';
import { items } from './data.js';
import { delay } from './delay.js';
import { NetworkError, NotFoundError, ServiceError } from './errors.js';
import { parseOptionalNumber } from './form-values.js';
import { isExercise, isReview, parseList, parseOne } from './parse.js';
import { reviews } from './reviews-data.js';
export const DEFAULT_MOCK_OPTIONS = {
    minDelayMs: 300,
    maxDelayMs: 1200,
    failureRate: 0,
    random: Math.random,
};
export function readMockOptions(search) {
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
function pickDelay(options) {
    const span = options.maxDelayMs - options.minDelayMs;
    return options.minDelayMs + Math.floor(options.random() * (span + 1));
}
async function respond(body, options, signal) {
    await delay(pickDelay(options), signal);
    if (options.random() < options.failureRate) {
        throw new NetworkError();
    }
    return JSON.stringify(body);
}
export function createMockService(options = DEFAULT_MOCK_OPTIONS, data = { items, reviews }) {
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
//# sourceMappingURL=mock-service.js.map