const app = require('./app');
const connectDb = require('./config/db');
require('dotenv').config();

const startServer = ()=>{
    connectDb();
    const port = process.env.PORT || process.env.port || 3000;
    app.listen(port,()=>{
        console.log(`Server is running on port ${port}`);
    })
}

startServer();
