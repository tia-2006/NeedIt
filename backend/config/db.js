import mongoose from 'mongoose';

const connectDB = async () => {
  const { MONGODB_URI: mongoUri } = process.env;

  if (!mongoUri || !mongoUri.startsWith('mongodb')) {
    throw new Error(
      'MONGODB_URI is missing or invalid. Configure a MongoDB connection string in backend/.env.'
    );
  }

  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB.');
};

export default connectDB;
