import { useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  MapPin,
  MessageSquareText,
  PackageCheck,
  RotateCcw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button.jsx';
import BorrowStatusPill from '../components/BorrowStatusPill.jsx';
import { ErrorState, LoadingState } from '../components/AsyncState.jsx';
import { fallbackImage, useFallbackImage } from '../services/imageFallback.js';
import { getApiErrorMessage } from '../services/api.js';
import {
  formatBorrowDate,
  formatBorrowDateRange,
  getMyBorrowRequests,
  getOverdueBorrowRequests,
  requestBorrowReturn,
} from '../services/borrowService.js';

function BorrowingCard({
  request,
  isOverdue,
  onRequestReturn,
  processing,
  disabled,
}) {
  const itemTitle = request.item?.title || 'Item no longer available';
  const itemImage = request.item?.images?.[0] || fallbackImage;
  const itemId = request.item?._id || request.item?.id;

  return (
    <article className="borrowing-card">
      <img src={itemImage} alt={itemTitle} onError={useFallbackImage} />
      <div className="borrowing-copy">
        <div className="borrowing-status-row">
          <BorrowStatusPill status={request.status} />
          {isOverdue && (
            <span className="status-pill status-overdue">Overdue</span>
          )}
        </div>
        <h2>{itemId ? <Link to={`/items/${itemId}`}>{itemTitle}</Link> : itemTitle}</h2>
        <p>
          Shared by{' '}
          {request.owner?._id || request.owner?.id ? (
            <Link to={`/users/${request.owner._id || request.owner.id}`}>
              {request.owner.name || 'NeedIt neighbour'}
            </Link>
          ) : request.owner?.name || 'NeedIt neighbour'}
          {request.owner?.location ? ` · ${request.owner.location}` : ''}
        </p>
        <div className="borrowing-dates">
          <span>
            <CalendarDays size={14} /> Borrowing period:{' '}
            <strong>{formatBorrowDateRange(request.startDate, request.endDate)}</strong>
          </span>
          <span>
            <Clock3 size={14} /> Expected return:{' '}
            <strong>{formatBorrowDate(request.endDate)}</strong>
          </span>
          {request.borrowedAt && (
            <span>
              <PackageCheck size={14} /> Handed over:{' '}
              <strong>{formatBorrowDate(request.borrowedAt)}</strong>
            </span>
          )}
          {request.returnRequestedAt && (
            <span>
              <RotateCcw size={14} /> Return initiated:{' '}
              <strong>{formatBorrowDate(request.returnRequestedAt)}</strong>
            </span>
          )}
          {request.returnedAt && (
            <span>
              <CheckCircle2 size={14} /> Returned:{' '}
              <strong>{formatBorrowDate(request.returnedAt)}</strong>
            </span>
          )}
        </div>
        {request.status === 'Borrowed' && (
          <Button
            disabled={disabled || Boolean(processing)}
            onClick={() => onRequestReturn(request)}
          >
            {processing ? (
              <LoaderCircle className="auth-spinner" size={15} />
            ) : (
              <RotateCcw size={15} />
            )}
            {processing ? 'Submitting...' : "I've returned it"}
          </Button>
        )}
        {request.status === 'ReturnRequested' && (
          <span className="waiting-message">
            Waiting for the owner to confirm the return
          </span>
        )}
        {request.status === 'Returned' && (
          <Button
            to={`/reviews?borrowRequestId=${encodeURIComponent(request.id)}`}
            variant="outline"
          >
            <MessageSquareText size={15} /> Review this transaction
          </Button>
        )}
      </div>
    </article>
  );
}

export default function BorrowedItemsPage() {
  const [retryCount, setRetryCount] = useState(0);
  const [requestState, setRequestState] = useState({
    requests: [],
    overdueIds: new Set(),
    loading: true,
    error: '',
  });
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('success');
  const [processingId, setProcessingId] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getMyBorrowRequests(), getOverdueBorrowRequests()])
      .then(([requests, overdueRequests]) => {
        if (active) {
          setRequestState({
            requests,
            overdueIds: new Set(overdueRequests.map((request) => request.id)),
            loading: false,
            error: '',
          });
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

  const borrowerRequests = requestState.requests.filter((request) =>
    ['Accepted', 'Borrowed', 'ReturnRequested', 'Returned'].includes(
      request.status
    )
  );
  const awaitingHandover = borrowerRequests.filter(
    (request) => request.status === 'Accepted'
  );
  const activeBorrowings = borrowerRequests.filter((request) =>
    ['Borrowed', 'ReturnRequested'].includes(request.status)
  );
  const completedReturns = borrowerRequests.filter(
    (request) => request.status === 'Returned'
  );

  const retryRequests = () => {
    setRequestState((current) => ({
      ...current,
      loading: true,
      error: '',
    }));
    setRetryCount((count) => count + 1);
  };

  const startReturn = async (request) => {
    if (processingId) return;
    const itemTitle = request.item?.title || 'this item';
    if (
      !window.confirm(
        `Confirm that you have returned "${itemTitle}" to its owner?`
      )
    ) {
      return;
    }

    setProcessingId(request.id);
    setNotice('');
    try {
      const updatedRequest = await requestBorrowReturn(request.id);
      setRequestState((current) => ({
        ...current,
        requests: current.requests.map((entry) =>
          entry.id === updatedRequest.id ? updatedRequest : entry
        ),
      }));
      setNotice(
        'Return marked as pending. The owner will confirm when the item is received.'
      );
      setNoticeType('success');
    } catch (error) {
      setNotice(getApiErrorMessage(error));
      setNoticeType('error');
    } finally {
      setProcessingId('');
    }
  };

  const renderSection = (title, description, requests, emptyMessage) => (
    <section className="borrowings-section">
      <div className="section-heading compact-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <span className="request-count">{requests.length}</span>
      </div>
      {requests.length ? (
        <div className="borrowing-list">
          {requests.map((request) => (
            <BorrowingCard
              key={request.id}
              request={request}
              isOverdue={requestState.overdueIds.has(request.id)}
              onRequestReturn={startReturn}
              processing={processingId === request.id}
              disabled={Boolean(processingId)}
            />
          ))}
        </div>
      ) : (
        <div className="borrowings-empty">
          <p>{emptyMessage}</p>
        </div>
      )}
    </section>
  );

  return (
    <div className="workspace-page">
      <div className="page-heading workspace-heading">
        <div>
          <span className="eyebrow">Your borrowing journey</span>
          <h1>Borrowed items</h1>
          <p>Track handovers, expected returns, and completed borrowing history.</p>
        </div>
        <span className="request-count">
          <PackageCheck size={16} /> {activeBorrowings.length} in progress
        </span>
      </div>

      {notice && (
        <p
          className={`form-notice ${noticeType}`}
          role={noticeType === 'error' ? 'alert' : 'status'}
        >
          {notice}
        </p>
      )}

      {requestState.loading ? (
        <LoadingState message="Loading your borrowing history..." />
      ) : requestState.error ? (
        <ErrorState message={requestState.error} onRetry={retryRequests} />
      ) : (
        <>
          {renderSection(
            'Awaiting handover',
            'The owner accepted these requests but has not marked them as handed over.',
            awaitingHandover,
            'Accepted borrowings will appear here while you wait for the owner.'
          )}
          {renderSection(
            'Current borrowings',
            'Items currently with you and returns awaiting owner confirmation.',
            activeBorrowings,
            'You do not have any items currently checked out.'
          )}
          {renderSection(
            'Completed returns',
            'Your completed borrowing history, including actual return dates.',
            completedReturns,
            'Completed returns will appear here after the owner confirms receipt.'
          )}
          {!borrowerRequests.length && (
            <div className="empty-state">
              <span className="empty-icon">
                <PackageCheck size={22} />
              </span>
              <h2>No borrowing history yet</h2>
              <p>Your accepted borrowing requests and return history will appear here.</p>
              <Button to="/explore" variant="outline">
                Explore nearby items
              </Button>
            </div>
          )}
        </>
      )}

      <section className="borrow-tips">
        <span><MapPin size={18} /></span>
        <div>
          <strong>Good borrowing is good communication</strong>
          <p>Keep your owner updated and let them know when the item is safely returned.</p>
        </div>
      </section>
    </div>
  );
}
