// Тимчасові перевірки. Перед фінальним комітом видалити цей файл, js/checks.js та його карту коду.
import { items } from './data.js';
import { applyFilters, calculateStats, countByCategory, filterByQuery, lookupItem, matchesQuery } from './collection.js';
import { categoryLabel, levelLabel, pluralize } from './format.js';
import { delay } from './delay.js';
import { HttpError, isAbortError, NetworkError, NotFoundError, ParseError, ServiceError } from './errors.js';
import { loadDetails } from './details-loader.js';
import type { ExerciseService } from './exercise-service.js';
import { createLatestRequest } from './latest-request.js';
import { createMockService, readMockOptions } from './mock-service.js';
import type { MockOptions } from './mock-service.js';
import { isExercise, parseList } from './parse.js';
import { isCardAction } from './actions.js';
import { formDataToItem } from './form-data.js';
import { readFilterState } from './filters.js';
import { parseOptionalNumber } from './form-values.js';
import { isCategory, isCategoryFilter, isLevel, isSortKey } from './guards.js';
import { validateNotInFuture, validateTitleUnique, validateTrimmedLength } from './validators.js';
import { MUSCLE_GROUPS } from './types/exercise.js';
import type { Exercise } from './types/exercise.js';
import type { ValidationContext } from './types/validation.js';

import { readDataSource } from './config.js';
import { forDetails } from './details-state.js';
import { buildSearchParams, buildUrl, createHttpService } from './http-service.js';
import type { FetchFn } from './http-service.js';
import { describeError, toListState } from './load-state.js';
import { backoffDelay, isRetryable, retry, withRetries } from './retry.js';
import { reviews } from './reviews-data.js';

const make = (title: string, extra: Partial<Exercise> = {}): Exercise => ({
  id: title, title, code: 'EX-000', category: 'legs', level: 'beginner', duration: 30, reps: 1,
  addedAt: '2026-01-01', done: false, description: '', fullDescription: '', image: null, imageAlt: '',
  programLevels: [], ...extra,
});
const context: ValidationContext = { items, currentId: null, today: '2026-12-24', now: '2026-12-24T12:00', values: {} };
const FORMS = { one: 'вправа', few: 'вправи', many: 'вправ', other: 'вправи' };

function checkSearch(): void {
  assert(matchesQuery(make('Присідання'), '  ПРИСІД '), 'регістр і пробіли');
  assert(matchesQuery(make('Планка'), ''), 'порожній запит');
  assert(filterByQuery(items, 'zzz').length === 0, 'порожній результат');
  const before = items.map((item) => item.id).join();
  applyFilters(items, { query: 'при', category: 'legs', sort: 'reps-desc' });
  assert(items.map((item) => item.id).join() === before, 'вихідний масив не змінено');
}

function checkStats(): void {
  const empty = calculateStats([]);
  assert(empty.average === null && empty.min === null && empty.max === null, 'статистика порожнього масиву');
  assert(countByCategory(items).cardio === 0, 'категорія без елементів');
  assert(countByCategory(items).legs > 0, 'категорія з елементами');
}

function checkLookup(): void {
  const found = lookupItem(items, 'ex-1');
  assert(found.status === 'found' && found.item.id === 'ex-1', 'наявний id');
  assert(lookupItem(items, 'nope').status === 'not-found', 'неіснуючий id');
  assert(lookupItem(items, null).status === 'not-found', 'id null');
}

function checkFormat(): void {
  const results = [1, 2, 5, 11, 21, 1.5].map((count) => pluralize(count, FORMS));
  assert(results.join() === 'вправа,вправи,вправ,вправ,вправа,вправи', `pluralize: ${results.join()}`);
  assert(MUSCLE_GROUPS.every((group) => categoryLabel(group) !== ''), 'підписи категорій');
  assert(levelLabel('high') === 'Високий', 'підпис рівня');
}

