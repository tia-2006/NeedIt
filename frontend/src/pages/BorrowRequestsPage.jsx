import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  PackageCheck,
  RotateCcw,
  Clock3,
  LoaderCircle,
  MessageCircle,
  X,
} from 'lucide-react';
import { getApiErrorMessage } from '../services/api.js';
import {
  acceptBorrowRequest,
  cancelBorrowRequest,
  formatBorrowDateRange,
  getMyBorrowRequests,
  getReceivedBorrowRequests,
  rejectBorrowRequest,
} from '../services/borrowService.js';
import { Button } from '../components/Button.jsx';
import { ErrorState, LoadingState } from '../components/AsyncState.jsx';
import BorrowStatusPill from '../components/BorrowStatusPill.jsx';
import { fallbackImage, useFallbackImage } from '../services/imageFallback.js';
import {
  confirmBorrowReturn,
  formatBorrowDate,
  markBorrowed,
  requestBorrowReturn,
} from '../services/borrowService.js';

export default function BorrowRequestsPage() {
  const [tab, setTab] = useState('received');
  const [retryCount, setRetryCount] = useState(0);
  const [requestState, setRequestState] = useState({
    received: [],
    sent: [],
    loading: true,
    error: '',
  });
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('success');
  const [processingId, setProcessingId] = useState('');
  const [processingAction, setProcessingAction] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getReceivedBorrowRequests(), getMyBorrowRequests()])
      .then(([received, sent]) => {
        if (active) {
          setRequestState({ received, sent, loading: false, error: '' });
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

  const pendingReceived = requestState.received.filter(
    (request) => request.status === 'Pending'
  ).length;
  const shown = requestState[tab];
  const retryRequests = () => {
    setRequestState((current) => ({ ...current, loading: true, error: '' }));
    setRetryCount((count) => count + 1);
  };

  const updateStatus = async (request, action) => {
    if (processingId) return;
    const confirmations = {
      markBorrowed: `Confirm that "${request.item?.title || 'this item'}" has been handed to the borrower?`,
      requestReturn: 'Confirm that you have returned this item to its owner?',
      confirmReturn: `Confirm that "${request.item?.title || 'this item'}" has been returned?`,
    };
    if (confirmations[action] && !window.confirm(confirmations[action])) return;

    setProcessingId(request.id);
    setProcessingAction(action);
    setNotice('');
    try {
      const updateRequest = {
        accept: acceptBorrowRequest,
        reject: rejectBorrowRequest,
        cancel: cancelBorrowRequest,
        markBorrowed,
        requestReturn: requestBorrowReturn,
        confirmReturn: confirmBorrowReturn,
      }[action];
      const updatedRequest = await updateRequest(request.id);
      setRequestState((current) => ({
        ...current,
        [tab]: current[tab].map((entry) =>
          entry.id === updatedRequest.id ? updatedRequest : entry
        ),
      }));
      const statusLabel =
        updatedRequest.status === 'ReturnRequested'
          ? 'return pending'
          : updatedRequest.status.toLowerCase();
      setNotice(`${request.item?.title || 'Request'}: ${statusLabel}.`);
      setNoticeType('success');
    } catch (error) {
      setNotice(getApiErrorMessage(error));
      setNoticeType('error');
    } finally {
      setProcessingId('');
      setProcessingAction('');
    }
  };

  return (
    <div className="workspace-page requests-page">
      <div className="page-heading workspace-heading">
        <div>
          <span className="eyebrow">Neighbours reaching out</span>
          <h1>Borrowing requests</h1>
          <p>Review incoming requests or keep track of the ones you’ve sent.</p>
        </div>
        <span className="request-count">
          <Clock3 size={15} /> {pendingReceived} awaiting a response
        </span>
      </div>

      <div className="request-tabs" role="tablist" aria-label="Borrowing requests">
        <button
          type="button"
          className={tab === 'received' ? 'active' : ''}
          onClick={() => setTab('received')}
          role="tab"
          aria-selected={tab === 'received'}
        >
          <ArrowDownLeft size={16} /> Received{' '}
          <span>{requestState.received.length}</span>
        </button>
        <button
          type="button"
          className={tab === 'sent' ? 'active' : ''}
          onClick={() => setTab('sent')}
          role="tab"
          aria-selected={tab === 'sent'}
        >
          <ArrowUpRight size={16} /> Sent <span>{requestState.sent.length}</span>
        </button>
      </div>

      {notice && (
        <p className={`form-notice ${noticeType}`} role={noticeType === 'error' ? 'alert' : 'status'}>
          {notice}
        </p>
      )}

      {requestState.loading ? (
        <LoadingState message="Loading your borrowing requests…" />
      ) : requestState.error ? (
        <ErrorState
          message={requestState.error}
          onRetry={retryRequests}
        />
      ) : shown.length ? (
        <div className="request-list">
          {shown.map((request) => {
            const itemTitle = request.item?.title || 'Item no longer available';
            const itemImage = request.item?.images?.[0] || fallbackImage;
            const person =
              tab === 'received'
                ? request.borrower?.name || 'NeedIt neighbour'
                : request.owner?.name || 'NeedIt neighbour';
            const personId =
              tab === 'received'
                ? request.borrower?._id || request.borrower?.id
                : request.owner?._id || request.owner?.id;
            const isProcessing = processingId === request.id;

            return (
              <article className="request-card" key={request.id}>
                <img
                  src={itemImage}
                  alt={itemTitle}
                  onError={useFallbackImage}
                />
                <div className="request-card-main">
                  <div className="request-card-top">
                    <div>
                      <span className="eyebrow">
                        {tab === 'received' ? 'From your neighbour' : 'Your request'}
                      </span>
                      <h2>{itemTitle}</h2>
                    </div>
                    <BorrowStatusPill status={request.status} />
                  </div>
                  <p className="request-person">
                    {tab === 'received' ? 'Borrower' : 'Owner'}:{' '}
                    {personId ? (
                      <Link to={`/users/${personId}`}>{person}</Link>
                    ) : person}
                  </p>
                  <div className="request-date-details">
                    <span><Clock3 size={14} /> Borrowing period: <strong>{formatBorrowDateRange(request.startDate, request.endDate)}</strong></span>
                    <span>Expected return: <strong>{formatBorrowDate(request.endDate)}</strong></span>
                    {request.borrowedAt && <span>Handed over: <strong>{formatBorrowDate(request.borrowedAt)}</strong></span>}
                    {request.returnRequestedAt && <span>Return initiated: <strong>{formatBorrowDate(request.returnRequestedAt)}</strong></span>}
                    {request.returnedAt && <span>Returned: <strong>{formatBorrowDate(request.returnedAt)}</strong></span>}
                  </div>
                  {request.message && (
                    <p className="request-message">
                      <MessageCircle size={14} /> “{request.message}”
                    </p>
                  )}
                  <div className="request-card-actions">
                    {request.status === 'Pending' && tab === 'received' && (
                      <>
                        <Button
                          disabled={Boolean(processingId)}
                          onClick={() => updateStatus(request, 'accept')}
                        >
                          {isProcessing && processingAction === 'accept' ? (
                            <LoaderCircle className="auth-spinner" size={15} />
                          ) : (
                            <Check size={15} />
                          )}
                          {isProcessing && processingAction === 'accept'
                            ? 'Accepting…'
                            : 'Accept request'}
                        </Button>
                        <Button
                          variant="outline"
                          disabled={Boolean(processingId)}
                          onClick={() => updateStatus(request, 'reject')}
                        >
                          {isProcessing && processingAction === 'reject' ? (
                            <LoaderCircle className="auth-spinner" size={15} />
                          ) : (
                            <X size={15} />
                          )}
                          {isProcessing && processingAction === 'reject'
                            ? 'Rejecting…'
                            : 'Reject request'}
                        </Button>
                      </>
                    )}
                    {request.status === 'Pending' && tab === 'sent' && (
                      <Button
                        variant="outline"
                        disabled={Boolean(processingId)}
                        onClick={() => updateStatus(request, 'cancel')}
                      >
                        {isProcessing && processingAction === 'cancel' ? (
                          <LoaderCircle className="auth-spinner" size={15} />
                        ) : (
                          <X size={15} />
                        )}
                        {isProcessing && processingAction === 'cancel'
                          ? 'Cancelling…'
                          : 'Cancel request'}
                      </Button>
                    )}
                    {request.status === 'Accepted' && tab === 'received' && (
                      <Button
                        disabled={Boolean(processingId)}
                        onClick={() => updateStatus(request, 'markBorrowed')}
                      >
                        {isProcessing && processingAction === 'markBorrowed' ? (
                          <LoaderCircle className="auth-spinner" size={15} />
                        ) : (
                          <PackageCheck size={15} />
                        )}
                        {isProcessing && processingAction === 'markBorrowed'
                          ? 'Updating...'
                          : 'Mark as borrowed'}
                      </Button>
                    )}
                    {request.status === 'Borrowed' && tab === 'sent' && (
                      <Button
                        disabled={Boolean(processingId)}
                        onClick={() => updateStatus(request, 'requestReturn')}
                      >
                        {isProcessing && processingAction === 'requestReturn' ? (
                          <LoaderCircle className="auth-spinner" size={15} />
                        ) : (
                          <RotateCcw size={15} />
                        )}
                        {isProcessing && processingAction === 'requestReturn'
                          ? 'Submitting...'
                          : "I've returned it"}
                      </Button>
                    )}
                    {request.status === 'ReturnRequested' && tab === 'received' && (
                      <Button
                        disabled={Boolean(processingId)}
                        onClick={() => updateStatus(request, 'confirmReturn')}
                      >
                        {isProcessing && processingAction === 'confirmReturn' ? (
                          <LoaderCircle className="auth-spinner" size={15} />
                        ) : (
                          <Check size={15} />
                        )}
                        {isProcessing && processingAction === 'confirmReturn'
                          ? 'Confirming...'
                          : 'Confirm return'}
                      </Button>
                    )}
                    {request.status === 'Returned' && (
                      <Button
                        to={`/reviews?borrowRequestId=${encodeURIComponent(request.id)}`}
                        variant="outline"
                      >
                        <MessageCircle size={15} /> Review transaction
                      </Button>
                    )}
                    {request.status !== 'Pending' && (
                      <span className="request-updated">
                        Updated {request.updatedAt
                          ? new Intl.DateTimeFormat('en-US', {
                              month: 'short',
                              day: 'numeric',
                            }).format(new Date(request.updatedAt))
                          : 'recently'}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-icon">
            <MessageCircle size={22} />
          </span>
          <h2>No {tab} requests</h2>
          <p>
            {tab === 'received'
              ? 'Requests for your listed items will appear here.'
              : 'Your borrowing requests will appear here.'}
          </p>
          {tab === 'sent' && (
            <Button to="/explore" variant="outline">
              Explore nearby items
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
