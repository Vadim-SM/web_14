import { API_BASE_URL } from './config.js';
import type { DataSource } from './config.js';
import type { ExerciseService } from './exercise-service.js';
import { createHttpService } from './http-service.js';
import { createMockService, readMockOptions } from './mock-service.js';
import { withRetries } from './retry.js';

export function createService(source: DataSource, search = ''): ExerciseService {
  switch (source) {
    case 'api': return withRetries(createHttpService(API_BASE_URL));
    case 'mock': return withRetries(createMockService(readMockOptions(search)));
  }
}