function checkValidators(): void {
  assert(validateTitleUnique('  присідання ', context) !== '', 'дублікат з іншим регістром');
  assert(validateTitleUnique('Присідання', { ...context, currentId: 'ex-1' }) === '', 'сама себе не дублікат');
  assert(validateNotInFuture('2026-12-24', context) === '', 'сьогодні');
  assert(validateNotInFuture('2026-12-25', context) !== '', 'завтра');
  assert(validateTrimmedLength(2)('   ', context) !== '', 'самі пробіли');
}


function makeFormData(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(entries)) {
    data.set(name, value);
  }
  return data;
}

function checkGuards(): void {
  assert(isCategory('legs') && !isCategory('LEGS') && !isCategory(''), 'isCategory');
  assert(isLevel('high') && !isLevel('expert'), 'isLevel');
  assert(isCategoryFilter('all') && isCategoryFilter('core') && !isCategoryFilter('x'), 'isCategoryFilter');
  assert(isSortKey('reps-asc') && !isSortKey('price-asc'), 'isSortKey');
  assert(isCardAction('favorite') && !isCardAction(undefined) && !isCardAction('delete'), 'isCardAction');
}

function checkFormValues(): void {
  assert(parseOptionalNumber('') === null, 'порожній рядок');
  assert(parseOptionalNumber('   ') === null, 'рядок із пробілів');
  assert(parseOptionalNumber('abc') === null, 'нечисловий рядок');
  assert(parseOptionalNumber(' 12 ') === 12, 'число з пробілами');
  const forged = readFilterState(makeFormData({ query: 'a', category: 'hack', sort: 'DROP' }));
  assert(forged.category === 'all' && forged.sort === 'title-asc' && forged.query === 'a', 'підроблені значення');
  const empty = readFilterState(new FormData());
  assert(empty.query === '' && empty.category === 'all' && empty.sort === 'title-asc', 'порожній FormData');
}

function checkParse(): void {
  const valid = formDataToItem(makeFormData({
    title: '  Нова   вправа ', code: 'EX-099', category: 'core', level: 'medium',
    duration: '30', reps: '10', addedAt: '2026-12-24', description: '', image: '',
  }));
  assert(valid.ok && valid.item.title === 'Нова вправа', 'нормалізація пробілів');
  assert(valid.ok && valid.item.image === null, 'порожнє необов’язкове поле це null');
  assert(valid.ok && valid.item.done === false, 'невідмічений прапорець');
  const checked = formDataToItem(makeFormData({
    title: 'А', code: 'EX-001', category: 'core', level: 'medium', duration: '30', reps: '10', addedAt: '2026-12-24', done: 'true',
  }));
  assert(checked.ok && checked.item.done, 'відмічений прапорець');
  const bad = formDataToItem(makeFormData({ category: 'xyz', level: 'medium', duration: '30', reps: '10' }));
  assert(!bad.ok && bad.field === 'category', 'некоректна категорія');
  const badNumber = formDataToItem(makeFormData({ category: 'core', level: 'medium', duration: '', reps: '10' }));
  assert(!badNumber.ok && badNumber.field === 'duration', 'порожнє обов’язкове число');
}

async function captureError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
    return null;
  } catch (error) {
    return error;
  }
}

const fast = (extra: Partial<MockOptions> = {}): MockOptions => ({
  minDelayMs: 5, maxDelayMs: 5, failureRate: 0, random: () => 0.5, ...extra,
});

async function checkDelay(): Promise<void> {
  const early = new AbortController();
  early.abort();
  assert(isAbortError(await captureError(delay(50, early.signal))), 'delay: скасовано до запуску');
  const late = new AbortController();
  setTimeout(() => late.abort(), 10);
  const lateError = await captureError(delay(500, late.signal));
  assert(isAbortError(lateError), 'delay: скасовано під час очікування');
  const timeoutError = await captureError(delay(500, AbortSignal.timeout(20)));
  assert(timeoutError instanceof DOMException && timeoutError.name === 'TimeoutError', 'delay: TimeoutError');
  const started = performance.now();
  await delay(30);
  assert(performance.now() - started >= 25, 'delay: чекає заданий час');
}

