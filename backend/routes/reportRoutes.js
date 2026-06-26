const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const authMiddleware = require('../middleware/authMiddleware');

// All routes require authentication
router.get('/', authMiddleware, reportController.getAllReports);
router.post('/', authMiddleware, reportController.submitReport);
router.put('/:reportId/status', authMiddleware, reportController.updateReportStatus);

module.exports = router;