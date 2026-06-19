'use strict';

/** Parse common list query params: page, perPage (limit/offset), sort, dir, search. */
function parseListQuery(query, { defaultSort = 'id', maxPerPage = 100 } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const perPage = Math.min(maxPerPage, Math.max(1, parseInt(query.perPage, 10) || 10));
  const sortColumn = (query.sort || defaultSort).toString();
  const sortDir = (query.dir || 'asc').toString().toLowerCase() === 'desc' ? 'desc' : 'asc';
  const search = (query.search || '').toString().trim();
  return {
    page,
    perPage,
    limit: perPage,
    offset: (page - 1) * perPage,
    sortColumn,
    sortDir,
    search,
  };
}

module.exports = { parseListQuery };
