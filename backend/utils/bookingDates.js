const parseDate = (value) => {
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const parseBookingDateRange = (startValue, endValue) => {
  const startDate = parseDate(startValue);
  const endDate = parseDate(endValue);

  if (!startDate || !endDate) {
    return { error: 'Start date and end date must be valid dates.' };
  }
  if (endDate <= startDate) {
    return { error: 'End date must be after start date.' };
  }
  if (startDate < new Date()) {
    return { error: 'Start date cannot be in the past.' };
  }

  return { startDate, endDate };
};

export const getBookingOverlapFilter = (startDate, endDate) => ({
  startDate: { $lte: endDate },
  endDate: { $gte: startDate },
});

export const bookingDatesOverlap = (existing, requested) =>
  existing.startDate <= requested.endDate && existing.endDate >= requested.startDate;
