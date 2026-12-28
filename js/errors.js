export class ServiceError extends Error {
    constructor(message, options) {
        super(message, options);
        this.name = 'ServiceError';
    }
}
export class NotFoundError extends ServiceError {
    id;
    constructor(id) {
        super(`Вправу «${id}» не знайдено`);
        this.name = 'NotFoundError';
        this.id = id;
    }
}
export function isAbortError(error) {
    return error instanceof DOMException
        && (error.name === 'AbortError' || error.name === 'TimeoutError');
}
export function isTimeoutError(error) {
    return error instanceof DOMException && error.name === 'TimeoutError';
}
export class HttpError extends ServiceError {
    status;
    constructor(status, path) {
        super(`Сервер відповів ${status} на запит ${path}`);
        this.name = 'HttpError';
        this.status = status;
    }
}
export class NetworkError extends ServiceError {
    constructor(options) {
        super('Не вдалося отримати відповідь від сервера', options);
        this.name = 'NetworkError';
    }
}
export class ParseError extends ServiceError {
    constructor(options) {
        super('Відповідь не відповідає формату даних', options);
        this.name = 'ParseError';
    }
}
//# sourceMappingURL=errors.js.map