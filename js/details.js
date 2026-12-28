import { categoryLabels, levels } from './data.js';
import { buildImageSources, formatDate, formatDuration, formatReps } from './format.js';
import { createCard } from './card.js';
function createPair(doc, term, valueNode) {
    const pair = doc.createElement('div');
    pair.className = 'pair';
    const dt = doc.createElement('dt');
    dt.textContent = term;
    const dd = doc.createElement('dd');
    dd.append(valueNode);
    pair.append(dt, dd);
    return pair;
}
export function renderDetails(item, refs) {
    const doc = refs.definitions.ownerDocument;
    refs.title.textContent = item.title;
    refs.crumb.textContent = item.title;
    const sources = buildImageSources(item.image);
    refs.image.src = sources.src;
    if (sources.srcset === '') {
        refs.image.removeAttribute('srcset');
        refs.image.removeAttribute('sizes');
    }
    else {
        refs.image.srcset = sources.srcset;
        refs.image.sizes = '(max-width: 600px) 100vw, 800px';
    }
    refs.image.alt = item.imageAlt;
    refs.caption.textContent = `Вправа «${item.title}»`;
    refs.description.textContent = item.fullDescription || item.description;
    const duration = doc.createElement('data');
    duration.value = String(item.duration);
    duration.textContent = formatDuration(item.duration);
    const reps = doc.createElement('data');
    reps.value = String(item.reps);
    reps.textContent = formatReps(item.reps);
    const date = doc.createElement('time');
    date.dateTime = item.addedAt;
    date.textContent = formatDate(item.addedAt);
    const level = levels[item.level];
    const levelNode = doc.createElement('span');
    levelNode.className = `level level--${level.step}`;
    levelNode.textContent = level.label;
    const state = doc.createElement('span');
    state.dataset.done = String(item.done);
    state.textContent = item.done ? 'Виконано' : 'Ще не виконано';
    refs.definitions.replaceChildren(createPair(doc, 'Група м’язів', doc.createTextNode(categoryLabels[item.category])), createPair(doc, 'Тривалість', duration), createPair(doc, 'Повторення', reps), createPair(doc, 'Рівень складності', levelNode), createPair(doc, 'Додано', date), createPair(doc, 'Стан', state));
    refs.program.replaceChildren(...item.programLevels.map((row) => {
        const tr = doc.createElement('tr');
        const th = doc.createElement('th');
        th.scope = 'row';
        th.textContent = row.level;
        const sets = doc.createElement('td');
        sets.textContent = String(row.sets);
        const repetitions = doc.createElement('td');
        repetitions.textContent = String(row.reps);
        tr.append(th, sets, repetitions);
        return tr;
    }));
}
export function renderLookup(result, page) {
    const doc = page.refs.title.ownerDocument;
    switch (result.status) {
        case 'found':
            renderDetails(result.item, page.refs);
            doc.title = `${result.item.title} – Каталог вправ`;
            page.content.hidden = false;
            break;
        case 'not-found':
            doc.title = 'Вправу не знайдено – Каталог вправ';
            page.refs.title.textContent = 'Вправу не знайдено';
            page.refs.crumb.textContent = 'Не знайдено';
            page.notFound.hidden = false;
            break;
        default: {
            const unreachable = result;
            throw new Error(`Невідомий результат ${String(unreachable)}`);
        }
    }
}
export function renderReviews(reviews, refs) {
    const doc = refs.list.ownerDocument;
    refs.section.hidden = false;
    if (reviews === null) {
        refs.status.textContent = 'Коментарі тимчасово недоступні';
        refs.list.replaceChildren();
        return;
    }
    refs.status.textContent = reviews.length === 0 ? 'Коментарів поки немає' : '';
    refs.list.replaceChildren(...reviews.map((review) => {
        const li = doc.createElement('li');
        const author = doc.createElement('strong');
        author.textContent = review.author;
        const date = doc.createElement('time');
        date.dateTime = review.createdAt;
        date.textContent = formatDate(review.createdAt);
        const text = doc.createElement('p');
        text.textContent = `Оцінка ${review.rating} з 5. ${review.text}`;
        li.append(author, ' ', date, text);
        return li;
    }));
}
export function renderRelated(related, refs) {
    const doc = refs.list.ownerDocument;
    const shown = related.slice(0, 3);
    refs.section.hidden = shown.length === 0;
    refs.list.replaceChildren(...shown.map((item) => {
        const li = doc.createElement('li');
        li.append(createCard(item, refs.template));
        return li;
    }));
}
//# sourceMappingURL=details.js.map