async function checkService(): Promise<void> {
  const service = createMockService(fast());
  assert((await service.getItems()).length === items.length, 'сервіс повертає всі вправи');
  const missing = await captureError(service.getItem('x9'));
  assert(missing instanceof NotFoundError && missing.id === 'x9', 'NotFoundError з правильним id');
  const failing = createMockService(fast({ failureRate: 1 }));
  const failure = await captureError(failing.getItems());
  assert(failure instanceof ServiceError && !(failure instanceof NotFoundError), 'ServiceError при збої');
  assert((await service.searchItems('присід')).length >= 1, 'пошук на сервісі');
  assert((await service.getReviews('ex-1')).length === 3, 'відгуки про вправу');
}

function checkParseList(): void {
  assert(parseList('{"a":1}', isExercise).length === 0, 'parseList: не масив');
  const json = JSON.stringify([items[0], { id: 5 }, null]);
  assert(parseList(json, isExercise).length === 1, 'parseList відкидає некоректні елементи');
}

async function checkLoader(): Promise<void> {
  const service = createMockService(fast());
  const broken: ExerciseService = {
    ...service,
    getReviews: () => Promise.reject(new ServiceError('збій відгуків')),
  };
  const data = await loadDetails(broken, 'ex-1');
  assert(data.item.id === 'ex-1' && data.reviews === null, 'reviews: null, коли відгуки недоступні');
  assert(data.related.every((other) => other.category === data.item.category && other.level !== data.item.level), 'схожі вправи');
  const empty = await loadDetails(service, 'ex-4');
  assert(empty.reviews !== null && empty.reviews.length === 0, 'порожній масив відгуків');
  assert((await captureError(loadDetails(service, 'nope'))) instanceof NotFoundError, 'loadDetails: NotFoundError');
}

async function checkLatest(): Promise<void> {
  const next = createLatestRequest();
  const slow = createMockService(fast({ minDelayMs: 80, maxDelayMs: 80 }));
  const first = next();
  const firstResult = captureError(slow.getItems(first));
  const second = next();
  assert(first.aborted && !second.aborted, 'createLatestRequest: перший скасовано');
  assert(isAbortError(await firstResult), 'скасований запит відхилено');
  assert((await slow.getItems(second)).length === items.length, 'другий запит виконується');
}

function checkOptions(): void {
  const valid = readMockOptions('?delay=250&failureRate=0.5');
  assert(valid.minDelayMs === 250 && valid.maxDelayMs === 250 && valid.failureRate === 0.5, 'readMockOptions: коректні');
  const invalid = readMockOptions('?delay=abc&failureRate=7');
  assert(invalid.minDelayMs === 300 && invalid.maxDelayMs === 1200 && invalid.failureRate === 0, 'readMockOptions: некоректні');
}

async function checkTiming(): Promise<void> {
  const service = createMockService(fast({ minDelayMs: 100, maxDelayMs: 100 }));
  const sequentialStart = performance.now();
  await service.getItems();
  await service.getItems();
  await service.getItems();
  const sequential = performance.now() - sequentialStart;
  const parallelStart = performance.now();
  await Promise.all([service.getItems(), service.getItems(), service.getItems()]);
  const parallel = performance.now() - parallelStart;
  console.log(`Послідовно: ${Math.round(sequential)} мс, паралельно: ${Math.round(parallel)} мс`);
  assert(parallel * 2 <= sequential, 'паралельно щонайменше вдвічі швидше');
}

async function main(): Promise<void> {
  checkSearch();
  checkStats();
  checkLookup();
  checkFormat();
  checkValidators();
  checkGuards();
  checkFormValues();
  checkParse();
  await checkDelay();
  await checkService();
  checkParseList();
  await checkLoader();
  await checkLatest();
  checkOptions();
  await checkTiming();
  console.log('Перевірки попередніх робіт пройдено');
}

