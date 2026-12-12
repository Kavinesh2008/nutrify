const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');

//Getting route configs
const userRoutes = require('./Routes/userRoutes');
const foodRoutes = require('./Routes/foodRoutes');
const trackRoutes = require('./Routes/trackRouter');

//Creating server
const app = express();

//Appling middlewares and security to all routes
app.use(express.json());
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            imgSrc: ["'self'", 'data:', 'https:']
        }
    }
}));
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

//Routes
app.use('/api/users',userRoutes);
app.use('/api/tracks',trackRoutes);
app.use('/api/foods',foodRoutes);

module.exports=app;