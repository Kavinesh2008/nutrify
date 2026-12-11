const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const helmet = require('helmet');
const limiter = require('express-rate-limit')
const userModel = require('./models/UserSchema');
const foodModel = require('./models/FoodSchema');
const trackModel = require('./models/TrackSchema');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json()); // MiddleWare to get data from the client
// app.use(middleWare); add middleWare to every endpoints including login and register
app.use(helmet());
app.use(cors());

const rateLimit = limiter.rateLimit({
    windowMs: 5*60*1000,
    limit:5,
    message:"Too many requests from this IP"
})

app.use("/login",rateLimit);
app.use("/register",rateLimit);

function middleWare(req,res,next){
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

//Auth middleWare
function AuthMiddleWare(req,res,next){
    if(req.user.role!="admin"){
        res.status(401).send("Only admins are allowed");
    }else{
        next();
    }
}

app.post('/register',(req,res)=>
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
})

app.post('/login',async(req,res)=>{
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
})

app.get('/foods',middleWare,async(req,res)=>{
    try{
        let data = await foodModel.find();
        res.status(200).send(data);
    }catch(err){
        console.log(err);
    }
})

app.get("/foods/:name",middleWare,async(req,res)=>{
    let username = req.params.name;
    try{
        let data = await foodModel.find({name:{$regex:username,$options:'i'}});
        if(!data){
            res.status(404).send({"message":"Food item not found"});
        }else{
            res.status(200).send(data);
        }
    }catch(err){
        res.status(500).send({"message":"Internal server error"});
        console.log(err);
    }
})

app.post('/addFoodTrack',middleWare,async(req,res)=>{
    let userData = req.body;
    try{
        let data = await trackModel.create(userData);
        res.status(201).send({"message":"Food added successfully"})
    }catch(err){
        res.status(500).send({"message":"Internal Server error"});
        console.log(err);
    }
})

app.get("/myTrack/:id",middleWare,async(req,res)=>{
    let Id = req.params.id;
    try{
        let data = await trackModel.findOne({userId:Id});
        res.status(200).send(data);
    }
    catch(err){
        res.status(500).send({"message":"Internal server error"});
        console.log(err);
    }
})

app.get("/myTrack/:id/:date",middleWare,async(req,res)=>{
    let id = req.params.id;
    let userdate = new Date(req.params.date);
    let stringDate = userdate.getDate()+"/"+(userdate.getMonth()+1)+"/"+userdate.getFullYear();
    try{
        let data = await trackModel.find({userId:id,date:stringDate}).populate('userId').populate('foodId')
        res.send(data);
    }catch(err){
        res.status(500).send({"message":"Internal server error"});
        console.log(err);
    }
})

app.get("/users",middleWare,AuthMiddleWare,async(req,res)=>{
    try{
        let data = await userModel.find();
        res.status(200).send(data);
    }catch(err){
        res.status(500).send({"message":"Internal server error"});
        console.log(err);
    }
})

app.post("/addNewDish",middleWare,AuthMiddleWare,async(req,res)=>{
    let userData = req.body;
    try{
        let data = await foodModel.create(userData); 
        res.status(201).send({"messgae":"Food item added successfully"});
    }catch(err){
        res.status(500).send({"message":"Internal server error"});
        console.log(err);
    }
})

mongoose.connect(process.env.mongo_url)
.then(()=>{
    console.log("connected to mongoDB");
})
.catch((err)=>{
    console.log(err);
})

app.listen(process.env.port,()=>{
    console.log("Server started on port 7175");
}) 