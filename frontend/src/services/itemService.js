import api from './api.js';

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function mapItem(item) {
  if (!item || typeof item !== 'object' || !item._id) {
    throw new Error('The server returned an invalid item.');
  }
  const owner =
    item.owner && typeof item.owner === 'object' ? item.owner : {};
  const ownerName = owner.name || 'NeedIt neighbour';
  const location = item.location || 'Location not specified';

  return {
    ...item,
    id: item._id,
    ownerId:
      typeof item.owner === 'string'
        ? item.owner
        : owner._id || owner.id || '',
    images: Array.isArray(item.images) ? item.images : [],
    condition: item.condition || 'Good',
    location,
    distance: location,
    borrowingFee: Number.isFinite(item.borrowingFee)
      ? item.borrowingFee
      : 0,
    availabilityStatus: item.availabilityStatus || 'Available',
    rating: 0,
    reviewCount: 0,
    createdAt: item.createdAt || '',
    owner: {
      ...owner,
      id: owner._id || owner.id || '',
      name: ownerName,
      initials: getInitials(ownerName),
      verified: false,
      completed: 0,
      rating: 0,
    },
  };
}

function mapItemsResponse(data) {
  if (!Array.isArray(data?.items)) {
    throw new Error('The server returned an invalid items response.');
  }
  return data.items.map(mapItem);
}

export async function searchItems(filters = {}, { signal } = {}) {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => {
      if (value === undefined || value === null) return false;
      return typeof value !== 'string' || value.trim() !== '';
    })
  );
  const { data } = await api.get('/items/search', { params, signal });
  if (
    !Array.isArray(data?.items) ||
    !Number.isSafeInteger(data.totalItems) ||
    !Number.isSafeInteger(data.currentPage) ||
    !Number.isSafeInteger(data.totalPages)
  ) {
    throw new Error('The server returned an invalid item search response.');
  }
  return {
    items: data.items.map(mapItem),
    totalItems: data.totalItems,
    currentPage: data.currentPage,
    totalPages: data.totalPages,
  };
}

export async function getAvailableItems({ limit = 4 } = {}) {
  const result = await searchItems({
    availabilityStatus: 'Available',
    sort: 'newest',
    page: 1,
    limit,
  });
  return result.items;
}

export async function getMyItems() {
  const { data } = await api.get('/items/my-items');
  return mapItemsResponse(data);
}

export async function getItemById(id) {
  const { data } = await api.get(`/items/${encodeURIComponent(id)}`);
  if (!data?.item) {
    throw new Error('The server returned an invalid item response.');
  }
  return mapItem(data.item);
}

export async function createItem(details) {
  const { data } = await api.post('/items', details);
  if (!data?.item) {
    throw new Error('The server returned an invalid item response.');
  }
  return mapItem(data.item);
}

export async function updateItem(id, details) {
  const { data } = await api.put(
    `/items/${encodeURIComponent(id)}`,
    details
  );
  if (!data?.item) {
    throw new Error('The server returned an invalid item response.');
  }
  return mapItem(data.item);
}

export async function deleteItem(id) {
  const { data } = await api.delete(`/items/${encodeURIComponent(id)}`);
  return data;
}
