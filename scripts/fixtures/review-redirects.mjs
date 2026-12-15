export function reviewRedirectFixture(revision = 'A') {
  return [
    { sourcePath: '/reviews', destination: `https://g.page/r/synthetic-${revision}/review`, statusCode: 302, preserveQuery: false },
    { sourcePath: '/tell-us-why', destination: '/contact-us', statusCode: 301, preserveQuery: false },
  ];
}

export function publishedReviewRows() {
  return reviewRedirectFixture().map(({ sourcePath, destination, statusCode, preserveQuery }) => ({
    id: sourcePath.slice(1), client: { slug: 'sonshine-roofing' }, status: 'published',
    source_path: sourcePath, destination_url: destination, status_code: statusCode, preserve_query: preserveQuery,
  }));
}
