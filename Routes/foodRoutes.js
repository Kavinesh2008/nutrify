const express = require('express');
const router = express.Router();
const {foods,search,addNewFood} = require('../controllers/foodcontrollers');
const {middleware,adminMiddleWare} = require('../middlewares/AuthMiddleWare');

router.get('/foods',middleware,foods);
router.get("/foods/:name",middleware,search);
router.post("/addNewDish",middleware,adminMiddleWare,addNewFood);

module.exports = router;