const STATUS_PRESENTATION = {
  Pending: { label: 'Pending', className: 'status-pending' },
  Accepted: { label: 'Accepted', className: 'status-accepted' },
  Borrowed: { label: 'Borrowed', className: 'status-borrowed' },
  ReturnRequested: {
    label: 'Return pending',
    className: 'status-return-pending',
  },
  Returned: { label: 'Returned', className: 'status-complete' },
  Rejected: { label: 'Rejected', className: 'status-rejected' },
  Cancelled: { label: 'Cancelled', className: 'status-cancelled' },
};

export default function BorrowStatusPill({ status }) {
  const presentation = STATUS_PRESENTATION[status] || {
    label: status || 'Unknown',
    className: 'status-pending',
  };
  return (
    <span className={`status-pill ${presentation.className}`}>
      {presentation.label}
    </span>
  );
}
