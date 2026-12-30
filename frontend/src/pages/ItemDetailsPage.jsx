import { useEffect, useState } from 'react';
import { ArrowLeft, CalendarDays, CheckCircle2, Clock3, LoaderCircle, MapPin, ShieldCheck, Star } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import AvailabilityCalendar from '../components/AvailabilityCalendar.jsx';
import ProductGallery from '../components/ProductGallery.jsx';
import ProfileCard from '../components/ProfileCard.jsx';
import { Button } from '../components/Button.jsx';
import { ErrorState, LoadingState } from '../components/AsyncState.jsx';
import ReviewCard from '../components/ReviewCard.jsx';
import { getApiErrorMessage } from '../services/api.js';
import { getItemById, updateItem } from '../services/itemService.js';
import {
  checkItemAvailability,
  createBorrowRequest,
  formatBorrowDateRange,
  getItemBookingCalendar,
  isDateBooked,
} from '../services/borrowService.js';
import { useAuth } from '../services/useAuth.js';
import { deleteReview, getItemReviews } from '../services/reviewService.js';

const today = new Date();
const minimum = new Date(today);
minimum.setUTCDate(minimum.getUTCDate() + 1);
const minimumDate = minimum.toISOString().slice(0, 10);
const defaultStart = new Date(today.getTime() + 7 * 86400000).toISOString().slice(0, 10);
const defaultEnd = new Date(today.getTime() + 9 * 86400000).toISOString().slice(0, 10);

