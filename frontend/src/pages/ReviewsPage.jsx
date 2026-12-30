import { useEffect, useState } from 'react';
import { LoaderCircle, MessageSquareText, Send, Star } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../components/Button.jsx';
import { ErrorState, LoadingState } from '../components/AsyncState.jsx';
import ReviewCard from '../components/ReviewCard.jsx';
import StarRatingInput from '../components/StarRatingInput.jsx';
import { getApiErrorMessage } from '../services/api.js';
import { useAuth } from '../services/useAuth.js';
import {
  getMyBorrowRequests,
  getReceivedBorrowRequests,
} from '../services/borrowService.js';
import {
  deleteReview,
  getItemReviews,
  getUserReviews,
  submitReview,
} from '../services/reviewService.js';

function getReviewerId(review) {
  return String(
    typeof review.reviewer === 'string'
      ? review.reviewer
      : review.reviewer?._id || review.reviewer?.id || ''
  );
}

function getItemId(request) {
  return String(request.item?._id || request.item?.id || '');
}

export default function ReviewsPage() {
  const { user } = useAuth();
  const userId = String(user?.id || user?._id || '');
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedBorrowId = searchParams.get('borrowRequestId') || '';
  const [tabState, setTabState] = useState('received');
  const activeTab = requestedBorrowId ? 'write' : tabState;
  const [retryCount, setRetryCount] = useState(0);
  const [reviewState, setReviewState] = useState({
    receivedReviews: [],
    averageRating: 0,
    totalReviews: 0,
    authoredReviews: [],
    eligibleRequests: [],
    completedRequests: [],
    loading: true,
    error: '',
  });
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('success');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      getUserReviews(userId),
      getMyBorrowRequests(),
      getReceivedBorrowRequests(),
    ])
      .then(async ([userSummary, sentRequests, receivedRequests]) => {
        const completedRequests = [
          ...sentRequests
            .filter((request) => request.status === 'Returned')
            .map((request) => ({ ...request, direction: 'borrower' })),
          ...receivedRequests
            .filter((request) => request.status === 'Returned')
            .map((request) => ({ ...request, direction: 'owner' })),
        ];
        const itemIds = [
          ...new Set(
            completedRequests.map(getItemId).filter(Boolean)
          ),
        ];
        const itemReviewSummaries = await Promise.all(
          itemIds.map((itemId) => getItemReviews(itemId))
        );
        if (!active) return;

        const requestsById = new Map(
          completedRequests.map((request) => [request.id, request])
        );
        const authoredReviews = itemReviewSummaries.flatMap((summary) =>
          summary.reviews
            .filter((review) => getReviewerId(review) === userId)
            .map((review) => {
              const request = requestsById.get(String(review.borrowRequest));
              return {
                ...review,
                itemTitle: request?.item?.title || 'NeedIt item',
              };
            })
        );
        const reviewedRequestIds = new Set(
          authoredReviews.map((review) => String(review.borrowRequest))
        );
        const eligibleRequests = completedRequests.filter(
          (request) => !reviewedRequestIds.has(request.id)
        );

        setReviewState({
          receivedReviews: userSummary.reviews,
          averageRating: userSummary.averageRating,
          totalReviews: userSummary.totalReviews,
          authoredReviews,
          eligibleRequests,
          completedRequests,
          loading: false,
          error: '',
        });
      })
      .catch((error) => {
        if (active) {
          setReviewState((current) => ({
            ...current,
            loading: false,
            error: getApiErrorMessage(error),
          }));
        }
      });

    return () => {
      active = false;
    };
  }, [userId, retryCount]);

  const selectedRequest = reviewState.eligibleRequests.find(
    (request) => request.id === requestedBorrowId
  );
  const requestedTransactionExists = reviewState.completedRequests.some(
    (request) => request.id === requestedBorrowId
  );

  const changeTab = (nextTab) => {
    setTabState(nextTab);
    if (requestedBorrowId) setSearchParams({});
    setNotice('');
  };

  const selectRequest = (borrowRequestId) => {
    setSearchParams(
      borrowRequestId ? { borrowRequestId } : {}
    );
    setTabState('write');
    setNotice('');
  };

  const retryReviews = () => {
    setReviewState((current) => ({
      ...current,
      loading: true,
      error: '',
    }));
    setRetryCount((count) => count + 1);
  };

  const handleSubmitReview = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (!selectedRequest) {
      setNoticeType('error');
      setNotice('Choose an eligible completed borrowing transaction.');
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setNoticeType('error');
      setNotice('Choose a star rating before submitting your review.');
      return;
    }

    setIsSubmitting(true);
    setNotice('');
    try {
      const submitted = await submitReview({
        borrowRequestId: selectedRequest.id,
        rating,
        comment: comment.trim(),
      });
      const authoredReview = {
        ...submitted,
        itemTitle: selectedRequest.item?.title || 'NeedIt item',
      };
      setReviewState((current) => ({
        ...current,
        authoredReviews: [authoredReview, ...current.authoredReviews],
        eligibleRequests: current.eligibleRequests.filter(
          (request) => request.id !== selectedRequest.id
        ),
      }));
      setRating(0);
      setComment('');
      setNoticeType('success');
      setNotice('Your review was submitted.');
      setSearchParams({});
      setTabState('mine');
    } catch (error) {
      setNoticeType('error');
      setNotice(getApiErrorMessage(error));
      if (error.response?.status === 409) {
        setRetryCount((count) => count + 1);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteReview = async (review) => {
    if (deletingId) return;
    if (!window.confirm('Delete your review? This cannot be undone.')) return;
    setDeletingId(review.id);
    setNotice('');
    try {
      await deleteReview(review.id);
      const requestId = String(review.borrowRequest);
      const completedRequest = reviewState.completedRequests.find(
        (request) => request.id === requestId
      );
      setReviewState((current) => ({
        ...current,
        authoredReviews: current.authoredReviews.filter(
          (entry) => entry.id !== review.id
        ),
        eligibleRequests: completedRequest
          ? [completedRequest, ...current.eligibleRequests]
          : current.eligibleRequests,
      }));
      setNoticeType('success');
      setNotice('Your review was deleted.');
    } catch (error) {
      setNoticeType('error');
      setNotice(getApiErrorMessage(error));
    } finally {
      setDeletingId('');
    }
  };

  const requestLabel = (request) => {
    const itemTitle = request.item?.title || 'NeedIt item';
    const otherPerson =
      request.direction === 'borrower'
        ? request.owner?.name || 'the owner'
        : request.borrower?.name || 'the borrower';
    const role =
      request.direction === 'borrower'
        ? `Owner: ${otherPerson}`
        : `Borrower: ${otherPerson}`;
    return `${itemTitle} - ${role}`;
  };

  return (
    <div className="workspace-page reviews-page">
      <div className="page-heading workspace-heading">
        <div>
          <span className="eyebrow">Trust is built together</span>
          <h1>Reviews</h1>
          <p>Share feedback after a completed return and see what neighbours say about you.</p>
        </div>
        <span className="review-summary">
          <Star size={18} fill="currentColor" />
          <strong>{reviewState.averageRating.toFixed(1)}</strong>
          <small>{reviewState.totalReviews} reviews received</small>
        </span>
      </div>

      <div className="request-tabs review-tabs" role="tablist" aria-label="Reviews">
        <button
          type="button"
          className={activeTab === 'received' ? 'active' : ''}
          onClick={() => changeTab('received')}
          role="tab"
          aria-selected={activeTab === 'received'}
        >
          Received <span>{reviewState.totalReviews}</span>
        </button>
        <button
          type="button"
          className={activeTab === 'mine' ? 'active' : ''}
          onClick={() => changeTab('mine')}
          role="tab"
          aria-selected={activeTab === 'mine'}
        >
          My reviews <span>{reviewState.authoredReviews.length}</span>
        </button>
        <button
          type="button"
          className={activeTab === 'write' ? 'active' : ''}
          onClick={() => changeTab('write')}
          role="tab"
          aria-selected={activeTab === 'write'}
        >
          Write a review
        </button>
      </div>

      {notice && (
        <p
          className={`form-notice ${noticeType}`}
          role={noticeType === 'error' ? 'alert' : 'status'}
        >
          {notice}
        </p>
      )}

      {reviewState.loading ? (
        <LoadingState message="Loading reviews..." />
      ) : reviewState.error ? (
        <ErrorState message={reviewState.error} onRetry={retryReviews} />
      ) : activeTab === 'received' ? (
        reviewState.receivedReviews.length ? (
          <div className="review-list">
            {reviewState.receivedReviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        ) : (
          <div className="empty-state review-empty-state">
            <span className="empty-icon"><Star size={22} /></span>
            <h2>No reviews received yet</h2>
            <p>Reviews from completed NeedIt transactions will appear here.</p>
          </div>
        )
      ) : activeTab === 'mine' ? (
        reviewState.authoredReviews.length ? (
          <div className="review-list">
            {reviewState.authoredReviews.map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                itemTitle={review.itemTitle}
                canDelete
                deleting={deletingId === review.id}
                deleteDisabled={Boolean(deletingId)}
                onDelete={handleDeleteReview}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state review-empty-state">
            <span className="empty-icon"><MessageSquareText size={22} /></span>
            <h2>You have not written a review</h2>
            <p>Reviews you submit after a completed return will be listed here.</p>
          </div>
        )
      ) : (
        <form className="write-review-card card-surface" onSubmit={handleSubmitReview}>
          <span className="eyebrow">A completed transaction</span>
          <h2>How did it go?</h2>
          <p>Choose a returned borrowing, then leave an honest rating for the other neighbour.</p>
          {!reviewState.eligibleRequests.length && (
            <p className="field-hint">
              {reviewState.completedRequests.length
                ? 'You have already reviewed all completed transactions.'
                : 'Reviews become available after an owner confirms a return.'}
            </p>
          )}
          <label className="form-field">
            <span className="field-label">Completed borrowing</span>
            <select
              value={requestedBorrowId}
              onChange={(event) => selectRequest(event.target.value)}
              required
            >
              <option value="">Select a returned transaction</option>
              {reviewState.eligibleRequests.map((request) => (
                <option key={request.id} value={request.id}>
                  {requestLabel(request)}
                </option>
              ))}
            </select>
          </label>
          {requestedBorrowId && !selectedRequest && (
            <p className="form-notice error" role="alert">
              {requestedTransactionExists
                ? 'You have already reviewed this transaction.'
                : 'This transaction is not available for review. Only returned borrowings can be reviewed once.'}
            </p>
          )}
          {selectedRequest && (
            <p className="field-hint">
              {selectedRequest.direction === 'borrower'
                ? `You are reviewing ${selectedRequest.owner?.name || 'the item owner'}.`
                : `You are reviewing ${selectedRequest.borrower?.name || 'the borrower'}.`}
            </p>
          )}
          <div className="form-field">
            <span className="field-label">Choose a rating</span>
            <StarRatingInput
              value={rating}
              onChange={setRating}
              disabled={isSubmitting}
            />
            <span className="field-hint" aria-live="polite">
              {rating ? `${rating} out of 5 stars` : 'Select 1 to 5 stars'}
            </span>
          </div>
          <label className="form-field">
            <span className="field-label">Your review <small>(optional)</small></span>
            <textarea
              rows="4"
              maxLength={2000}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Share a little about your experience..."
            />
            <span className="field-hint">{comment.length}/2000 characters</span>
          </label>
          <Button
            type="submit"
            disabled={isSubmitting || !selectedRequest}
          >
            {isSubmitting ? (
              <LoaderCircle className="auth-spinner" size={15} />
            ) : (
              <Send size={15} />
            )}
            {isSubmitting ? 'Submitting...' : 'Submit review'}
          </Button>
        </form>
      )}

      <div className="soft-promo review-promo">
        <MessageSquareText size={20} />
        <span>
          <strong>Every review makes borrowing better.</strong> A few kind words can help a neighbour feel at home in the community.
        </span>
      </div>
    </div>
  );
}
