const express = require('express');
const router = express.Router();
const exportController = require('../controllers/exportController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.get('/', (req, res) => res.json({ message: 'Get exports history - Coming soon!' }));
router.post('/', exportController.exportProduct);

module.exports = router;