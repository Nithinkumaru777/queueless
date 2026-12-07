const express = require('express');
const { getPublicBoard } = require('../controllers/publicController');

const router = express.Router();

router.get('/board/:hospitalId', getPublicBoard);

module.exports = router;
