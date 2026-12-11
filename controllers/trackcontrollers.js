const trackModel = require('../models/TrackSchema');

const addFoodTrack = async(req,res)=>{
    let userData = req.body;
    try{
        let data = await trackModel.create(userData);
        res.status(201).send({"message":"Food added successfully"})
    }catch(err){
        res.status(500).send({"message":"Internal Server error"});
        console.log(err);
    }
}

const myTrack = async(req,res)=>{
    let Id = req.params.id;
    try{
        let data = await trackModel.findOne({userId:Id});
        res.status(200).send(data);
    }
    catch(err){
        res.status(500).send({"message":"Internal server error"});
        console.log(err);
    }
}

const myTrackDate = async(req,res)=>{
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
}

module.exports={addFoodTrack,myTrack,myTrackDate};
