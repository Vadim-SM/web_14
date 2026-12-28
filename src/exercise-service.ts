import type { Exercise, Level, MuscleGroup } from './types/exercise.js';
import type { Review } from './types/review.js';

export interface ExerciseService {
  getItems(signal?: AbortSignal): Promise<readonly Exercise[]>;
  getItem(id: string, signal?: AbortSignal): Promise<Exercise>;
  getItemsByCategory(
    category: MuscleGroup, signal?: AbortSignal, excludeLevel?: Level,
  ): Promise<readonly Exercise[]>;
  searchItems(query: string, signal?: AbortSignal): Promise<readonly Exercise[]>;
  getReviews(itemId: string, signal?: AbortSignal): Promise<readonly Review[]>;
}
