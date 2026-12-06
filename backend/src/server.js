process.env.TZ = 'Africa/Cairo';
require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log('');
      console.log('╔══════════════════════════════════════════╗');
      console.log('║        🚀 ERP System Backend API          ║');
      console.log('╠══════════════════════════════════════════╣');
      console.log(`║  Port        : ${PORT}                       ║`);
      console.log(`║  Environment : ${process.env.NODE_ENV}              ║`);
      console.log(`║  Client URL  : ${process.env.CLIENT_URL}  ║`);
      console.log('╚══════════════════════════════════════════╝');
      console.log('');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
