export type ReviewRedirect = {
  sourcePath: '/reviews' | '/tell-us-why';
  statusCode: 301 | 302;
  destination: string;
  preserveQuery: false;
};
export const REVIEW_PATHS: readonly string[];
export function validateReviewRedirects(rules: ReviewRedirect[]): void;
