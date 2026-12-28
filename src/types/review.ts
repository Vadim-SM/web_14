export interface Review {
  readonly id: string;
  readonly itemId: string;
  author: string;
  rating: number;
  text: string;
  createdAt: string;
}
