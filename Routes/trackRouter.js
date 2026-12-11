const express = require('express');
const router = express.Router();
const {addFoodTrack,myTrack,myTrackDate} = require('../controllers/trackcontrollers');
const {middleware} = require('../middlewares/AuthMiddleWare');

router.post('/addFoodTrack',middleware,addFoodTrack);
router.get('/myTrack/:id',middleware,myTrack);
router.get('/myTrack/:id/:date',middleware,myTrackDate);

module.exports = router;