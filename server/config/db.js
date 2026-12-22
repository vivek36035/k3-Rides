const mongoose = require('mongoose');

let isConnected = false;

function maskUri(rawUri) {
  return String(rawUri || '').replace(/(\/\/[^:/?#]+:)([^@]+)(@)/, '$1***$3');
}

async function connectDB() {
  const uri = (process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/k3rides').trim();
  const isAtlas = uri.startsWith('mongodb+srv://');

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: isAtlas ? 10000 : 3000,
    });
    isConnected = true;
    console.log(`[DB] Connected to MongoDB${isAtlas ? ' Atlas' : ''}: ${maskUri(uri)}`);
    return true;
  } catch (err) {
    isConnected = false;
    console.warn(`[DB] MongoDB unavailable (${err.message}). Running with persistent local JSON store.`);
    return false;
  }
}

function getDBStatus() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/k3rides';
  return {
    connected: isConnected && mongoose.connection.readyState === 1,
    mode: isConnected && mongoose.connection.readyState === 1 ? 'mongodb' : 'local-json-fallback',
    uri: maskUri(uri),
  };
}

module.exports = { connectDB, getDBStatus };
