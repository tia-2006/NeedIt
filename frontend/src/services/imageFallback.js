export const fallbackImage =
  'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1200&q=85';

export const useFallbackImage = (event) => {
  event.currentTarget.onerror = null;
  event.currentTarget.src = fallbackImage;
};
