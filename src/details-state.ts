import { loadDetails } from './details-loader.js';
import { renderDetailsState } from './details-view.js';
import type { DetailsView } from './details-view.js';
import { NotFoundError } from './errors.js';
import type { ExerciseService } from './exercise-service.js';
import { describeError } from './load-state.js';
import type { Level } from './types/exercise.js';

// У ЛР13 loadDetails передає лише групу. Рівень зберігається на час
// одного завантаження, тому одночасні перегляди не впливають один на одного.
export function forDetails(service: ExerciseService): ExerciseService {
  let level: Level | undefined;
  return {
    ...service,
    async getItem(id, signal) {
      const item = await service.getItem(id, signal);
      level = item.level;
      return item;
    },
    async getReviews(id, signal) {
      try {
        return await service.getReviews(id, signal);
      } catch (error) {
        if (!signal?.aborted) console.error(error);
        throw error; // loadDetails позначає коментарі як недоступні.
      }
    },
    async getItemsByCategory(group, signal) {
      try {
        return await service.getItemsByCategory(group, signal, level);
      } catch (error) {
        if (signal?.aborted) throw error;
        console.error(error);
        return []; // Збій рекомендацій не приховує саму вправу.
      }
    },
  };
}

export async function loadDetailsPage(
  service: ExerciseService, view: DetailsView, id: string | null, signal: AbortSignal,
): Promise<void> {
  if (id === null || id.trim() === '') {
    renderDetailsState(view, { status: 'not-found', id });
    return;
  }
  renderDetailsState(view, { status: 'loading' });
  try {
    const data = await loadDetails(forDetails(service), id, signal);
    if (!signal.aborted) renderDetailsState(view, { status: 'success', data });
  } catch (error) {
    if (signal.aborted) return;
    if (error instanceof NotFoundError) {
      renderDetailsState(view, { status: 'not-found', id: error.id });
      return;
    }
    console.error(error);
    renderDetailsState(view, { status: 'error', ...describeError(error) });
  }
}
