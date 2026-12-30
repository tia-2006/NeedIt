import {
  BellRing,
  CircleHelp,
  ClipboardList,
  LayoutDashboard,
  MessageSquareText,
  Package,
  Settings,
  Share2,
  Star,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { IconButton } from './Button.jsx';

const workspaceLinks = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'My Items', to: '/my-items', icon: Package },
  { label: 'Requests', to: '/requests', icon: BellRing },
  { label: 'Borrowed Items', to: '/borrowed', icon: ClipboardList },
  { label: 'Reviews', to: '/reviews', icon: Star },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const share = async () => {
    const url = window.location.origin;
    if (navigator.share) {
      await navigator.share({ title: 'NeedIt', text: 'Borrow before buying.', url });
      return;
    }
    await navigator.clipboard?.writeText(url);
    window.alert('NeedIt link copied to your clipboard.');
  };

  return (
    <>
      {open && <button className="sidebar-backdrop" onClick={onClose} aria-label="Close menu" />}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="sidebar-mobile-head">
          <strong>Workspace</strong>
          <IconButton label="Close menu" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>
        <p className="sidebar-eyebrow">YOUR SPACE</p>
        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {workspaceLinks.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''}`.trim()
              }
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <button className="share-card" type="button" onClick={share}>
          <span className="share-icon"><Share2 size={17} /></span>
          <strong>Share NeedIt</strong>
          <span>A greener, kinder neighbourhood starts with sharing.</span>
        </button>
        <div className="sidebar-help">
          <CircleHelp size={15} />
          <span>Need a hand?</span>
          <MessageSquareText size={14} />
        </div>
      </aside>
    </>
  );
}
