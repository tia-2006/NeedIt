import { useCallback, useEffect, useState } from 'react';
import { Archive, CalendarDays, Eye, LoaderCircle, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import ItemCard from '../components/ItemCard.jsx';
import { Button } from '../components/Button.jsx';
import { ErrorState, LoadingState } from '../components/AsyncState.jsx';
import { getApiErrorMessage } from '../services/api.js';
import { deleteItem as deleteItemRequest, getMyItems, updateItem as updateItemRequest } from '../services/itemService.js';

export default function MyItemsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');
  const [actionItemId, setActionItemId] = useState('');

  const loadItems = useCallback(() => getMyItems(), []);

  useEffect(() => {
    let active = true;
    loadItems()
      .then((loadedItems) => {
        if (active) {
          setItems(loadedItems);
          setError('');
        }
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadItems]);

  const retryItems = async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await loadItems());
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Remove "${item.title}" from your listings?`)) return;
    setActionItemId(item.id);
    setNotice('');
    setError('');
    try {
      await deleteItemRequest(item.id);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      setNotice('Your listing was removed.');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setActionItemId('');
    }
  };

  const toggleAvailability = async (item) => {
    const availabilityStatus =
      item.availabilityStatus === 'Available' ? 'Unavailable' : 'Available';
    setActionItemId(item.id);
    setNotice('');
    setError('');
    try {
      const updatedItem = await updateItemRequest(item.id, {
        availabilityStatus,
      });
      setItems((current) =>
        current.map((entry) => (entry.id === item.id ? updatedItem : entry))
      );
      setNotice(
        availabilityStatus === 'Available'
          ? 'Your item is available again.'
          : 'Your item is now unavailable.'
      );
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setActionItemId('');
    }
  };

  return (
    <div className="workspace-page">
      <div className="page-heading workspace-heading">
        <div><span className="eyebrow">Your community shelf</span><h1>My items</h1><p>Keep your listings up to date for nearby borrowers.</p></div>
        <Button to="/add-item"><Plus size={16} /> List an item</Button>
      </div>
      {!loading && !error && <div className="listing-summary-strip"><span><Package size={17} /> <strong>{items.length}</strong> listings</span><span><Eye size={16} /> <strong>{items.filter((item) => item.availabilityStatus === 'Available').length}</strong> available</span><span><Archive size={16} /> <strong>{items.filter((item) => item.availabilityStatus !== 'Available').length}</strong> paused</span></div>}
      {notice && <p className="form-notice success" role="status">{notice}</p>}
      {error && <ErrorState message={error} onRetry={retryItems} />}
      {loading ? (
        <LoadingState message="Loading your listings…" />
      ) : !error && items.length ? (
        <div className="my-items-grid">
          {items.map((item) => (
            <article className="manage-item-card" key={item.id}>
              <ItemCard item={item} />
              <div className="manage-item-actions">
                <button type="button" className="text-action" disabled={Boolean(actionItemId)} onClick={() => toggleAvailability(item)}>
                  <Archive size={15} /> {item.availabilityStatus === 'Available' ? 'Pause listing' : 'Make available'}
                </button>
                <Link
                  className="text-action"
                  to={`/items/${encodeURIComponent(item.id)}#availability-calendar`}
                >
                  <CalendarDays size={15} /> Calendar
                </Link>
                <button type="button" className="text-action" disabled={Boolean(actionItemId)} onClick={() => navigate(`/add-item?edit=${item.id}`)}>
                  <Pencil size={15} /> Edit
                </button>
                <button type="button" className="text-action text-danger" disabled={Boolean(actionItemId)} onClick={() => remove(item)}>
                  {actionItemId === item.id ? <LoaderCircle className="async-spinner" size={15} /> : <Trash2 size={15} />} Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : !error && (
        <div className="empty-state"><span className="empty-icon"><Package size={22} /></span><h2>Your shelf is waiting</h2><p>List your first useful item and let a neighbour put it to good use.</p><Button to="/add-item"><Plus size={16} /> Add your first item</Button></div>
      )}
      <div className="soft-promo"><strong>Every shared item makes a difference.</strong><span>Thanks for helping your neighbourhood borrow before buying.</span><Link to="/explore">Explore what others are sharing →</Link></div>
    </div>
  );
}
