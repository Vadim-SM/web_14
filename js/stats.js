import { categoryLabel, levelLabel } from './format.js';
import { LEVELS, MUSCLE_GROUPS } from './types/exercise.js';
const numberFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 });
const show = (value) => (value === null ? '—' : numberFormat.format(value));
function createPair(doc, term, value) {
    const pair = doc.createElement('div');
    const dt = doc.createElement('dt');
    dt.textContent = term;
    const dd = doc.createElement('dd');
    dd.textContent = value;
    pair.append(dt, dd);
    return pair;
}
export function renderStats(stats, byCategory, byLevel, container) {
    const doc = container.ownerDocument;
    const pairs = [
        createPair(doc, 'Кількість', show(stats.count)),
        createPair(doc, 'Середня кількість повторень', show(stats.average)),
        createPair(doc, 'Мінімум повторень', show(stats.min)),
        createPair(doc, 'Максимум повторень', show(stats.max)),
        createPair(doc, 'Виконано', show(stats.done)),
        ...MUSCLE_GROUPS.map((group) => createPair(doc, categoryLabel(group), show(byCategory[group]))),
        ...LEVELS.map((level) => createPair(doc, `Рівень: ${levelLabel(level)}`, show(byLevel[level]))),
    ];
    container.replaceChildren(...pairs);
}
//# sourceMappingURL=stats.js.map