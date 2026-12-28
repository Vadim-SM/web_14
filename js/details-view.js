import { renderLookup, renderRelated, renderReviews } from './details.js';
export function renderDetailsState(view, state) {
    view.content.hidden = state.status !== 'success';
    view.content.setAttribute('aria-busy', String(state.status === 'loading'));
    view.notFound.hidden = state.status !== 'not-found';
    view.toc.hidden = view.feedback.hidden = state.status !== 'success';
    view.error.hidden = state.status !== 'error';
    view.retry.hidden = state.status !== 'error' || !state.canRetry;
    view.status.textContent = '';
    switch (state.status) {
        case 'loading':
            view.refs.title.textContent = 'Деталі вправи';
            view.refs.crumb.textContent = 'Вправа';
            view.status.textContent = 'Завантаження…';
            break;
        case 'success':
            renderLookup({ status: 'found', item: state.data.item }, view);
            renderReviews(state.data.reviews, view.reviews);
            renderRelated(state.data.related, view.related);
            break;
        case 'not-found':
            renderLookup(state, view);
            break;
        case 'error':
            view.refs.title.textContent = 'Не вдалося завантажити вправу';
            view.refs.crumb.textContent = 'Помилка';
            view.errorText.textContent = state.message;
            break;
        default: {
            const unreachable = state;
            return unreachable;
        }
    }
}
//# sourceMappingURL=details-view.js.map