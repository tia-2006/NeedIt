import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { isDateBooked } from '../services/borrowService.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toDateKey(date) {
  return date.toISOString().slice(0, 10);
}

export default function AvailabilityCalendar({
  bookings,
  availabilityStatus,
  minimumDate,
  selectedStartDate,
  selectedEndDate,
  loading,
  error,
  onSelectDate,
  onRetry,
}) {
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const selectedDate = selectedStartDate
      ? new Date(`${selectedStartDate}T00:00:00Z`)
      : new Date(Date.UTC(2000, 0, 1));
    return new Date(
      Date.UTC(selectedDate.getUTCFullYear(), selectedDate.getUTCMonth(), 1)
    );
  });

  if (loading) {
    return (
      <section className="availability-calendar" id="availability-calendar">
        <h3>Availability calendar</h3>
        <p className="availability-calendar__message">Loading booked dates...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="availability-calendar" id="availability-calendar">
        <h3>Availability calendar</h3>
        <p className="availability-calendar__message availability-calendar__message--error">
          {error}
        </p>
        <button className="text-action" type="button" onClick={onRetry}>
          Try again
        </button>
      </section>
    );
  }

  const year = visibleMonth.getUTCFullYear();
  const month = visibleMonth.getUTCMonth();
  const firstDay = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const monthLabel = new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(visibleMonth);
  const days = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  return (
    <section
      className="availability-calendar"
      id="availability-calendar"
      aria-label="Item availability calendar"
    >
      <div className="availability-calendar__top">
        <div>
          <h3>Availability calendar</h3>
          <p>Choose a start date, then an end date.</p>
        </div>
        <div className="availability-calendar__month-controls">
          <button
            type="button"
            className="availability-calendar__month-button"
            aria-label="Previous month"
            onClick={() =>
              setVisibleMonth(new Date(Date.UTC(year, month - 1, 1)))
            }
          >
            <ChevronLeft size={17} />
          </button>
          <span aria-live="polite">{monthLabel}</span>
          <button
            type="button"
            className="availability-calendar__month-button"
            aria-label="Next month"
            onClick={() =>
              setVisibleMonth(new Date(Date.UTC(year, month + 1, 1)))
            }
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      <div className="availability-calendar__grid" role="grid">
        {WEEKDAYS.map((day) => (
          <span className="availability-calendar__weekday" key={day} role="columnheader">
            {day}
          </span>
        ))}
        {days.map((day, index) => {
          if (day === null) {
            return (
              <span
                className="availability-calendar__blank"
                key={`blank-${index}`}
                role="gridcell"
              />
            );
          }

          const dateKey = toDateKey(new Date(Date.UTC(year, month, day)));
          const isBooked = isDateBooked(dateKey, bookings);
          const isPast = dateKey < minimumDate;
          const isSelected =
            dateKey === selectedStartDate || dateKey === selectedEndDate;
          const isInSelectedRange =
            selectedStartDate &&
            selectedEndDate &&
            dateKey > selectedStartDate &&
            dateKey < selectedEndDate;
          const isUnavailable = availabilityStatus !== 'Available';
          const disabled = isPast || isBooked || isUnavailable;
          const dayClass = [
            'availability-calendar__day',
            isBooked && 'is-booked',
            isPast && !isBooked && 'is-past',
            isUnavailable && 'is-item-unavailable',
            isInSelectedRange && 'is-in-range',
            isSelected && 'is-selected',
          ]
            .filter(Boolean)
            .join(' ');
          const status = isBooked
            ? 'booked'
            : isPast
              ? 'past'
              : isUnavailable
                ? 'listing unavailable'
                : 'available';

          return (
            <button
              className={dayClass}
              key={dateKey}
              type="button"
              role="gridcell"
              aria-label={`${dateKey}, ${status}`}
              aria-pressed={isSelected}
              disabled={disabled}
              onClick={() => onSelectDate(dateKey)}
            >
              {day}
            </button>
          );
        })}
      </div>

      <div className="availability-calendar__legend" aria-label="Calendar key">
        <span>
          <i className="availability-calendar__legend-dot is-available" />
          Available
        </span>
        <span>
          <i className="availability-calendar__legend-dot is-booked" />
          Booked
        </span>
        {availabilityStatus !== 'Available' && (
          <span>
            <i className="availability-calendar__legend-dot is-item-unavailable" />
            Listing paused
          </span>
        )}
      </div>
      {bookings.length === 0 && availabilityStatus === 'Available' && (
        <p className="availability-calendar__message">
          No booked dates are currently reported by the server.
        </p>
      )}
      {availabilityStatus !== 'Available' && (
        <p className="availability-calendar__message availability-calendar__message--warning">
          This listing is currently unavailable.
        </p>
      )}
    </section>
  );
}
