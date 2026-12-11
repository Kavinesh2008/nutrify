const express = require('express');
const router = express.Router();

const {login,register} = require('../controllers/usercontrollers');
const rateLimit = require('../middlewares/RateLimiter');

router.post("/login",rateLimit,login);
router.post("/register",rateLimit,register);

module.exports=router;