import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reviewedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
    },
    borrowRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BorrowRequest',
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: 'Rating must be a whole number.',
      },
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    reviewType: {
      type: String,
      enum: ['Borrower', 'Lender'],
      required: true,
    },
  },
  { timestamps: true }
);

reviewSchema.index({ borrowRequest: 1, reviewer: 1 }, { unique: true });
reviewSchema.index({ reviewedUser: 1, createdAt: -1 });
reviewSchema.index({ item: 1, createdAt: -1 });

const Review = mongoose.model('Review', reviewSchema);

export default Review;
