const mongoose = require('mongoose');

let trackSchema = mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"users",
        required:[true,"UserId is mandatory"]
    },
    foodId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"foods",
        required:[true,"FoodId is mandatory"]
    },
    date:{
        type:String,
        default:new Date().toLocaleDateString()
    },
    quantity:{
        type:Number,
        required:[true,"Quantity is mandatory"]
    }
},{timestamps:true})

let trackModel = mongoose.model("track",trackSchema);

module.exports=trackModel;