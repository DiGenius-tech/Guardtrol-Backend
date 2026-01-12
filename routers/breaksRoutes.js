const express = require('express');
const router = express.Router();
const breaksController = require('../controllers/breaksController');
const auth = require('../middleware/auth'); // Assuming you have auth middleware

// Apply auth middleware to all routes
router.use(auth);

// Get all breaks for a beat
router.get('/:beatId', breaksController.getBreaks);

// Create a new break
router.post('/', breaksController.createBreak);

// Delete a break
router.delete('/:breakId', breaksController.deleteBreak);

module.exports = router;