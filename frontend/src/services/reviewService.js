import api from './api.js';

function mapReview(review) {
  if (
    !review ||
    typeof review !== 'object' ||
    !review._id ||
    !Number.isInteger(review.rating) ||
    review.rating < 1 ||
    review.rating > 5
  ) {
    throw new Error('The server returned an invalid review.');
  }
  return { ...review, id: review._id };
}

function mapReviewSummary(data, subjectKey) {
  if (
    !data?.[subjectKey]?.id ||
    !Array.isArray(data.reviews) ||
    !Number.isFinite(data.averageRating) ||
    !Number.isSafeInteger(data.totalReviews)
  ) {
    throw new Error('The server returned an invalid reviews response.');
  }
  return {
    subject: data[subjectKey],
    reviews: data.reviews.map(mapReview),
    averageRating: data.averageRating,
    totalReviews: data.totalReviews,
  };
}

export async function getUserReviews(userId) {
  const { data } = await api.get(
    `/reviews/user/${encodeURIComponent(userId)}`
  );
  return mapReviewSummary(data, 'user');
}

export async function getItemReviews(itemId) {
  const { data } = await api.get(
    `/reviews/item/${encodeURIComponent(itemId)}`
  );
  return mapReviewSummary(data, 'item');
}

export async function submitReview({ borrowRequestId, rating, comment }) {
  const { data } = await api.post('/reviews', {
    borrowRequestId,
    rating,
    comment,
  });
  if (!data?.review) {
    throw new Error('The server returned an invalid review response.');
  }
  return mapReview(data.review);
}

export async function deleteReview(reviewId) {
  const { data } = await api.delete(
    `/reviews/${encodeURIComponent(reviewId)}`
  );
  if (typeof data?.message !== 'string') {
    throw new Error('The server returned an invalid review deletion response.');
  }
  return data;
}

export function formatReviewDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
