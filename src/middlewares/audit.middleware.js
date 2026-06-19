'use strict';

const ActivityLogModel = require('../models/activityLog.model');

/**
 * Record an activity log entry after a successful (<400) response.
 * Controllers may enrich the entry by setting:
 *   req.audit = { description, subjectType, subjectId, oldValues, newValues }
 */
function audit(moduleCode, action) {
  return (req, res, next) => {
    res.on('finish', () => {
      if (res.statusCode >= 400) return;
      const extra = req.audit || {};
      ActivityLogModel.create({
        userId: req.user?.id || null,
        moduleCode,
        action,
        description: extra.description || null,
        subjectType: extra.subjectType || null,
        subjectId: extra.subjectId || null,
        oldValues: extra.oldValues || null,
        newValues: extra.newValues || null,
        ip: req.ip,
        userAgent: req.get('user-agent'),
        url: req.originalUrl,
        method: req.method,
      }).catch((e) => {
        // Logging must never break the request flow.
        // eslint-disable-next-line no-console
        console.error('activity log failed:', e.message);
      });
    });
    next();
  };
}

module.exports = { audit };
