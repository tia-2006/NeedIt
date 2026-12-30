import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';

const startServer = async () => {
  const port = Number(process.env.PORT || 5000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a whole number between 1 and 65535.');
  }

  await connectDB();

  app.listen(port, () => {
    console.log(`NeedIt API listening on port ${port}.`);
  });
};

startServer().catch((error) => {
  console.error(`Server startup failed: ${error.message}`);
  process.exitCode = 1;
});
