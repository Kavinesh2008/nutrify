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
    let userData = req.body;
    try{
        let data = await userModel.findOne({email:userData.email});
        if(data){
            bcrypt.compare(userData.password,data.password,(err,success)=>{
                if(success){
                    jwt.sign({id:data._id,role:data.role,email:data.email},process.env.secret_key,(err,token)=>{
                        if(!err){
                            res.status(201).send({"message":"Token generated successfully","token":token});
                        }else{
                            res.send("Token generation failed");
                        }
                    })
                }else{
                    res.send("Password not valid");
                }
            })
        }else{
            res.send("Email not found");
        }
    }
    catch(err){
        console.log(err);
    }
}

module.exports = {register,login};