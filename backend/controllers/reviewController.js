import mongoose from 'mongoose';
import BorrowRequest from '../models/BorrowRequest.js';
import Item from '../models/Item.js';
import Review from '../models/Review.js';
import User from '../models/User.js';

const reviewerFields = 'name profileImage';
const requestBody = (body) =>
  body && typeof body === 'object' && !Array.isArray(body) ? body : null;

export const submitReview = async (req, res, next) => {
  const data = requestBody(req.body);
  if (!data) {
    return res.status(400).json({ message: 'Request body must be a JSON object.' });
  }

  const invalidField = Object.keys(data).find(
    (field) => !['borrowRequestId', 'rating', 'comment'].includes(field)
  );
  if (invalidField) {
    return res.status(400).json({ message: `Field "${invalidField}" cannot be set.` });
  }

  if (
    typeof data.borrowRequestId !== 'string' ||
    !mongoose.isValidObjectId(data.borrowRequestId)
  ) {
    return res.status(400).json({ message: 'A valid borrow request ID is required.' });
  }
  if (!Number.isInteger(data.rating) || data.rating < 1 || data.rating > 5) {
    return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5.' });
  }
  if (data.comment !== undefined && typeof data.comment !== 'string') {
    return res.status(400).json({ message: 'Comment must be a string.' });
  }
  if (typeof data.comment === 'string' && data.comment.length > 2000) {
    return res.status(400).json({ message: 'Comment must not exceed 2000 characters.' });
  }

  try {
    const borrowRequest = await BorrowRequest.findById(data.borrowRequestId);
    if (!borrowRequest) {
      return res.status(404).json({ message: 'Borrow request not found.' });
    }
    if (borrowRequest.status !== 'Returned') {
      return res.status(409).json({
        message: 'A review can only be submitted after the item has been returned.',
      });
    }

    let reviewedUser;
    let reviewType;
    if (borrowRequest.borrower.toString() === req.user.id) {
      reviewedUser = borrowRequest.owner;
      reviewType = 'Borrower';
    } else if (borrowRequest.owner.toString() === req.user.id) {
      reviewedUser = borrowRequest.borrower;
      reviewType = 'Lender';
    } else {
      return res.status(403).json({
        message: 'Only the borrower or item owner can review this transaction.',
      });
    }

    if (reviewedUser.toString() === req.user.id) {
      return res.status(400).json({ message: 'You cannot review yourself.' });
    }

    const review = await Review.create({
      reviewer: req.user.id,
      reviewedUser,
      item: borrowRequest.item,
      borrowRequest: borrowRequest._id,
      rating: data.rating,
      comment: data.comment,
      reviewType,
    });
    await review.populate('reviewer', reviewerFields);

    return res.status(201).json({
      message: 'Review submitted successfully.',
      review,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'You have already reviewed this borrowing transaction.',
      });
    }
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    return next(error);
  }
};

export const getUserReviews = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.userId)) {
    return res.status(400).json({ message: 'Invalid user ID.' });
  }

  try {
    const user = await User.findById(req.params.userId).select('name profileImage');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const filter = { reviewedUser: user._id };
    const [reviews, ratingStats] = await Promise.all([
      Review.find(filter)
        .populate('reviewer', reviewerFields)
        .sort({ createdAt: -1 }),
      Review.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            averageRating: { $avg: '$rating' },
            totalReviews: { $sum: 1 },
          },
        },
      ]),
    ]);

    return res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        profileImage: user.profileImage,
      },
      reviews,
      averageRating: ratingStats[0]?.averageRating ?? 0,
      totalReviews: ratingStats[0]?.totalReviews ?? 0,
    });
  } catch (error) {
    return next(error);
  }
};

export const getItemReviews = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.itemId)) {
    return res.status(400).json({ message: 'Invalid item ID.' });
  }

  try {
    const item = await Item.findById(req.params.itemId).select('title');
    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    const filter = { item: item._id };
    const [reviews, ratingStats] = await Promise.all([
      Review.find(filter)
        .populate('reviewer', reviewerFields)
        .sort({ createdAt: -1 }),
      Review.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            averageRating: { $avg: '$rating' },
            totalReviews: { $sum: 1 },
          },
        },
      ]),
    ]);

    return res.status(200).json({
      item: { id: item._id, title: item.title },
      reviews,
      averageRating: ratingStats[0]?.averageRating ?? 0,
      totalReviews: ratingStats[0]?.totalReviews ?? 0,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteReview = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid review ID.' });
  }

  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }
    if (review.reviewer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only delete your own reviews.' });
    }

    await review.deleteOne();
    return res.status(200).json({ message: 'Review deleted successfully.' });
  } catch (error) {
    return next(error);
  }
};
