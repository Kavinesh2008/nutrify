const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const userModel = require('../models/UserSchema')

const register = (req,res)=>
{
    let userData  = req.body;
    try{
        bcrypt.hash(userData.password,10,async(err,hashedPassword)=>{
        if(!err){
            userData.password = hashedPassword;
            let data = await userModel.create(userData);
            res.status(201).send({"message":"User registered successfully"});
        }
        else{
            console.log(err);
        }
    })
    }
    catch(err){
        console.log(err);
    }
}

const login = async(req,res)=>{
    const userData = req.body || {};
    if(!userData.email || !userData.password){
        return res.status(400).json({"message":"Email and password are required"});
    }

    try{
        const data = await userModel.findOne({email:userData.email});
        if(!data){
            return res.status(401).json({"message":"Email or password is not valid"});
        }

        const passwordMatches = await bcrypt.compare(userData.password,data.password);
        if(!passwordMatches){
            return res.status(401).json({"message":"Email or password is not valid"});
        }

        if(!process.env.secret_key){
            return res.status(500).json({"message":"Authentication is not configured. Set the secret_key environment variable."});
        }

        jwt.sign({id:data._id,role:data.role,email:data.email},process.env.secret_key,(err,token)=>{
            if(err || !token){
                console.error("Token generation failed",err);
                return res.status(500).json({"message":"Could not create a sign-in session. Check the server authentication configuration."});
            }
            return res.status(200).json({"message":"Token generated successfully","token":token});
        });
    }
    catch(err){
        console.error("Login failed",err);
        return res.status(500).json({"message":"Unable to sign in right now"});
    }
}

module.exports = {register,login};