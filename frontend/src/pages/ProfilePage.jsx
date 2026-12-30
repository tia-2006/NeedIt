import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Edit3, MapPin, Package, Settings, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMarketplace } from '../services/useMarketplace.js';
import ItemCard from '../components/ItemCard.jsx';
import { Button } from '../components/Button.jsx';
import { ErrorState, LoadingState } from '../components/AsyncState.jsx';
import BorrowStatusPill from '../components/BorrowStatusPill.jsx';
import ReviewCard from '../components/ReviewCard.jsx';
import { fallbackImage, useFallbackImage } from '../services/imageFallback.js';
import { getApiErrorMessage } from '../services/api.js';
import {
  formatBorrowDateRange,
  getMyBorrowRequests,
  getReceivedBorrowRequests,
} from '../services/borrowService.js';
import { getUserReviews } from '../services/reviewService.js';
import { getMyProfile } from '../services/userService.js';
import { useAuth } from '../services/useAuth.js';

export default function ProfilePage() {
  const { updateUser } = useAuth();
  const [tab, setTab] = useState('activity');
  const [profileRetry, setProfileRetry] = useState(0);
  const [profileState, setProfileState] = useState({
    profile: null,
    loading: true,
    error: '',
  });
  const [activityRetry, setActivityRetry] = useState(0);
  const [activityState, setActivityState] = useState({
    requests: [],
    sent: [],
    received: [],
    loading: true,
    error: '',
  });
  const [profileReviewState, setProfileReviewState] = useState({
    reviews: [],
    averageRating: 0,
    totalReviews: 0,
    loading: true,
    error: '',
  });
  const [reviewRetry, setReviewRetry] = useState(0);
  const {
    items,
    itemsLoading,
    itemsError,
    refreshItems,
    currentUser,
  } = useMarketplace();
  const myItems = items.filter((item) => item.ownerId === currentUser.id);

  useEffect(() => {
    let active = true;
    getMyProfile()
      .then((profile) => {
        if (active) {
          setProfileState({ profile, loading: false, error: '' });
          updateUser(profile);
        }
      })
      .catch((error) => {
        if (active) {
          setProfileState({
            profile: null,
            loading: false,
            error: getApiErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [profileRetry, updateUser]);

  useEffect(() => {
    let active = true;
    Promise.all([getMyBorrowRequests(), getReceivedBorrowRequests()])
      .then(([sent, received]) => {
        if (active) {
          const requests = [
            ...sent.map((request) => ({ ...request, direction: 'sent' })),
            ...received.map((request) => ({ ...request, direction: 'received' })),
          ]
            .sort(
              (left, right) =>
                new Date(right.updatedAt || right.createdAt).getTime() -
                new Date(left.updatedAt || left.createdAt).getTime()
            )
            .slice(0, 4);
          setActivityState({
            requests,
            sent,
            received,
            loading: false,
            error: '',
          });
        }
      })
      .catch((error) => {
        if (active) {
          setActivityState({
            requests: [],
            sent: [],
            received: [],
            loading: false,
            error: getApiErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [activityRetry]);

  useEffect(() => {
    let active = true;
    getUserReviews(currentUser.id)
      .then((result) => {
        if (active) {
          setProfileReviewState({
            reviews: result.reviews,
            averageRating: result.averageRating,
            totalReviews: result.totalReviews,
            loading: false,
            error: '',
          });
        }
      })
      .catch((error) => {
        if (active) {
          setProfileReviewState((current) => ({
            ...current,
            loading: false,
            error: getApiErrorMessage(error),
          }));
        }
      });

    return () => {
      active = false;
    };
  }, [currentUser.id, reviewRetry]);

  const profile = profileState.profile || currentUser;
  const completedBorrowings = activityState.sent.filter(
    (request) => request.status === 'Returned'
  ).length;
  const activeBorrowings = activityState.sent.filter((request) =>
    ['Borrowed', 'ReturnRequested'].includes(request.status)
  ).length;
  const activeLendings = activityState.received.filter((request) =>
    ['Borrowed', 'ReturnRequested'].includes(request.status)
  ).length;

  if (profileState.loading) {
    return <LoadingState message="Loading your profile..." />;
  }
  if (profileState.error) {
    return (
      <div className="page-container">
        <ErrorState
          message={profileState.error}
          onRetry={() => {
            setProfileState((current) => ({
              ...current,
              loading: true,
              error: '',
            }));
            setProfileRetry((count) => count + 1);
          }}
        />
      </div>
    );
  }

  return (
    <div className="page-container profile-page">
      <div className="profile-hero card-surface">
        <div className="profile-hero-main">
          {profile.profileImage ? (
            <img className="avatar avatar-large" src={profile.profileImage} alt={profile.name} />
          ) : (
            <span className="avatar avatar-large">{currentUser.initials}</span>
          )}
          <div>
            <span className="eyebrow">Your NeedIt profile</span>
            <h1>{profile.name}</h1>
            <p>{profile.email}</p>
            <span className="profile-location"><MapPin size={14} /> {profile.location || 'Location not added'}</span>
            <span className="profile-contact">Phone: {profile.phone || 'Not added'}</span>
            <span className="profile-contact">
              Neighbour since {profile.createdAt
                ? new Intl.DateTimeFormat('en-US', {
                    month: 'long',
                    year: 'numeric',
                    timeZone: 'UTC',
                  }).format(new Date(profile.createdAt))
                : 'date unavailable'}
            </span>
          </div>
        </div>
        <Button to="/settings" variant="outline"><Edit3 size={15} /> Edit profile</Button>
      </div>

      <div className="profile-stats">
        <div><Star size={19} fill="currentColor" /><strong>{profileReviewState.loading ? '...' : profileReviewState.error ? '—' : profileReviewState.averageRating.toFixed(1)}</strong><span>{profileReviewState.error ? 'Reviews unavailable' : `Average rating · ${profileReviewState.totalReviews} reviews`}</span></div>
        <div><CheckCircle2 size={19} /><strong>{activityState.loading ? '...' : activityState.error ? '—' : completedBorrowings}</strong><span>Completed borrows · {activeBorrowings} active</span></div>
        <div><Package size={19} /><strong>{itemsLoading ? '...' : itemsError ? '—' : myItems.length}</strong><span>Active listings · {activityState.loading || activityState.error ? '—' : activeLendings} lent out</span></div>
      </div>

      <div className="profile-tabs" role="tablist" aria-label="Profile sections">
        <button className={tab === 'activity' ? 'active' : ''} onClick={() => setTab('activity')} role="tab" aria-selected={tab === 'activity'}><CalendarDays size={16} /> My activity</button>
        <button className={tab === 'reviews' ? 'active' : ''} onClick={() => setTab('reviews')} role="tab" aria-selected={tab === 'reviews'}><Star size={16} /> Reviews <span>{profileReviewState.totalReviews}</span></button>
        <button className={tab === 'settings' ? 'active' : ''} onClick={() => setTab('settings')} role="tab" aria-selected={tab === 'settings'}><Settings size={16} /> Settings</button>
      </div>

      {tab === 'activity' && (
        <section className="profile-tab-content">
          <div className="section-heading"><div><span className="eyebrow">Your community footprint</span><h2>Recent activity</h2></div><Button to="/borrowed" variant="ghost">View history</Button></div>
          {activityState.loading ? (
            <LoadingState message="Loading borrowing activity..." />
          ) : activityState.error ? (
            <ErrorState
              message={activityState.error}
              onRetry={() => {
                setActivityState((current) => ({
                  ...current,
                  loading: true,
                  error: '',
                }));
                setActivityRetry((count) => count + 1);
              }}
            />
          ) : activityState.requests.length ? (
            <div className="profile-activity-list">
              {activityState.requests.map((request) => {
                const title = request.item?.title || 'Item no longer available';
                const person =
                  request.direction === 'received'
                    ? request.borrower?.name || 'A neighbour'
                    : request.owner?.name || 'A neighbour';
                const personId =
                  request.direction === 'received'
                    ? request.borrower?._id || request.borrower?.id
                    : request.owner?._id || request.owner?.id;
                return (
                  <article key={`${request.direction}-${request.id}`}>
                    <img
                      src={request.item?.images?.[0] || fallbackImage}
                      alt=""
                      onError={useFallbackImage}
                    />
                    <div>
                      <strong>
                        {request.direction === 'received'
                          ? <>{personId ? <Link to={`/users/${personId}`}>{person}</Link> : person} requested {title}</>
                          : <>You requested {title} from {personId ? <Link to={`/users/${personId}`}>{person}</Link> : person}</>}
                      </strong>
                      <span>
                        {formatBorrowDateRange(request.startDate, request.endDate)}
                      </span>
                    </div>
                    <BorrowStatusPill status={request.status} />
                  </article>
                );
              })}
            </div>
          ) : (
            <p>No borrowing activity has been recorded yet.</p>
          )}
          <div className="section-heading profile-listing-heading"><div><span className="eyebrow">Available to neighbours</span><h2>My listings</h2></div><Button to="/my-items" variant="outline">Manage listings</Button></div>
          {itemsLoading ? (
            <LoadingState message="Loading your listings…" />
          ) : itemsError ? (
            <ErrorState message={itemsError} onRetry={refreshItems} />
          ) : myItems.length ? (
            <div className="item-grid item-grid-two">
              {myItems.slice(0, 2).map((item) => <ItemCard key={item.id} item={item} />)}
            </div>
          ) : (
            <p>You have not listed any items yet.</p>
          )}
        </section>
      )}
      {tab === 'reviews' && (
        <section className="profile-tab-content">
          <div className="section-heading"><div><span className="eyebrow">A good neighbour is remembered</span><h2>Kind words from the community</h2></div><span className="overall-rating"><Star size={16} fill="currentColor" /> {profileReviewState.averageRating.toFixed(1)} <small>from {profileReviewState.totalReviews} reviews</small></span></div>
          {profileReviewState.loading ? (
            <LoadingState message="Loading your received reviews..." />
          ) : profileReviewState.error ? (
            <ErrorState
              message={profileReviewState.error}
              onRetry={() => {
                setProfileReviewState((current) => ({
                  ...current,
                  loading: true,
                  error: '',
                }));
                setReviewRetry((count) => count + 1);
              }}
            />
          ) : profileReviewState.reviews.length ? (
            <div className="review-list">
              {profileReviewState.reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          ) : (
            <div className="empty-state review-empty-state">
              <span className="empty-icon"><Star size={22} /></span>
              <h2>No reviews received yet</h2>
              <p>Reviews from completed transactions will appear here.</p>
            </div>
          )}
        </section>
      )}
      {tab === 'settings' && (
        <section className="profile-tab-content settings-shortcut"><div><span className="eyebrow">Make it yours</span><h2>Profile and account settings</h2><p>Update your details, notifications, and privacy preferences.</p></div><Button to="/settings">Open settings <Settings size={15} /></Button></section>
      )}
    </div>
  );
}
