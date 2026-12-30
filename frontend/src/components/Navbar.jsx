import { useState } from 'react';
import {
  Bell,
  ChevronDown,
  Handshake,
  Menu,
  Sprout,
} from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { IconButton } from './Button.jsx';
import { useAuth } from '../services/useAuth.js';

const mainLinks = [
  { label: 'Home', to: '/' },
  { label: 'Explore', to: '/explore' },
  { label: 'Add Item', to: '/add-item' },
  { label: 'My Dashboard', to: '/dashboard' },
  { label: 'Profile', to: '/profile' },
];

export default function Navbar({ workspace = false, onMenuClick }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const initials = user?.name
    ? user.name.split(/\s+/).filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
    : 'N';

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="header-brand-group">
          {workspace && (
            <IconButton
              className="mobile-menu-button"
              label="Open dashboard menu"
              onClick={onMenuClick}
            >
              <Menu size={19} />
            </IconButton>
          )}
          <Link className="brand" to="/" aria-label="NeedIt home">
            <span className="brand-mark">
              <Handshake size={23} strokeWidth={2.2} />
              <Sprout className="brand-leaf" size={12} />
            </span>
            <span>Need<span>It</span></span>
          </Link>
        </div>

        <nav className="main-nav" aria-label="Main navigation">
          {mainLinks.map((link, index) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `main-nav-link ${isActive ? 'active' : ''} ${
                  index === 0 ? 'home-nav-link' : ''
                }`.trim()
              }
            >
              {index === 0 && <Sprout size={14} />}
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <div className="popover-wrap">
            <IconButton
              label="Notifications"
              className={notificationsOpen ? 'active' : ''}
              onClick={() => {
                setNotificationsOpen((open) => !open);
                setProfileOpen(false);
              }}
            >
              <Bell size={19} />
              <span className="notification-dot" />
            </IconButton>
            {notificationsOpen && (
              <div className="popover notification-popover">
                <strong>You’re all caught up</strong>
                <p>New borrow requests and updates will show here.</p>
                <Link to="/requests" onClick={() => setNotificationsOpen(false)}>
                  View requests
                </Link>
              </div>
            )}
          </div>
          <div className="popover-wrap">
            <button
              type="button"
              className="profile-menu-trigger"
              aria-expanded={profileOpen}
              onClick={() => {
                setProfileOpen((open) => !open);
                setNotificationsOpen(false);
              }}
            >
              <span className="avatar avatar-small">{initials}</span>
              <ChevronDown size={15} />
            </button>
            {profileOpen && (
              <div className="popover profile-popover">
                {isAuthenticated ? (
                  <>
                    <div className="profile-popover-user">
                      <span className="avatar avatar-small">{initials}</span>
                      <div>
                        <strong>{user.name}</strong>
                        <small>{user.email}</small>
                      </div>
                    </div>
                    <Link to="/profile" onClick={() => setProfileOpen(false)}>
                      My profile
                    </Link>
                    <Link to="/settings" onClick={() => setProfileOpen(false)}>
                      Settings
                    </Link>
                    <Link className="popover-signout" to="/login" onClick={() => { logout(); setProfileOpen(false); }}>
                      Sign out
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setProfileOpen(false)}>
                      Sign in
                    </Link>
                    <Link className="popover-create-account" to="/register" onClick={() => setProfileOpen(false)}>
                      Create an account
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
