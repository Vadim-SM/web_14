import type { Review } from './types/review.js';

export const reviews: readonly Review[] = [
  { id: 'r1', itemId: 'ex-1', author: 'Олена', rating: 5, text: 'Після тижня присідань спина менше болить.', createdAt: '2026-12-02' },
  { id: 'r2', itemId: 'ex-1', author: 'Максим', rating: 4, text: 'Важливо стежити за положенням колін.', createdAt: '2026-12-05' },
  { id: 'r3', itemId: 'ex-1', author: 'Ірина', rating: 5, text: 'Додала гантелі за місяць, прогрес помітний.', createdAt: '2026-12-11' },
  { id: 'r4', itemId: 'ex-2', author: 'Дмитро', rating: 4, text: 'Спершу робив від колін, зараз уже класичні.', createdAt: '2026-12-06' },
  { id: 'r5', itemId: 'ex-2', author: 'Софія', rating: 5, text: 'Проста вправа без обладнання.', createdAt: '2026-12-09' },
  { id: 'r6', itemId: 'ex-3', author: 'Андрій', rating: 3, text: 'Тримати 45 секунд складніше, ніж здається.', createdAt: '2026-12-07' },
  { id: 'r7', itemId: 'ex-3', author: 'Марія', rating: 4, text: 'Добре зміцнює прес.', createdAt: '2026-12-12' },
];
