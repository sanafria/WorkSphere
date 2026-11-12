/**
 * Audit Trail Controller (Person 3 - Phase 6)
 */

const auditService = require('../services/audit.service');

exports.getAuditLogs = async (req, res, next) => {
  try {
    const filters = {
      actor: req.query.actor,
      action: req.query.action,
      search: req.query.search,
      limit: req.query.limit
    };
    const logs = await auditService.getLogs(filters);
    res.status(200).json({ success: true, count: logs.length, data: logs });
  } catch (err) {
    next(err);
  }
};

