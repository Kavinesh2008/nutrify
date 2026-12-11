const jwt = require('jsonwebtoken');

const middleware = (req,res,next)=>{
    let auth = req.headers.authorization;
    if(!auth){
        res.status(401).send({"message":"Unathorized user"});
    }else{
        let token = auth.split(" ")[1];
        if(!token){
            res.status(401).send({"message":"Unathorized user"});
        }else{
            jwt.verify(token,process.env.secret_key,(err,success)=>{
                if(success){
                    req.user = success;
                    console.log(success);
                    next();
                }else{
                    res.status(401).send({"message":"Invalid Token"})
                }
            })
        }
    }
}

const adminMiddleWare = (req,res,next)=>{
    if(req.user.role!="admin"){
        res.status(401).send("Only admins are allowed");
    }else{
        next();
    }
}

module.exports={middleware,adminMiddleWare};