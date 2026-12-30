import { useState } from 'react';
import { useFallbackImage, fallbackImage } from '../services/imageFallback.js';

export default function ProductGallery({ images = [], title }) {
  const [selected, setSelected] = useState(0);
  const visibleImages = images.length
    ? images
    : [fallbackImage];

  return (
    <div className="product-gallery">
      <div className="gallery-main">
        <img src={visibleImages[selected]} alt={title} onError={useFallbackImage} />
        <span className="gallery-counter">{selected + 1} / {visibleImages.length}</span>
      </div>
      <div className="gallery-thumbnails">
        {visibleImages.map((image, index) => (
          <button
            type="button"
            className={selected === index ? 'selected' : ''}
            key={`${image}-${index}`}
            onClick={() => setSelected(index)}
            aria-label={`View image ${index + 1}`}
            aria-pressed={selected === index}
          >
            <img src={image} alt="" onError={useFallbackImage} />
          </button>
        ))}
      </div>
    </div>
  );
}
