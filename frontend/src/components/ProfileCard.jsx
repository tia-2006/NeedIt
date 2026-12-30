import { MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ProfileCard({ owner, compact = false }) {
  const content = (
    <>
      {owner.profileImage ? (
        <img className="avatar" src={owner.profileImage} alt={owner.name} />
      ) : (
        <span className="avatar">{owner.initials || owner.name?.slice(0, 1)}</span>
      )}
      <div className="profile-card-copy">
        <strong>{owner.name}</strong>
        {!compact && owner.location && (
          <span><MapPin size={13} /> {owner.location}</span>
        )}
        {owner.id && <small>View public profile</small>}
      </div>
    </>
  );

  const className = `profile-card ${compact ? 'profile-card-compact' : ''}`;
  return owner.id ? (
    <Link className={className} to={`/users/${owner.id}`}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}
