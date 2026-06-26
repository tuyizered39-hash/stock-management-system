const express = require('express');
const router = express.Router();
const importController = require('../controllers/importController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.get('/', (req, res) => res.json({ message: 'Get imports history - Coming soon!' }));
router.post('/', importController.importProduct);

module.exports = router;