const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const authMiddleware = require('../middleware/authMiddleware');

// All routes require authentication
router.get('/', authMiddleware, employeeController.getAllEmployees);
router.post('/', authMiddleware, employeeController.addEmployee);
router.delete('/:employeeId', authMiddleware, employeeController.removeEmployee);

module.exports = router;