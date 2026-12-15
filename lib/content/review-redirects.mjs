export const REVIEW_PATHS = ['/reviews', '/tell-us-why'];

// Only these two fixed paths bypass ordinary Next query forwarding. The CMS owns
// the destinations, including a neutral /contact-us fallback for a Google outage.
export function validateReviewRedirects(rules) {
  const write = rules.find(rule => rule.sourcePath === '/reviews');
  const retired = rules.find(rule => rule.sourcePath === '/tell-us-why');
  if (
    rules.length !== 2 ||
    write?.statusCode !== 302 ||
    retired?.statusCode !== 301 ||
    rules.some(rule => rule.preserveQuery !== false || typeof rule.destination !== 'string' ||
      rule.destination !== rule.destination.trim()) ||
    (write.destination !== '/contact-us' && !/^https:\/\/g\.page\/r\/[A-Za-z0-9_-]+\/review$/.test(write.destination)) ||
    retired.destination !== '/contact-us'
  ) {
    throw new Error('[directus-redirects] Require exact /reviews (302) and /tell-us-why (301) rules with approved destinations and preserve_query=false.');
  }
}
