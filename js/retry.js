import { REQUEST_TIMEOUT_MS } from './config.js';
import { delay } from './delay.js';
import { HttpError, isTimeoutError, NetworkError } from './errors.js';
import { withTimeout } from './latest-request.js';
export function isRetryable(error, signal) {
    if (signal?.aborted)
        return false;
    if (error instanceof HttpError) {
        return error.status === 429 || (error.status >= 500 && error.status < 600);
    }
    return error instanceof NetworkError || isTimeoutError(error);
}
export function backoffDelay(attempt, baseDelayMs, random = Math.random) {
    const exponential = baseDelayMs * 2 ** (attempt - 1);
    return Math.round(exponential / 2 + random() * (exponential / 2));
}
export async function retry(operation, options = {}) {
    const { attempts = 3, baseDelayMs = 500, random, signal } = options;
    for (let attempt = 1;; attempt += 1) {
        signal?.throwIfAborted();
        try {
            return await operation(attempt);
        }
        catch (error) {
            signal?.throwIfAborted();
            if (attempt >= 3 || attempt >= attempts || !isRetryable(error, signal))
                throw error;
            await delay(backoffDelay(attempt, baseDelayMs, random), signal);
        }
    }
}
// Повторюємо тільки той запит, який не вдався. Успішні запити не дублюємо.
export function withRetries(service) {
    function run(operation, signal = new AbortController().signal) {
        return retry(() => operation(withTimeout(signal, REQUEST_TIMEOUT_MS)), { signal });
    }
    return {
        getItems: (signal) => run((s) => service.getItems(s), signal),
        getItem: (id, signal) => run((s) => service.getItem(id, s), signal),
        getItemsByCategory: (group, signal, level) => run((s) => service.getItemsByCategory(group, s, level), signal),
        searchItems: (query, signal) => run((s) => service.searchItems(query, s), signal),
        getReviews: (id, signal) => run((s) => service.getReviews(id, s), signal),
    };
}
//# sourceMappingURL=retry.js.map