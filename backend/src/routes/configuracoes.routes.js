const { Router } = require('express');
const { publicas } = require('../controllers/adminConfiguracoes.controller');

const router = Router();

router.get('/', publicas);

module.exports = router;
