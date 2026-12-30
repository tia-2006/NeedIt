import { Heart, MapPin, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMarketplace } from '../services/useMarketplace.js';
import { fallbackImage, useFallbackImage } from '../services/imageFallback.js';

export default function ItemCard({ item }) {
  const { favorites, toggleFavorite } = useMarketplace();
  const isFavorite = favorites.includes(item.id);

  return (
    <article className="item-card">
      <Link to={`/items/${item.id}`} className="item-card-image-link">
        <img
          className="item-card-image"
          src={item.images?.[0] || fallbackImage}
          alt={item.title}
          loading="lazy"
          onError={useFallbackImage}
        />
        {item.availabilityStatus && (
          <span className={`image-status ${item.availabilityStatus === 'Available' ? 'image-status-available' : ''}`}>
            {item.availabilityStatus}
          </span>
        )}
      </Link>
      <button
        type="button"
        className={`favorite-button ${isFavorite ? 'is-favorite' : ''}`}
        aria-label={isFavorite ? 'Remove from saved items' : 'Save item'}
        aria-pressed={isFavorite}
        onClick={() => toggleFavorite(item.id)}
      >
        <Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} />
      </button>
      <div className="item-card-body">
        <div className="item-card-title-row">
          <Link to={`/items/${item.id}`} className="item-card-title">{item.title}</Link>
          <span className="item-condition">{item.condition}</span>
        </div>
        <span className="item-card-category">{item.category}</span>
        <p className="item-card-location"><MapPin size={13} /> {item.distance || item.location}</p>
        <div className="item-card-bottom">
          <span className="item-price"><strong>₹{item.borrowingFee}</strong><small> / day</small></span>
          <span className="item-rating"><Star size={14} fill="currentColor" /> {item.rating ? item.rating.toFixed(1) : 'New'} <small>({item.reviewCount})</small></span>
        </div>
      </div>
    </article>
  );
}
