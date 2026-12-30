import api from './api.js';

function mapBorrowRequest(request) {
  if (!request || typeof request !== 'object' || !request._id) {
    throw new Error('The server returned an invalid borrow request.');
  }
  return { ...request, id: request._id };
}

function mapRequestsResponse(data) {
  if (!Array.isArray(data?.requests)) {
    throw new Error('The server returned an invalid borrow requests response.');
  }
  return data.requests.map(mapBorrowRequest);
}

export async function createBorrowRequest(details) {
  const { data } = await api.post('/borrow', details);
  if (!data?.request) {
    throw new Error('The server returned an invalid borrow request response.');
  }
  return mapBorrowRequest(data.request);
}

export async function getMyBorrowRequests() {
  const { data } = await api.get('/borrow/my-requests');
  return mapRequestsResponse(data);
}

export async function getReceivedBorrowRequests() {
  const { data } = await api.get('/borrow/received');
  return mapRequestsResponse(data);
}

export async function getOverdueBorrowRequests() {
  const { data } = await api.get('/borrow/overdue');
  return mapRequestsResponse(data);
}

export async function checkItemAvailability(
  itemId,
  startDate,
  endDate,
  { signal } = {}
) {
  const { data } = await api.get(
    `/borrow/availability/${encodeURIComponent(itemId)}`,
    {
      params: { startDate, endDate },
      signal,
    }
  );
  if (
    data?.success !== true ||
    typeof data.available !== 'boolean' ||
    typeof data.message !== 'string'
  ) {
    throw new Error('The server returned an invalid item availability response.');
  }
  return { available: data.available, message: data.message };
}

export async function getItemBookingCalendar(itemId, { signal } = {}) {
  const { data } = await api.get(
    `/borrow/calendar/${encodeURIComponent(itemId)}`,
    { signal }
  );
  if (
    data?.success !== true ||
    String(data.itemId) !== String(itemId) ||
    !['Available', 'Unavailable'].includes(data.availabilityStatus) ||
    !Array.isArray(data.bookings) ||
    !data.bookings.every(
      (booking) =>
        booking &&
        typeof booking.startDate === 'string' &&
        typeof booking.endDate === 'string'
    )
  ) {
    throw new Error('The server returned an invalid item booking calendar.');
  }
  return {
    availabilityStatus: data.availabilityStatus,
    bookings: data.bookings,
  };
}

export function isDateBooked(date, bookings = []) {
  const dateKey = String(date).slice(0, 10);
  return bookings.some((booking) => {
    const startDate = String(booking.startDate).slice(0, 10);
    const endDate = String(booking.endDate).slice(0, 10);
    return dateKey >= startDate && dateKey <= endDate;
  });
}

async function updateBorrowRequest(id, action) {
  const { data } = await api.put(
    `/borrow/${encodeURIComponent(id)}/${action}`
  );
  if (!data?.request) {
    throw new Error('The server returned an invalid borrow request response.');
  }
  return mapBorrowRequest(data.request);
}

export const acceptBorrowRequest = (id) =>
  updateBorrowRequest(id, 'accept');

export const rejectBorrowRequest = (id) =>
  updateBorrowRequest(id, 'reject');

export const cancelBorrowRequest = (id) =>
  updateBorrowRequest(id, 'cancel');

export const markBorrowed = (id) => updateBorrowRequest(id, 'borrow');

export const requestBorrowReturn = (id) =>
  updateBorrowRequest(id, 'return');

export const confirmBorrowReturn = (id) =>
  updateBorrowRequest(id, 'confirm-return');

export function formatBorrowDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatBorrowDateRange(startDate, endDate) {
  return `${formatBorrowDate(startDate)} – ${formatBorrowDate(endDate)}`;
}
