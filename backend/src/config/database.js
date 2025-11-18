const mongoose = require('mongoose');

/**
 * Database connection manager
 * Handles MongoDB connection with retry logic
 */
class DatabaseManager {
  constructor() {
    this.connection = null;
    this.isConnected = false;
  }

  /**
   * Connect to MongoDB
   */
  async connect() {
    try {
      // Check if MongoDB URI is configured
      if (!process.env.MONGODB_URI || process.env.MONGODB_URI === 'mongodb://localhost:27017/vandalai') {
        // Try to connect, but fall back to mock if it fails
        const options = {
          maxPoolSize: 10,
          serverSelectionTimeoutMS: 3000,
          socketTimeoutMS: 3000,
        };

        try {
          this.connection = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/vandalai', options);
          this.isConnected = true;
          console.log(`✅ MongoDB connected: ${this.connection.connection.host}`);
        } catch (mongoError) {
          console.warn('⚠️  MongoDB not available, using mock database for development');
          console.warn('   Install MongoDB or use MongoDB Atlas for production');
          const mockDb = require('./mock-database');
          await mockDb.connect();
          this.useMock = true;
          this.isConnected = true;
          return;
        }
      } else {
        const options = {
          maxPoolSize: 10,
          serverSelectionTimeoutMS: 5000,
          socketTimeoutMS: 45000,
        };

        this.connection = await mongoose.connect(process.env.MONGODB_URI, options);
        this.isConnected = true;
        console.log(`✅ MongoDB connected: ${this.connection.connection.host}`);
      }

      // Handle connection events (only if not using mock)
      if (!this.useMock) {
        mongoose.connection.on('error', (err) => {
          console.error('❌ MongoDB connection error:', err);
          this.isConnected = false;
        });

        mongoose.connection.on('disconnected', () => {
          console.warn('⚠️  MongoDB disconnected');
          this.isConnected = false;
        });

        // Graceful shutdown
        process.on('SIGINT', async () => {
          await this.disconnect();
          process.exit(0);
        });
      }

    } catch (error) {
      console.error('❌ MongoDB connection failed:', error.message);
      throw error;
    }
  }

  /**
   * Disconnect from MongoDB
   */
  async disconnect() {
    if (this.connection) {
      await mongoose.connection.close();
      this.isConnected = false;
      console.log('🔌 MongoDB connection closed');
    }
  }

  /**
   * Check if connected
   */
  checkConnection() {
    if (this.useMock) {
      return this.isConnected;
    }
    return this.isConnected && mongoose.connection.readyState === 1;
  }
}

module.exports = new DatabaseManager();
