require('dotenv').config({ path: '../.env' });

const app = require('./app');
const connectDB = require('./config/db');
const { startScheduler, catchUpTransitions } = require('./scheduler/taskScheduler');

const PORT = process.env.PORT || 5000;

const start = async () => {
  // 1. Connect to MongoDB
  await connectDB();

  // 2. Run catch-up transitions before accepting requests
  await catchUpTransitions();

  // 3. Start HTTP server
  const server = app.listen(PORT, () => {
    console.log(`SkillForge AI server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
  });

  // 4. Start periodic scheduler
  startScheduler();

  // Graceful shutdown
  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    server.close(() => {
      console.log('HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
