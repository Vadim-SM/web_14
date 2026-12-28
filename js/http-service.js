import { normalize } from './collection.js';
import { HttpError, isAbortError, NetworkError, NotFoundError, ParseError } from './errors.js';
import { isExercise, isRecord, isReview, parseList, parseOne } from './parse.js';
export function buildUrl(baseUrl, path, params = {}) {
    const url = new URL(path, baseUrl);
    for (const [key, value] of Object.entries(params))
        url.searchParams.set(key, value);
    return url;
}
export function buildSearchParams(query) {
    const needle = normalize(query);
    if (needle === '')
        return {};
    const or = [{ title: { contains: needle } }, { technique: { contains: needle } }];
    return { _where: JSON.stringify({ or }) };
}
export async function requestText(fetchFn, url, signal) {
    try {
        signal?.throwIfAborted();
        const response = await fetchFn(url, { headers: { Accept: 'application/json' }, signal });
        if (!response.ok)
            throw new HttpError(response.status, url.pathname);
        return await response.text();
    }
    catch (error) {
        signal?.throwIfAborted();
        if (isAbortError(error) || error instanceof HttpError)
            throw error;
        throw new NetworkError({ cause: error });
    }
}
function isApiExercise(value) {
    return isRecord(value)
        && isExercise({ ...value, category: value.muscleGroup, description: value.technique });
}
function toExercise({ muscleGroup, technique, ...rest }) {
    return { ...rest, category: muscleGroup, description: technique };
}
function parseOrThrow(parse) {
    try {
        return parse();
    }
    catch (error) {
        throw new ParseError({ cause: error });
    }
}
export function createHttpService(baseUrl, fetchFn = fetch) {
    async function getList(path, params, isItem, signal) {
        const url = buildUrl(baseUrl, path, params);
        const text = await requestText(fetchFn, url, signal);
        return parseOrThrow(() => parseList(text, isItem, 'strict'));
    }
    async function getExercises(params, signal) {
        const records = await getList('exercises', params, isApiExercise, signal);
        return records.map(toExercise);
    }
    return {
        getItems(signal) {
            return getExercises({}, signal);
        },
        async getItem(id, signal) {
            if (id === '' || id === '.' || id === '..')
                throw new NotFoundError(id);
            const url = buildUrl(baseUrl, `exercises/${encodeURIComponent(id)}`);
            try {
                const text = await requestText(fetchFn, url, signal);
                const item = parseOrThrow(() => parseOne(text, isApiExercise));
                if (item === null || item.id !== id)
                    throw new ParseError();
                return toExercise(item);
            }
            catch (error) {
                if (error instanceof HttpError && error.status === 404)
                    throw new NotFoundError(id);
                throw error;
            }
        },
        getItemsByCategory(muscleGroup, signal, excludeLevel) {
            const params = { muscleGroup };
            if (excludeLevel !== undefined)
                params['level:ne'] = excludeLevel;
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
//# sourceMappingURL=http-service.js.map