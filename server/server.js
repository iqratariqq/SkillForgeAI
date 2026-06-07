import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';
import { startScheduler, catchUpTransitions } from './scheduler/taskScheduler.js';

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  await catchUpTransitions();

  const server = app.listen(PORT, () =>
    console.log(`SkillForge AI server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`)
  );

  startScheduler();

  const shutdown = (signal) => {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    server.close(() => { console.log('HTTP server closed.'); process.exit(0); });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

start().catch(err => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
