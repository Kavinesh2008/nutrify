const mongoose = require('mongoose');

let foodSchema = mongoose.Schema({
    name:{
        type:String,
        required:[true,"Please enter the name"],
        minlength:[3,"Name must have atleast three characters"]
    },
    category:{
        type:String,
        required:[true,"Please enter the category"],
        enum:["Fruits","Vegetables","Grains","Indian Dishes"]
    },
    image:{
        type:String,
        required:[true,"Please enter the image URL"]
    },
    servingSize:{
        type:Number,
        required:[true,"Please enter the serving size"],
        default:100
    },
    servingUnit:{
        type:String,
        required:[true,"Please enter the serving unit"],
        default:"g"
    },
    calories:{
        type:Number,
        required:[true,"Please enter the calories"]
    },
    protein:{
        type:Number,
        required:[true,"Please enter the calories"]
    },
    carbs:{
        type:Number,
        required:[true,"Please enter the calories"]
    },
    fats:{
        type:Number,
        required:[true,"Please enter the calories"]
    },
    fiber:{
        type:Number,
        required:[true,"Please enter the calories"]
    },
    sugar:{
        type:Number,
        required:[true,"Please enter the calories"]
    },
    saturatedFat:{
        type:Number,
        required:[true,"Please enter the calories"]
    },
   cholesterol:{
        type:Number,
        required:[true,"Please enter the calories"]
    },
    sodium:{
        type:Number,
        required:[true,"Please enter the calories"]
    },
    potassium:{
        type:Number,
        required:[true,"Please enter the calories"]
    },
   vitaminC:{
        type:Number,
        required:[true,"Please enter the calories"]
    },
    calcium:{
        type:Number,
        required:[true,"Please enter the calories"]
    },
    iron:{
        type:Number,
        required:[true,"Please enter the calories"]
    },
    foodType:{
        type:String,
        required:[true,"Please enter the calories"],
        enum:["Vegetarian","Non-Vegetarian"]
    },
},{timestamps:true})

let foodModel = mongoose.model("foods",foodSchema);
module.exports=foodModel;