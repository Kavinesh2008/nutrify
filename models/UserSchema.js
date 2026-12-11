const mongoose = require('mongoose');

let userSchema = mongoose.Schema({
    name:{
        type:String,
        required:[true,"Please enter the name"],
        minlength:[3,"Name must have atleast three characters"]
    },
    age:{
        type:Number,
        required:[true,"Please enter the age"]
    },
    email:{
        type:String,
        required:[true,"Please enter the email"],
        unique:[true,"Email already registered"]
    },
    password:{
        type:String,
        required:[true,"Please enter the password"],
        minlength:[8,"Password must contain atleast 8 characters"]
    },
    height:{
        type:Number,
        required:[true,"Please field is mandatory"],
    },
    weight:{
        type:Number,
        required:[true,"Please enter the weight"],
    },
    role:{
        type:String,
        enum:["user","admin"],
        required:[true,"Role feild is mandatory"]
    }
},{timestamps:true})

let userModel = mongoose.model("users",userSchema);

module.exports = userModel;