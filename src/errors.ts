export class ServiceError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ServiceError';
  }
}

export class NotFoundError extends ServiceError {
  readonly id: string;

  constructor(id: string) {
    super(`Вправу «${id}» не знайдено`);
    this.name = 'NotFoundError';
    this.id = id;
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException
    && (error.name === 'AbortError' || error.name === 'TimeoutError');
}

export function isTimeoutError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'TimeoutError';
}

export class HttpError extends ServiceError {
  readonly status: number;

  constructor(status: number, path: string) {
    super(`Сервер відповів ${status} на запит ${path}`);
    this.name = 'HttpError';
    this.status = status;
  }
}

export class NetworkError extends ServiceError {
  constructor(options?: ErrorOptions) {
    super('Не вдалося отримати відповідь від сервера', options);
    this.name = 'NetworkError';
  }
}

export class ParseError extends ServiceError {
  constructor(options?: ErrorOptions) {
    super('Відповідь не відповідає формату даних', options);
    this.name = 'ParseError';
  }
}
