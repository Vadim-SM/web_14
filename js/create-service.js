import { API_BASE_URL } from './config.js';
import { createHttpService } from './http-service.js';
import { createMockService, readMockOptions } from './mock-service.js';
import { withRetries } from './retry.js';
export function createService(source, search = '') {
    switch (source) {
        case 'api': return withRetries(createHttpService(API_BASE_URL));
        case 'mock': return withRetries(createMockService(readMockOptions(search)));
    }
}
//# sourceMappingURL=create-service.js.map