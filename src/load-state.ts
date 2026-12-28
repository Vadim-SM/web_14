import { HttpError, isTimeoutError, NetworkError, NotFoundError, ParseError } from './errors.js';
import { isRetryable } from './retry.js';

export interface ErrorInfo {
  message: string;
  canRetry: boolean;
}

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'empty' }
  | ({ status: 'error' } & ErrorInfo);

export function toListState<T>(items: readonly T[]): LoadState<readonly T[]> {
  return items.length === 0 ? { status: 'empty' } : { status: 'success', data: items };
}

export function describeError(error: unknown): ErrorInfo {
  const canRetry = isRetryable(error);
  if (error instanceof NotFoundError) return { message: 'Вправу не знайдено.', canRetry };
  if (error instanceof NetworkError) {
    return { message: 'Немає з’єднання із сервером. Перевірте мережу.', canRetry };
  }
  if (isTimeoutError(error)) return { message: 'Сервер не відповів вчасно.', canRetry };
  if (error instanceof ParseError) return { message: 'Сервер повернув некоректні дані.', canRetry };
  if (error instanceof HttpError) {
    if (error.status === 429) return { message: 'Забагато запитів. Зачекайте трохи.', canRetry };
    if (canRetry) return { message: 'Сервер тимчасово недоступний.', canRetry };
    return { message: 'Сервер не може виконати цей запит.', canRetry };
  }
  return { message: 'Не вдалося завантажити дані.', canRetry };
}
