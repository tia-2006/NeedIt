import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Package,
  RefreshCw,
  Sparkles,
  Star,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMarketplace } from '../services/useMarketplace.js';
import { getApiErrorMessage } from '../services/api.js';
import BorrowStatusPill from '../components/BorrowStatusPill.jsx';
import {
  formatBorrowDate,
  formatBorrowDateRange,
  getOverdueBorrowRequests,
  getMyBorrowRequests,
  getReceivedBorrowRequests,
} from '../services/borrowService.js';
import { fallbackImage, useFallbackImage } from '../services/imageFallback.js';
import { Button } from '../components/Button.jsx';
import ItemCard from '../components/ItemCard.jsx';
import StatCard from '../components/StatCard.jsx';
import { ErrorState, LoadingState } from '../components/AsyncState.jsx';

const todayLabel = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
}).format(new Date());

export default function DashboardPage() {
  const {
    items,
    itemsLoading,
    itemsError,
    refreshItems,
    currentUser,
  } = useMarketplace();
  const [retryCount, setRetryCount] = useState(0);
  const [requestState, setRequestState] = useState({
    received: [],
    sent: [],
    overdue: [],
    loading: true,
    error: '',
  });
  const myItems = items.filter((item) => item.ownerId === currentUser.id);

  useEffect(() => {
    let active = true;
    Promise.all([
      getReceivedBorrowRequests(),
      getMyBorrowRequests(),
      getOverdueBorrowRequests(),
    ])
      .then(([received, sent, overdue]) => {
        if (active) {
          setRequestState({ received, sent, overdue, loading: false, error: '' });
        }
      })
      .catch((error) => {
        if (active) {
          setRequestState((current) => ({
            ...current,
            loading: false,
            error: getApiErrorMessage(error),
          }));
        }
      });

    return () => {
      active = false;
    };
  }, [retryCount]);

  const pendingRequests = requestState.received.filter(
    (request) => request.status === 'Pending'
  );
  const recentRequests = [
    ...requestState.received.map((request) => ({
      ...request,
      direction: 'received',
    })),
    ...requestState.sent.map((request) => ({ ...request, direction: 'sent' })),
  ]
    .sort(
      (left, right) =>
        new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
    )
    .slice(0, 3);
  const borrowedCount = requestState.sent.filter((request) =>
    ['Borrowed', 'ReturnRequested'].includes(request.status)
  ).length;
  const ownerTrackingRequests = requestState.received
    .filter((request) =>
      ['Pending', 'Accepted', 'Borrowed', 'ReturnRequested'].includes(
        request.status
      )
    )
    .sort(
      (left, right) =>
        new Date(left.endDate).getTime() - new Date(right.endDate).getTime()
    )
    .slice(0, 3);
  const overdueIds = new Set(
    requestState.overdue.map((request) => request.id)
  );
  const retryRequests = () => {
    setRequestState((current) => ({ ...current, loading: true, error: '' }));
    setRetryCount((count) => count + 1);
  };

  return (
    <div className="workspace-page dashboard-page">
      <div className="page-heading dashboard-welcome">
        <div>
          <span className="eyebrow">{todayLabel}</span>
          <h1>
            Welcome back, {currentUser.name.split(' ')[0]}{' '}
            <Sparkles size={18} aria-hidden="true" />
          </h1>
          <p>Here’s what’s happening with your NeedIt account.</p>
        </div>
        <Button to="/add-item">
          <span>＋</span> List an item
        </Button>
      </div>
      <div className="stats-grid">
        <StatCard
          label="My items"
          value={myItems.length}
          note="Across your neighbourhood"
          icon={Package}
          tone="green"
        />
        <StatCard
          label="Requests"
          value={pendingRequests.length}
          note="Waiting for your response"
          icon={RefreshCw}
          tone="blue"
        />
        <StatCard
          label="Borrowed"
          value={borrowedCount}
          note="Good things shared"
          icon={CheckCircle2}
          tone="lime"
        />
        <StatCard
          label="Your rating"
          value={currentUser.rating.toFixed(1)}
          note="From happy neighbours"
          icon={Star}
          tone="gold"
        />
      </div>

      <div className="dashboard-panels">
        <section className="panel-card activity-panel">
          <div className="section-heading compact-heading">
            <div>
              <span className="eyebrow">The latest</span>
              <h2>Recent request activity</h2>
            </div>
            <Link className="text-link" to="/requests">
              View all <ArrowUpRight size={15} />
            </Link>
          </div>
          {requestState.loading ? (
            <LoadingState message="Loading request activity…" />
          ) : requestState.error ? (
            <ErrorState
              message={requestState.error}
              onRetry={retryRequests}
            />
          ) : recentRequests.length ? (
            <div className="activity-list">
              {recentRequests.map((request) => {
                const title = request.item?.title || 'Item no longer available';
                const person =
                  request.direction === 'received'
                    ? request.borrower?.name || 'A neighbour'
                    : request.owner?.name || 'A neighbour';

                return (
                  <article className="activity-row" key={request.id}>
                    <img
                      src={request.item?.images?.[0] || fallbackImage}
                      alt=""
                      onError={useFallbackImage}
                    />
                    <div className="activity-copy">
                      <strong>
                        {request.direction === 'received'
                          ? `${person} requested ${title}`
                          : `You requested ${title} from ${person}`}
                      </strong>
                      <div className="activity-status-line">
                        <BorrowStatusPill status={request.status} />
                        <span>
                          {formatBorrowDateRange(request.startDate, request.endDate)}
                        </span>
                      </div>
                    </div>
                    <Link
                      className="button button-small button-outline"
                      to="/requests"
                    >
                      View
                    </Link>
                  </article>
                );
              })}
            </div>
          ) : (
            <p>No borrowing request activity yet.</p>
          )}
        </section>

        <section className="panel-card returns-panel">
          <div className="section-heading compact-heading">
            <div>
              <span className="eyebrow">Requests, handovers, and returns</span>
              <h2>Borrowing with neighbours</h2>
            </div>
            <CalendarDays size={18} className="subtle-icon" />
          </div>
          {requestState.loading ? (
            <LoadingState message="Loading borrowing status…" />
          ) : requestState.error ? (
            <ErrorState
              message={requestState.error}
              onRetry={retryRequests}
            />
          ) : ownerTrackingRequests.length ? (
            ownerTrackingRequests.map((request) => (
              <div className="return-feature" key={request.id}>
                <img
                  src={request.item?.images?.[0] || fallbackImage}
                  alt={request.item?.title || 'Borrow request'}
                  onError={useFallbackImage}
                />
                <div>
                  <strong>{request.item?.title || 'Item no longer available'}</strong>
                  <span>
                    {request.borrower?.name || 'A neighbour'} ·{' '}
                    Expected return {formatBorrowDate(request.endDate)}
                  </span>
                  <span className="return-feature-status">
                    <BorrowStatusPill status={request.status} />
                    {overdueIds.has(request.id) && (
                      <span className="status-pill status-overdue">Overdue</span>
                    )}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <p>No pending requests or active borrowings right now.</p>
          )}
          <Link className="panel-bottom-link" to="/requests">
            Manage handovers and returns <ArrowRight size={14} />
          </Link>
        </section>
      </div>

      <section className="dashboard-listings">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Your community shelf</span>
            <h2>Your active listings</h2>
          </div>
          <Link className="text-link" to="/my-items">
            Manage items <ArrowRight size={15} />
          </Link>
        </div>
        {itemsLoading ? (
          <LoadingState message="Loading your listings…" />
        ) : itemsError ? (
          <ErrorState message={itemsError} onRetry={refreshItems} />
        ) : myItems.length ? (
          <div className="item-grid item-grid-two">
            {myItems.slice(0, 2).map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <p>You have not listed any items yet.</p>
        )}
      </section>
    </div>
  );
}
