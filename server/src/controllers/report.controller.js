/**
 * Reports Controller (Person 2 - Phase 6)
 */

const reportService = require('../services/report.service');

exports.getReportJson = async (req, res, next) => {
  try {
    const { reportType, semester, section, subjectId } = req.query;
    if (!reportType) {
      return res.status(400).json({ success: false, message: 'reportType query parameter is required' });
    }
    const data = await reportService.getReportData(reportType, { semester, section, subjectId });
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

exports.exportPdfReport = async (req, res, next) => {
  try {
    const { reportType, semester, section, subjectId } = req.query;
    if (!reportType) {
      return res.status(400).json({ success: false, message: 'reportType query parameter is required' });
    }
    await reportService.streamPdfReport(reportType, { semester, section, subjectId }, res);
  } catch (err) {
    next(err);
  }
};

