const limiter = require('express-rate-limit')

const rateLimit = limiter.rateLimit({
    windowMs: 5*60*1000,
    limit:5,
    message:"Too many requests from this IP"
})

module.exports=rateLimit;