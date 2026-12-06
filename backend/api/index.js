process.env.TZ = 'Africa/Cairo';
const connectDB = require('../src/config/db');
const app = require('../src/app');

let isConnected = false;

module.exports = async (req, res) => {
  try {
    if (!process.env.MONGODB_URI) {
      return res.status(500).json({
        success: false,
        message: 'MONGODB_URI environment variable is not set in Vercel',
      });
    }
    if (!isConnected) {
      await connectDB();
      isConnected = true;
    }
    return app(req, res);
  } catch (error) {
    console.error('Vercel Serverless Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Internal Server Error',
    });
  }
};