export default function ItemDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [itemLoad, setItemLoad] = useState({ id: null, item: null, error: '' });
  const item = itemLoad.id === id ? itemLoad.item : null;
  const loading = itemLoad.id !== id;
  const loadError = itemLoad.id === id ? itemLoad.error : '';
  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);
  const [calendarSelectingEnd, setCalendarSelectingEnd] = useState(false);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('error');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRange, setSubmittedRange] = useState('');
  const [calendarState, setCalendarState] = useState(null);
  const [calendarRefresh, setCalendarRefresh] = useState(0);
  const [isUpdatingListing, setIsUpdatingListing] = useState(false);
  const [listingNotice, setListingNotice] = useState('');
  const [listingNoticeType, setListingNoticeType] = useState('error');
  const [itemReviewState, setItemReviewState] = useState(null);
  const [reviewRefresh, setReviewRefresh] = useState(0);
  const [deletingReviewId, setDeletingReviewId] = useState('');
  const [reviewNotice, setReviewNotice] = useState('');
  const [reviewNoticeType, setReviewNoticeType] = useState('success');
  const [availabilityState, setAvailabilityState] = useState({
    key: '',
    available: null,
    message: '',
    error: '',
  });
  const userId = user?.id || user?._id || '';
  const isOwner = Boolean(item && userId && item.ownerId === userId);
  const itemId = item?.id;
  const itemAvailabilityStatus = item?.availabilityStatus;
  const currentCalendar =
    calendarState?.itemId === itemId &&
    calendarState?.userId === userId &&
    calendarState?.refresh === calendarRefresh
      ? calendarState
      : null;
  const calendarLoading = Boolean(userId && itemId && !currentCalendar);
  const calendarBookings = currentCalendar?.bookings || [];
  const currentItemReviews =
    itemReviewState?.itemId === itemId &&
    itemReviewState?.refresh === reviewRefresh
      ? itemReviewState
      : null;
  const dateRangeValid =
    Boolean(startDate && endDate) &&
    endDate > startDate &&
    startDate >= minimumDate;
  const availabilityKey = `${item?.id || ''}:${userId}:${startDate}:${endDate}`;
  const requestKey = `${item?.id || ''}:${startDate}:${endDate}`;
  const requestAlreadySent = submittedRange === requestKey;
  const currentAvailability =
    availabilityState.key === availabilityKey ? availabilityState : null;
  const availabilityLoading = Boolean(
    item &&
      userId &&
      !isOwner &&
      item.availabilityStatus === 'Available' &&
      dateRangeValid &&
      !currentAvailability
  );
  const availabilityUnavailable = Boolean(
    item?.availabilityStatus !== 'Available' ||
      currentAvailability?.available === false
  );

  useEffect(() => {
    if (
      !itemId ||
      !userId ||
      isOwner ||
      itemAvailabilityStatus !== 'Available' ||
      !dateRangeValid
    ) {
      return undefined;
    }

    let active = true;
    const controller = new AbortController();
    const key = `${itemId}:${userId}:${startDate}:${endDate}`;
    const timer = window.setTimeout(async () => {
      try {
        const result = await checkItemAvailability(
          itemId,
          startDate,
          endDate,
          { signal: controller.signal }
        );
        if (active) {
          setAvailabilityState({ key, ...result, error: '' });
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setAvailabilityState({
            key,
            available: null,
            message: '',
            error: getApiErrorMessage(error),
          });
        }
      }
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    itemId,
    itemAvailabilityStatus,
    userId,
    isOwner,
    startDate,
    endDate,
    dateRangeValid,
  ]);

  useEffect(() => {
    if (!itemId || !userId) return undefined;

    let active = true;
    const controller = new AbortController();

    getItemBookingCalendar(itemId, { signal: controller.signal })
      .then((calendar) => {
        if (active) {
          setCalendarState({
            itemId,
            userId,
            refresh: calendarRefresh,
            ...calendar,
            error: '',
          });
        }
      })
      .catch((error) => {
        if (active && !controller.signal.aborted) {
          setCalendarState({
            itemId,
            userId,
            refresh: calendarRefresh,
            bookings: [],
            availabilityStatus: itemAvailabilityStatus,
            error: getApiErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [itemId, userId, itemAvailabilityStatus, calendarRefresh]);

  useEffect(() => {
    if (!itemId) return undefined;
    let active = true;
    getItemReviews(itemId)
      .then((result) => {
        if (active) {
          setItemReviewState({
            itemId,
            refresh: reviewRefresh,
            ...result,
            loading: false,
            error: '',
          });
        }
      })
      .catch((error) => {
        if (active) {
          setItemReviewState({
            itemId,
            refresh: reviewRefresh,
            reviews: [],
            averageRating: 0,
            totalReviews: 0,
            loading: false,
            error: getApiErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [itemId, reviewRefresh]);

  useEffect(() => {
    let active = true;
    getItemById(id)
      .then((loadedItem) => {
        if (active) setItemLoad({ id, item: loadedItem, error: '' });
      })
      .catch((error) => {
        if (active) {
          setItemLoad({
            id,
            item: null,
            error: getApiErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <LoadingState message="Loading item details…" />;
  }

  if (loadError) {
    return (
      <div className="page-container">
        <ErrorState message={loadError} />
        <Button to="/explore" variant="outline"><ArrowLeft size={15} /> Back to Explore</Button>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="page-container empty-state">
        <h1>We couldn’t find that item</h1>
        <p>It may have been removed or the link may be out of date.</p>
        <Button to="/explore">Back to Explore</Button>
      </div>
    );
  }

  const submitRequest = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    setNotice('');
    setNoticeType('error');
    if (!startDate || !endDate || endDate <= startDate) {
      setNotice('Choose a return date that is after your start date.');
      return;
    }
    if (startDate < minimumDate) {
      setNotice('Choose a later start date.');
      return;
    }
    if (item.availabilityStatus !== 'Available') {
      setNotice('This item is not currently available to borrow.');
      return;
    }
    if (isOwner) {
      setNotice('You cannot request to borrow your own item.');
      return;
    }
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }

    setIsSubmitting(true);
    try {
      await createBorrowRequest({
        item: item.id,
        startDate,
        endDate,
        message: message.trim(),
      });
      setSubmittedRange(requestKey);
      setNoticeType('success');
      setNotice('Your request was sent. The owner will let you know soon.');
    } catch (error) {
      setNoticeType('error');
      setNotice(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectCalendarDate = (date) => {
    setNotice('');
    if (!calendarSelectingEnd || date <= startDate) {
      setStartDate(date);
      setEndDate('');
      setCalendarSelectingEnd(true);
    } else {
      setEndDate(date);
      setCalendarSelectingEnd(false);
    }
  };

  const changeDateField = (field, value) => {
    if (isDateBooked(value, calendarBookings)) {
      setNoticeType('error');
      setNotice('That date is already booked. Choose another date.');
      return;
    }
    setNotice('');
    setCalendarSelectingEnd(false);
    if (field === 'start') setStartDate(value);
    else setEndDate(value);
  };

  const toggleListingAvailability = async () => {
    if (!item || !isOwner || isUpdatingListing) return;
    const availabilityStatus =
      item.availabilityStatus === 'Available' ? 'Unavailable' : 'Available';
    setIsUpdatingListing(true);
    setListingNotice('');
    try {
      const updatedItem = await updateItem(item.id, { availabilityStatus });
      setItemLoad({ id, item: updatedItem, error: '' });
      setCalendarRefresh((current) => current + 1);
      setListingNoticeType('success');
      setListingNotice(
        availabilityStatus === 'Available'
          ? 'Your listing is available again.'
          : 'Your listing has been paused.'
      );
    } catch (error) {
      setListingNoticeType('error');
      setListingNotice(getApiErrorMessage(error));
    } finally {
      setIsUpdatingListing(false);
    }
  };

  const removeOwnReview = async (review) => {
    if (deletingReviewId) return;
    if (!window.confirm('Delete your review? This cannot be undone.')) return;
    setDeletingReviewId(review.id);
    setReviewNotice('');
    try {
      await deleteReview(review.id);
      setReviewNoticeType('success');
      setReviewNotice('Your review was deleted.');
      setReviewRefresh((current) => current + 1);
    } catch (error) {
      setReviewNoticeType('error');
      setReviewNotice(getApiErrorMessage(error));
    } finally {
      setDeletingReviewId('');
    }
  };

  return (
    <div className="page-container details-page">
      <Link to="/explore" className="back-link"><ArrowLeft size={16} /> Back to results</Link>
      <div className="details-layout">
        <div className="details-media">
          <ProductGallery images={item.images} title={item.title} />
          <section className="details-description card-surface">
            <div className="section-heading compact-heading"><h2>About this item</h2><span className="condition-tag">{item.condition}</span></div>
            <p>{item.description}</p>
            <div className="details-facts">
              <span><MapPin size={16} /> {item.location}</span>
              <span><span className="fact-dot" /> {item.category}</span>
              <span><ShieldCheck size={16} /> Listed on NeedIt</span>
            </div>
          </section>
          <section className="owner-section card-surface">
            <div className="section-heading compact-heading"><div><span className="eyebrow">Your neighbourhood</span><h2>Meet the owner</h2></div>{item.ownerId && <Link className="text-link" to={`/users/${item.ownerId}`}>View profile</Link>}</div>
            <ProfileCard owner={item.owner} />
            <p className="owner-note"><MapPin size={15} /> NeedIt neighbour · See their public profile for community reviews.</p>
          </section>
          <section className="item-reviews-section card-surface">
            <div className="section-heading compact-heading">
              <div>
                <span className="eyebrow">Neighbour feedback</span>
                <h2>Ratings and reviews</h2>
              </div>
              <span className="overall-rating">
                <Star size={16} fill="currentColor" />
                <strong>
                  {currentItemReviews?.averageRating
                    ? currentItemReviews.averageRating.toFixed(1)
                    : currentItemReviews
                      ? 'New'
                      : '...'}
                </strong>
                <small>
                  {currentItemReviews?.totalReviews ?? '...'} reviews
                </small>
              </span>
            </div>
            {reviewNotice && (
              <p
                className={`form-notice ${reviewNoticeType}`}
                role={reviewNoticeType === 'error' ? 'alert' : 'status'}
              >
                {reviewNotice}
              </p>
            )}
            {!currentItemReviews ? (
              <LoadingState message="Loading item reviews..." />
            ) : currentItemReviews.error ? (
              <ErrorState
                message={currentItemReviews.error}
                onRetry={() => setReviewRefresh((current) => current + 1)}
              />
            ) : currentItemReviews.reviews.length ? (
              <div className="review-list">
                {currentItemReviews.reviews.map((review) => {
                  const reviewerId = String(
                    typeof review.reviewer === 'string'
                      ? review.reviewer
                      : review.reviewer?._id || review.reviewer?.id || ''
                  );
                  return (
                    <ReviewCard
                      key={review.id}
                      review={review}
                      itemTitle={item.title}
                      canDelete={Boolean(userId && reviewerId === userId)}
                      deleting={deletingReviewId === review.id}
                      deleteDisabled={Boolean(deletingReviewId)}
                      onDelete={removeOwnReview}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="borrowings-empty">
                <p>No reviews for this item yet.</p>
              </div>
            )}
          </section>
        </div>

        <aside className="details-sidebar">
          <div className="details-title">
            <span className="eyebrow">{item.category}</span>
            <h1>{item.title}</h1>
            <div className="details-rating"><Star size={16} fill="currentColor" /> <strong>{currentItemReviews?.averageRating ? currentItemReviews.averageRating.toFixed(1) : currentItemReviews ? 'New' : '...'}</strong> <span>({currentItemReviews?.totalReviews ?? '...'} reviews)</span></div>
          </div>
          <div className="availability-row">
            <span className={`availability-badge ${item.availabilityStatus === 'Available' ? '' : 'unavailable'}`}>
              <span /> {item.availabilityStatus}
            </span>
            <span className="item-distance"><MapPin size={14} /> {item.distance}</span>
          </div>
          {isOwner && (
            <div className="owner-availability-control">
              <span>Manage this entire listing</span>
              <Button
                type="button"
                variant="outline"
                disabled={isUpdatingListing}
                onClick={toggleListingAvailability}
              >
                {isUpdatingListing && <LoaderCircle className="auth-spinner" size={15} />}
                {item.availabilityStatus === 'Available'
                  ? 'Pause listing'
                  : 'Make available'}
              </Button>
              {listingNotice && (
                <p
                  className={`form-notice ${listingNoticeType}`}
                  role={listingNoticeType === 'error' ? 'alert' : 'status'}
                >
                  {listingNotice}
                </p>
              )}
            </div>
          )}
          <div className="details-price"><strong>₹{item.borrowingFee}</strong><span> / day</span></div>
          <p className="details-summary">{item.description}</p>
          <div className="quick-facts">
            <span><MapPin size={16} /> {item.distance}</span>
            <span><span className="fact-dot" /> {item.category}</span>
            <span><CheckCircle2 size={16} /> {item.condition} condition</span>
          </div>
          <div className="card-surface booking-card">
            <div className="booking-title"><CalendarDays size={18} /><div><strong>Select borrowing period</strong><small>Pick dates that work for you.</small></div></div>
            {user ? (
              <AvailabilityCalendar
                key={`${itemId}:${startDate}`}
                bookings={calendarBookings}
                availabilityStatus={
                  currentCalendar?.availabilityStatus || item.availabilityStatus
                }
                minimumDate={minimumDate}
                selectedStartDate={startDate}
                selectedEndDate={endDate}
                loading={calendarLoading}
                error={currentCalendar?.error || ''}
                onSelectDate={selectCalendarDate}
                onRetry={() => setCalendarRefresh((current) => current + 1)}
              />
            ) : (
              <div className="availability-calendar" id="availability-calendar">
                <h3>Availability calendar</h3>
                <p className="availability-calendar__message">
                  Sign in to view booked dates and check availability.
                </p>
                <Link
                  className="text-action"
                  to="/login"
                  state={{ from: location }}
                >
                  Sign in
                </Link>
              </div>
            )}
            <form onSubmit={submitRequest}>
              <div className="date-fields">
                <label><span>From</span><input type="date" min={minimumDate} value={startDate} onChange={(event) => changeDateField('start', event.target.value)} required /></label>
                <label><span>To</span><input type="date" min={startDate} value={endDate} onChange={(event) => changeDateField('end', event.target.value)} required /></label>
              </div>
              <div className="booking-selection-summary" aria-live="polite">
                <span>Daily fee<strong>₹{item.borrowingFee} / day</strong></span>
                <span>Selected dates<strong>{formatBorrowDateRange(startDate, endDate)}</strong></span>
              </div>
              <label className="message-field">
                <span>Message to owner <small>(optional)</small></span>
                <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Tell them what you need it for…" rows="3" maxLength="300" />
              </label>
              {isOwner && <p className="form-notice error" role="alert">You can’t request to borrow your own item.</p>}
              {notice && <p className={`form-notice ${noticeType}`} role={noticeType === 'error' ? 'alert' : 'status'}>{notice}</p>}
              <div className={`date-availability ${availabilityUnavailable || currentAvailability?.error ? 'unavailable' : ''}`}>
                {availabilityLoading ? (
                  <LoaderCircle className="auth-spinner" size={16} />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                {item.availabilityStatus !== 'Available'
                  ? 'This item is currently unavailable'
                  : !user
                    ? 'Sign in to check availability for these dates'
                    : !dateRangeValid
                      ? 'Choose a valid future date range'
                      : availabilityLoading
                        ? 'Checking these dates…'
                        : currentAvailability?.error ||
                          currentAvailability?.message ||
                          'Availability will be confirmed by the owner'}
              </div>
              <Button
                type="submit"
                className="booking-submit"
                disabled={
                  isSubmitting ||
                  isOwner ||
                  item.availabilityStatus !== 'Available' ||
                  availabilityLoading ||
                  Boolean(currentAvailability?.error) ||
                  currentAvailability?.available === false ||
                  requestAlreadySent
                }
              >
                {isSubmitting ? <LoaderCircle className="auth-spinner" size={16} /> : <CalendarDays size={16} />}
                {isSubmitting
                  ? 'Sending request…'
                  : requestAlreadySent
                    ? 'Request sent'
                    : user
                      ? 'Send borrow request'
                      : 'Sign in to request'}
              </Button>
              <p className="booking-footnote"><Clock3 size={13} /> You won’t be charged until the owner confirms.</p>
            </form>
          </div>
          <p className="safe-note"><ShieldCheck size={15} /> Borrow confidently. Keep communication neighbourly and clear.</p>
        </aside>
      </div>
    </div>
  );
}
