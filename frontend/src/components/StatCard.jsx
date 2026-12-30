export default function StatCard({ label, value, note, icon: Icon, tone = 'green' }) {
  return (
    <article className="stat-card">
      <span className={`stat-icon stat-${tone}`}><Icon size={18} /></span>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {note && <span className="stat-note">{note}</span>}
    </article>
  );
}
