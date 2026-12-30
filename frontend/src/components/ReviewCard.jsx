import { LoaderCircle, Star, Trash2 } from 'lucide-react';
import { formatReviewDate } from '../services/reviewService.js';

function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function ReviewCard({
  review,
  itemTitle = '',
  canDelete = false,
  onDelete,
  deleting = false,
  deleteDisabled = false,
}) {
  const reviewer = review.reviewer || {};
  const reviewerName = reviewer.name || 'NeedIt neighbour';

  return (
    <article className="review-card">
      <div className="review-card-head">
        {reviewer.profileImage ? (
          <img
            className="avatar"
            src={reviewer.profileImage}
            alt={reviewerName}
          />
        ) : (
          <span className="avatar">{initials(reviewerName)}</span>
        )}
        <div>
          <strong>{reviewerName}</strong>
          <small>
            {itemTitle ? `${itemTitle} · ` : ''}
            {formatReviewDate(review.createdAt)}
          </small>
        </div>
        <div className="review-card-actions">
          <span
            className="review-stars"
            aria-label={`${review.rating} out of 5 stars`}
          >
            {Array.from({ length: 5 }, (_, index) => (
              <Star
                key={index + 1}
                size={13}
                fill={review.rating >= index + 1 ? 'currentColor' : 'none'}
              />
            ))}
            <span>{review.rating.toFixed(1)}</span>
          </span>
          {canDelete && (
            <button
              className="text-action text-danger review-delete-button"
              type="button"
              disabled={deleteDisabled || deleting}
              aria-label={`Delete your review for ${itemTitle || 'this item'}`}
              onClick={() => onDelete(review)}
            >
              {deleting ? (
                <LoaderCircle className="auth-spinner" size={14} />
              ) : (
                <Trash2 size={14} />
              )}
              Delete
            </button>
          )}
        </div>
      </div>
      <p>{review.comment?.trim() || 'No written comment was provided.'}</p>
    </article>
  );
}
