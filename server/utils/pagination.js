/** Default list page size — 5 items per page across all paginated APIs */
export const DEFAULT_PAGE_SIZE = 5;

/** Maximum allowed page size to prevent abuse */
export const MAX_PAGE_SIZE = 100;

/**
 * Parse ?page=&limit= from query string.
 * @param {object} query - req.query
 * @returns {{ page: number, limit: number, skip: number }}
 */
export function parsePagination(query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, parseInt(query.limit, 10) || DEFAULT_PAGE_SIZE)
  );
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

/**
 * Build standard pagination metadata for JSON list responses.
 */
export function paginationMeta(page, limit, total) {
  return {
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}
