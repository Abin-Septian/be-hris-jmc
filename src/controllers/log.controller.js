'use strict';

const ActivityLogModel = require('../models/activityLog.model');
const { asyncHandler, paginated } = require('../utils/http');
const { parseListQuery } = require('../utils/queryParams');

const LogController = {
  list: asyncHandler(async (req, res) => {
    const q = parseListQuery(req.query, { defaultSort: 'id' });
    const { rows, total } = await ActivityLogModel.list(q);
    paginated(res, { rows, total, page: q.page, perPage: q.perPage }, 'Log aktivitas');
  }),
};

module.exports = LogController;
