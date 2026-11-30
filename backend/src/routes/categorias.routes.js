const { Router } = require('express');
const categorias = require('../controllers/categorias.controller');

const router = Router();

router.get('/', categorias.listar);

module.exports = router;