await main();

function assert(success: boolean, message: string): void {
  if (!success) throw new Error(`Assertion failed: ${message}`);
}

// ЛР14. Перевірки HTTP-клієнта з підміненим fetch.
const base = 'http://localhost:3000/';
let passed = 0;
function check(value: boolean, label: string): void {
  assert(value, label);
  passed += 1;
  console.log(`${passed}. OK — ${label}`);
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status });
}

function fakeFetch(...answers: (() => Response)[]) {
  const calls: { url: URL; init?: RequestInit }[] = [];
  const fetchFn: FetchFn = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const reply = answers[Math.min(calls.length, answers.length - 1)];
    calls.push({ url, init });
    if (reply === undefined) throw new Error('Немає підготовленої відповіді');
    return reply();
  };
  return { service: createHttpService(base, fetchFn), calls };
}

const records = items.map(({ category, description, ...rest }) =>
  ({ ...rest, muscleGroup: category, technique: description }));
const list = fakeFetch(() => json(records));
const signal = new AbortController().signal;
const result = await list.service.getItems(signal);
check(result.length === 13 && result[0]?.category === 'legs', 'Список вправ і група м’язів');
check(result[0]?.description === records[0]?.technique, 'Опис техніки');
check(list.calls[0]?.url.pathname === '/exercises', 'Маршрут каталогу');
check(list.calls[0]?.init?.signal === signal, 'Сигнал передано до fetch');
check(new Headers(list.calls[0]?.init?.headers).get('Accept') === 'application/json', 'Заголовок Accept');

const missing = fakeFetch(() => json({ error: 'Not Found' }, 404));
const e404 = await captureError(retry(() => missing.service.getItem('x9')));
check(e404 instanceof NotFoundError && e404.id === 'x9', '404 для однієї вправи зберігає id');
check(missing.calls.length === 1, 'Запит для відсутньої вправи виконано один раз');
const collectionError = await captureError(missing.service.getItems());
check(collectionError instanceof HttpError && collectionError.status === 404, '404 списку є HttpError');
const network = fakeFetch(() => { throw new TypeError('offline'); });
const net = await captureError(network.service.getItems());
check(net instanceof NetworkError && net.cause instanceof TypeError, 'Збережено причину збою мережі');

const invalid = fakeFetch(() => new Response('<html>'));
const syntax = await captureError(retry(() => invalid.service.getItems()));
check(syntax instanceof ParseError && invalid.calls.length === 1, 'Некоректний JSON без повтору');
const invalidList = fakeFetch(() => json({}), () => json([{ ...records[0], reps: '65' }]));
check(await captureError(invalidList.service.getItems()) instanceof ParseError, 'Об’єкт замість масиву');
check(await captureError(invalidList.service.getItems()) instanceof ParseError, 'Рядок замість числа');
const invalidOne = fakeFetch(() => json({ id: 'ex-1' }));
check(await captureError(invalidOne.service.getItem('ex-1')) instanceof ParseError, 'Неповна вправа');

const down = fakeFetch(() => json({}, 500));
const server = await captureError(retry(() => down.service.getItems(), { baseDelayMs: 0 }));
check(server instanceof HttpError && server.status === 500, 'Помилка HTTP 500');
check(down.calls.length === 3, 'Три спроби для постійної 500');
const unstable = fakeFetch(() => json({}, 503), () => json(records));
const recovered = await withRetries(unstable.service).getItems();
check(unstable.calls.length === 2 && recovered.length === 13, 'Успіх після 503 з другої спроби');
check(unstable.calls[0]?.init?.signal !== unstable.calls[1]?.init?.signal, 'Окремі сигнали для спроб');
check(backoffDelay(1, 500, () => 0) === 250 && backoffDelay(1, 500, () => 1) === 500, 'Перша пауза');
check(backoffDelay(2, 500, () => 0) === 500 && backoffDelay(2, 500, () => 1) === 1000, 'Друга пауза');
check(!isRetryable(new HttpError(400, '/')), '400 без повтору');
check(isRetryable(new HttpError(429, '/')), '429 з повтором');
check(isRetryable(new DOMException('', 'TimeoutError')), 'Тайм-аут з повтором');
check(isRetryable(net) && !isRetryable(syntax), 'Політика для NetworkError та ParseError');
const abort = new DOMException('', 'AbortError');
const aborted = fakeFetch(() => { throw abort; });
check(await captureError(retry(() => aborted.service.getItems())) === abort && aborted.calls.length === 1,
  'Скасування не загортається і не повторюється');
