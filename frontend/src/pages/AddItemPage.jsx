import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Image, LoaderCircle, MapPin, X } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/Button.jsx';
import { FormField, SelectField, Toggle } from '../components/FormInputs.jsx';
import { ErrorState, LoadingState } from '../components/AsyncState.jsx';
import { useAuth } from '../services/useAuth.js';
import { getApiErrorMessage } from '../services/api.js';
import { createItem, getItemById, updateItem } from '../services/itemService.js';

const categoryOptions = [
  { value: '', label: 'Select a category' },
  { value: 'Tools', label: 'Tools & Equipment' },
  { value: 'Electronics', label: 'Electronics' },
  { value: 'Outdoor', label: 'Outdoor & Camping' },
  { value: 'Education', label: 'Books & Education' },
  { value: 'Household', label: 'Home & Household' },
  { value: 'Others', label: 'Others' },
];

export default function AddItemPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const editId = params.get('edit');
  const [editLoad, setEditLoad] = useState({ id: null, item: null, error: '' });
  const editingItem = editLoad.id === editId ? editLoad.item : null;
  const loadingItem = Boolean(editId) && editLoad.id !== editId;
  const loadError = editLoad.id === editId ? editLoad.error : '';
  const navigate = useNavigate();
  const [imageUrl, setImageUrl] = useState('');
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [available, setAvailable] = useState(true);
  const [notice, setNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    if (!editId) return () => { active = false; };

    getItemById(editId)
      .then((item) => {
        if (!active) return;
        if (item.ownerId !== user?.id) {
          setEditLoad({
            id: editId,
            item: null,
            error: 'You can only edit your own items.',
          });
          return;
        }
        setImageUrl(item.images[0] || '');
        setImagePreviewError(false);
        setAvailable(item.availabilityStatus !== 'Unavailable');
        setEditLoad({ id: editId, item, error: '' });
      })
      .catch((error) => {
        if (active) {
          setEditLoad({
            id: editId,
            item: null,
            error: getApiErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [editId, user?.id]);

  const submit = async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get('title') || '').trim();
    const description = String(data.get('description') || '').trim();
    const category = String(data.get('category') || '');
    const location = String(data.get('location') || '').trim();
    const fee = Number(data.get('borrowingFee'));

    if (!title || !description || !category || !location || !Number.isFinite(fee) || fee < 0) {
      setNotice('Please complete each required field with a valid borrowing fee.');
      return;
    }
    if (imageUrl) {
      try {
        const url = new URL(imageUrl);
        if (!['http:', 'https:'].includes(url.protocol)) {
          throw new Error('Unsupported image URL protocol.');
        }
      } catch {
        setNotice('Enter a valid HTTP or HTTPS image URL.');
        return;
      }
    }
    const details = {
      title,
      description,
      category,
      images: imageUrl ? [imageUrl] : [],
      condition: String(data.get('condition') || 'Good'),
      location,
      borrowingFee: fee,
      availabilityStatus: available ? 'Available' : 'Unavailable',
    };

    setIsSubmitting(true);
    setNotice('');
    try {
      if (editingItem) {
        await updateItem(editingItem.id, details);
      } else {
        await createItem(details);
      }
      navigate('/my-items', {
        replace: true,
        state: {
          notice: editingItem
            ? 'Your item was updated successfully.'
            : 'Your item was published successfully.',
        },
      });
    } catch (error) {
      setNotice(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingItem) {
    return <LoadingState message="Loading your item…" />;
  }
  if (loadError) {
    return (
      <div className="page-container">
        <ErrorState message={loadError} />
        <Button to="/my-items" variant="outline"><ArrowLeft size={15} /> Back to My Items</Button>
      </div>
    );
  }

  return (
    <div className="page-container add-item-page">
      <Link to={editId ? '/my-items' : '/dashboard'} className="back-link"><ArrowLeft size={16} /> {editId ? 'Back to my items' : 'Back to dashboard'}</Link>
      <div className="form-page-heading"><span className="eyebrow">Give a good thing another life</span><h1>{editingItem ? 'Edit your listing' : 'List an item'}</h1><p>Share something useful with your neighbours. You’re just a few details away.</p></div>
      <form className="listing-form card-surface" onSubmit={submit} key={editingItem?.id || 'new-item'}>
        <div className="listing-form-main">
          <section className="form-section">
            <div className="form-section-heading"><span className="step-number">1</span><div><h2>Show it off</h2><p>A clear photo helps your neighbours know what to expect.</p></div></div>
            <FormField
              name="imageUrl"
              label="Image URL (optional)"
              type="url"
              value={imageUrl}
              onChange={(event) => {
                setImageUrl(event.target.value);
                setImagePreviewError(false);
              }}
              placeholder="https://example.com/item-photo.jpg"
              hint="Paste a public HTTP or HTTPS image link. Uploads are not supported yet."
            />
            <div className={`upload-area image-url-preview ${imageUrl && !imagePreviewError ? 'has-image' : ''}`} aria-live="polite">
              {imageUrl && !imagePreviewError ? (
                <img src={imageUrl} alt="Preview of your item" onError={() => setImagePreviewError(true)} />
              ) : imagePreviewError ? (
                <span className="image-preview-error"><X size={18} /> Preview unavailable. Check the image URL.</span>
              ) : (
                <>
                  <span className="upload-icon"><Image size={23} /></span>
                  <strong>Image preview</strong>
                  <span>Your item photo will appear here.</span>
                </>
              )}
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-heading"><span className="step-number">2</span><div><h2>Tell us about it</h2><p>Helpful details make for happy borrowing.</p></div></div>
            <FormField name="title" label="Item name" placeholder="e.g. Cordless drill machine" required maxLength={70} defaultValue={editingItem?.title || ''} />
            <SelectField name="category" label="Category" options={categoryOptions} required defaultValue={editingItem?.category || ''} />
            <SelectField name="condition" label="Condition" options={[
              { value: 'New', label: 'New' },
              { value: 'Like New', label: 'Like new' },
              { value: 'Good', label: 'Good' },
              { value: 'Fair', label: 'Fair' },
            ]} defaultValue={editingItem?.condition || 'Good'} />
            <FormField name="description" label="Description" as="textarea" rows={4} placeholder="Tell people what it’s useful for, what’s included, and anything they should know." required maxLength={700} defaultValue={editingItem?.description || ''} />
          </section>
        </div>

        <div className="listing-form-side">
          <section className="form-section">
            <div className="form-section-heading"><span className="step-number">3</span><div><h2>Pick-up details</h2><p>Help neighbours find your listing.</p></div></div>
            <FormField name="location" label="Your location" defaultValue={editingItem?.location || 'Seattle, WA'} placeholder="Neighbourhood or city" required />
            <div className="location-tip"><MapPin size={14} /> Your exact address stays private until a request is accepted.</div>
          </section>
          <section className="form-section">
            <div className="form-section-heading"><span className="step-number">4</span><div><h2>Set your terms</h2><p>You can update these whenever you need.</p></div></div>
            <Toggle name="available" label="Available to borrow" checked={available} onChange={setAvailable} />
            <FormField name="borrowingFee" label="Borrowing fee (per day)" type="number" min="0" step="0.01" defaultValue={editingItem?.borrowingFee ?? 0} hint="Set to 0 to lend it for free." required />
          </section>
          {notice && <p className="form-notice error" role="alert">{notice}</p>}
          <div className="form-submit-row">
            <Button to="/my-items" variant="ghost">Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? <><LoaderCircle className="async-spinner" size={16} /> Saving…</> : <>{editingItem ? 'Save changes' : 'Publish item'} <ArrowRight size={16} /></>}</Button>
          </div>
          <p className="form-terms"><Check size={14} /> By publishing, you agree to be a thoughtful neighbour.</p>
        </div>
      </form>
    </div>
  );
}
