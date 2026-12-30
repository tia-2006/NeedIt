import { useEffect, useState } from 'react';
import { ArrowLeft, MapPin, Star } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ErrorState, LoadingState } from '../components/AsyncState.jsx';
import ReviewCard from '../components/ReviewCard.jsx';
import { useAuth } from '../services/useAuth.js';
import { getApiErrorMessage } from '../services/api.js';
import { getUserReviews } from '../services/reviewService.js';
import { getPublicProfile } from '../services/userService.js';

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function PublicProfilePage() {
  const { userId } = useParams();
  const { user: currentUser } = useAuth();
  const [retryCount, setRetryCount] = useState(0);
  const [profileState, setProfileState] = useState({
    profile: null,
    reviews: [],
    averageRating: 0,
    totalReviews: 0,
    loading: true,
    error: '',
  });

  useEffect(() => {
    let active = true;
    Promise.all([getPublicProfile(userId), getUserReviews(userId)])
      .then(([profile, reviewSummary]) => {
        if (active) {
          setProfileState({
            profile,
            reviews: reviewSummary.reviews,
            averageRating: reviewSummary.averageRating,
            totalReviews: reviewSummary.totalReviews,
            loading: false,
            error: '',
          });
        }
      })
      .catch((error) => {
        if (active) {
          setProfileState((current) => ({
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

  const retryProfile = () => {
    setProfileState((current) => ({
      ...current,
      loading: true,
      error: '',
    }));
    setRetryCount((count) => count + 1);
  };

  if (profileState.loading) {
    return <LoadingState message="Loading neighbour profile..." />;
  }
  if (profileState.error) {
    return (
      <div className="page-container">
        <ErrorState message={profileState.error} onRetry={retryProfile} />
      </div>
    );
  }

  const profile = profileState.profile;
  const isCurrentUser = String(currentUser?.id || currentUser?._id || '') === profile.id;

  return (
    <div className="page-container public-profile-page">
      <Link to="/explore" className="back-link">
        <ArrowLeft size={16} /> Back to Explore
      </Link>
      <section className="profile-hero card-surface">
        <div className="profile-hero-main">
          {profile.profileImage ? (
            <img className="avatar avatar-large" src={profile.profileImage} alt={profile.name} />
          ) : (
            <span className="avatar avatar-large">{getInitials(profile.name)}</span>
          )}
          <div>
            <span className="eyebrow">NeedIt neighbour</span>
            <h1>{profile.name}</h1>
            <span className="profile-location">
              <MapPin size={14} /> {profile.location || 'Neighbourhood not added'}
            </span>
            <span className="profile-contact">
              Member since {profile.createdAt
                ? new Intl.DateTimeFormat('en-US', {
                    month: 'long',
                    year: 'numeric',
                    timeZone: 'UTC',
                  }).format(new Date(profile.createdAt))
                : 'date unavailable'}
            </span>
          </div>
        </div>
        {isCurrentUser && (
          <Link className="button button-outline" to="/profile">
            View my private profile
          </Link>
        )}
      </section>

      <div className="profile-stats public-profile-stats">
        <div>
          <Star size={19} fill="currentColor" />
          <strong>{profileState.averageRating.toFixed(1)}</strong>
          <span>Average rating · {profileState.totalReviews} reviews</span>
        </div>
      </div>

      <section className="profile-tab-content public-profile-reviews">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Community feedback</span>
            <h2>Reviews</h2>
          </div>
          <span className="overall-rating">
            <Star size={16} fill="currentColor" />
            {profileState.averageRating.toFixed(1)}
            <small>{profileState.totalReviews} total</small>
          </span>
        </div>
        {profileState.reviews.length ? (
          <div className="review-list">
            {profileState.reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        ) : (
          <div className="empty-state review-empty-state">
            <span className="empty-icon"><Star size={22} /></span>
            <h2>No reviews yet</h2>
            <p>Reviews from completed NeedIt transactions will appear here.</p>
          </div>
        )}
        <p className="public-profile-privacy">
          Contact details and account credentials are not shown on public profiles.
        </p>
      </section>
    </div>
  );
}
