const { Router } = require('express');
const { colecoesPublicas } = require('../controllers/adminCatalogo.controller');

const router = Router();

router.get('/', colecoesPublicas);

module.exports = router;
