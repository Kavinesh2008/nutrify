const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

//Getting route configs
const userRoutes = require('./Routes/userRoutes');
const foodRoutes = require('./Routes/foodRoutes');
const trackRoutes = require('./Routes/trackRouter');

//Creating server
const app = express();

//Appling middlewares and security to all routes
app.use(express.json());
app.use(helmet());
app.use(cors());

//Routes
app.use('/api/users',userRoutes);
app.use('/api/tracks',trackRoutes);
app.use('/api/foods',foodRoutes);

module.exports=app;