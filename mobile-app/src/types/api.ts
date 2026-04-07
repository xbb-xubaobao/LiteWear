// API Response envelope
export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data: T;
}

// Pagination wrapper
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}
