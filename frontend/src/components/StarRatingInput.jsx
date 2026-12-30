import { useState } from 'react';
import { Star } from 'lucide-react';

export default function StarRatingInput({ value, onChange, disabled = false }) {
  const [hovered, setHovered] = useState(0);
  const displayedRating = hovered || value;

  return (
    <div
      className="interactive-rating-picker"
      role="group"
      aria-label="Rating from 1 to 5 stars"
      onMouseLeave={() => setHovered(0)}
    >
      {[1, 2, 3, 4, 5].map((rating) => (
        <button
          type="button"
          key={rating}
          aria-pressed={value === rating}
          aria-label={`${rating} star${rating === 1 ? '' : 's'}`}
          disabled={disabled}
          onMouseEnter={() => setHovered(rating)}
          onFocus={() => setHovered(rating)}
          onBlur={() => setHovered(0)}
          onClick={() => onChange(rating)}
        >
          <Star
            size={28}
            fill={displayedRating >= rating ? 'currentColor' : 'none'}
          />
        </button>
      ))}
    </div>
  );
}