const controller = new AbortController();
const waiting = fakeFetch(() => json({}, 503));
const paused = captureError(retry(() => waiting.service.getItems(), { signal: controller.signal }));
await delay(10);
controller.abort();
check(await paused === controller.signal.reason && waiting.calls.length === 1, 'Скасування перериває паузу');

check(buildUrl(base, 'exercises/a b').pathname === '/exercises/a%20b', 'Пробіл в id');
const unusual = fakeFetch(() => json({ ...records[0], id: 'a b/?#' }));
await unusual.service.getItem('a b/?#');
check(unusual.calls[0]?.url.pathname === '/exercises/a%20b%2F%3F%23', 'Кодування сегмента шляху');
check(Object.keys(buildSearchParams('   ')).length === 0, 'Порожній пошук без параметрів');
const where = JSON.stringify({ or: [{ title: { contains: 'присід' } }, { technique: { contains: 'присід' } }] });
check(buildSearchParams(' ПРИСІД ')._where === where, 'Нормалізація і обидва поля пошуку');
const search = fakeFetch(() => json([]));
await search.service.searchItems(' ПРИСІД ');
check(search.calls[0]?.url.searchParams.get('_where') === where, 'Пошук передано на сервер');
await search.service.searchItems('');
check(search.calls[1]?.url.search === '', 'Без _where для порожнього рядка');
await search.service.getItemsByCategory('core');
check(search.calls[2]?.url.search === '?muscleGroup=core', 'Відбір за групою');
const details = fakeFetch(() => json(records[0]), () => json(reviews.slice(0, 3)),
  () => json([records[6], records[9]]));
const loaded = await loadDetails(forDetails(details.service), 'ex-1');
check(loaded.reviews?.length === 3 && details.calls[1]?.url.search === '?itemId=ex-1', 'Коментарі вправи');
check(details.calls[2]?.url.searchParams.get('level:ne') === 'beginner'
  && details.calls[2]?.url.searchParams.get('muscleGroup') === 'legs'
  && loaded.related.map((item) => item.id).join() === 'ex-7,ex-10', 'Залежний запит для присідань');

check(toListState([]).status === 'empty', 'Порожній стан');
check(toListState(result).status === 'success', 'Успішний стан');
check(!describeError(e404).canRetry && describeError(e404).message.includes('не знайдено'), 'Стан 404');
check(describeError(net).canRetry && describeError(net).message.includes('з’єднання'), 'Стан мережевої помилки');
check(!describeError(syntax).canRetry, 'Некоректна відповідь без кнопки');
check(readDataSource(new URL('http://localhost/')) === 'api', 'localhost');
check(readDataSource(new URL('http://127.0.0.1:5500/')) === 'api', '127.0.0.1');
check(readDataSource(new URL('https://example.github.io/exercises/')) === 'mock', 'Адреса GitHub Pages');
check(readDataSource(new URL('http://localhost/?source=mock')) === 'mock', 'Явний вибір mock');
check(readDataSource(new URL('https://example.github.io/?source=api')) === 'api', 'Явний вибір api');
check(readDataSource(new URL('http://localhost/?source=xyz')) === 'api', 'Хибний параметр ігнорується');
console.log(`ЛР14. Успішно виконано ${passed} перевірок.`);
