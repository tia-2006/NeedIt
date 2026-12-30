import { useEffect, useState } from 'react';
import {
  Check,
  Image,
  LockKeyhole,
  LoaderCircle,
  LogOut,
  MapPin,
  UserRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormInputs.jsx';
import { ErrorState, LoadingState } from '../components/AsyncState.jsx';
import { getApiErrorMessage } from '../services/api.js';
import { useAuth } from '../services/useAuth.js';
import { getMyProfile, updateMyProfile } from '../services/userService.js';

const initialForm = {
  name: '',
  phone: '',
  location: '',
  profileImage: '',
};

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function validateProfile(form) {
  const errors = {};
  const name = form.name.trim();
  const phone = form.phone.trim();
  const location = form.location.trim();
  const profileImage = form.profileImage.trim();

  if (!name) errors.name = 'Enter your name.';
  else if (name.length > 100) errors.name = 'Name must be 100 characters or fewer.';

  if (phone.length > 32) {
    errors.phone = 'Phone must be 32 characters or fewer.';
  } else if (
    phone &&
    (!/^[+]?[0-9\s().-]+$/.test(phone) ||
      phone.replace(/\D/g, '').length < 7 ||
      phone.replace(/\D/g, '').length > 15)
  ) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (location.length > 120) {
    errors.location = 'Location must be 120 characters or fewer.';
  }
  if (
    profileImage &&
    (profileImage.length > 2048 || !isHttpUrl(profileImage))
  ) {
    errors.profileImage = 'Enter a valid HTTP or HTTPS image URL.';
  }
  return errors;
}

export default function SettingsPage() {
  const { updateUser, logout } = useAuth();
  const [retryCount, setRetryCount] = useState(0);
  const [profileState, setProfileState] = useState({
    profile: null,
    loading: true,
    error: '',
  });
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('success');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getMyProfile()
      .then((profile) => {
        if (active) {
          setProfileState({ profile, loading: false, error: '' });
          setForm({
            name: profile.name,
            phone: profile.phone,
            location: profile.location,
            profileImage: profile.profileImage,
          });
          updateUser(profile);
        }
      })
      .catch((error) => {
        if (active) {
          setProfileState({
            profile: null,
            loading: false,
            error: getApiErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [retryCount, updateUser]);

  const retryProfile = () => {
    setProfileState((current) => ({ ...current, loading: true, error: '' }));
    setRetryCount((count) => count + 1);
  };

  const changeField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: '' }));
    setNotice('');
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (isSaving) return;
    const errors = validateProfile(form);
    setFieldErrors(errors);
    setNotice('');
    if (Object.keys(errors).length) return;

    setIsSaving(true);
    try {
      const { user, message } = await updateMyProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        location: form.location.trim(),
        profileImage: form.profileImage.trim(),
      });
      updateUser(user);
      setProfileState({ profile: user, loading: false, error: '' });
      setForm({
        name: user.name,
        phone: user.phone,
        location: user.location,
        profileImage: user.profileImage,
      });
      setNoticeType('success');
      setNotice(message);
    } catch (error) {
      setNoticeType('error');
      setNotice(getApiErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="workspace-page settings-page">
      <div className="page-heading workspace-heading">
        <div>
          <span className="eyebrow">Your account, your way</span>
          <h1>Settings</h1>
          <p>Update the profile details supported by your NeedIt account.</p>
        </div>
      </div>

      {profileState.loading ? (
        <LoadingState message="Loading your account..." />
      ) : profileState.error ? (
        <ErrorState message={profileState.error} onRetry={retryProfile} />
      ) : (
        <form className="settings-layout" onSubmit={saveProfile} noValidate>
          <div className="settings-main">
            <section className="settings-card card-surface">
              <div className="settings-section-title">
                <span><UserRound size={17} /></span>
                <div>
                  <h2>Personal information</h2>
                  <p>Your private account details and public neighbour profile.</p>
                </div>
              </div>
              <div className="settings-fields">
                <FormField
                  label="Full name"
                  name="name"
                  value={form.name}
                  onChange={changeField}
                  error={fieldErrors.name}
                  maxLength={100}
                  autoComplete="name"
                  required
                />
                <FormField
                  label="Email address"
                  name="email"
                  type="email"
                  value={profileState.profile.email}
                  readOnly
                  hint="Email changes are not supported by the current account API."
                />
                <FormField
                  label="Phone number"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={changeField}
                  error={fieldErrors.phone}
                  maxLength={32}
                  autoComplete="tel"
                />
                <FormField
                  label="Neighbourhood"
                  name="location"
                  value={form.location}
                  onChange={changeField}
                  error={fieldErrors.location}
                  maxLength={120}
                  autoComplete="address-level2"
                />
                <FormField
                  label="Profile image URL"
                  name="profileImage"
                  type="url"
                  value={form.profileImage}
                  onChange={changeField}
                  error={fieldErrors.profileImage}
                  maxLength={2048}
                  hint="Use an HTTP or HTTPS image URL."
                />
                {form.profileImage && isHttpUrl(form.profileImage) && (
                  <div className="profile-image-preview">
                    <img src={form.profileImage} alt="Profile preview" />
                    <span><Image size={14} /> Profile image preview</span>
                  </div>
                )}
              </div>
              {notice && (
                <p
                  className={`form-notice ${noticeType}`}
                  role={noticeType === 'error' ? 'alert' : 'status'}
                >
                  {notice}
                </p>
              )}
              <div className="settings-save-row">
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <LoaderCircle className="auth-spinner" size={15} />
                  ) : (
                    <Check size={15} />
                  )}
                  {isSaving ? 'Saving...' : 'Save profile'}
                </Button>
              </div>
            </section>
          </div>

          <aside className="settings-aside">
            <div className="settings-aside-card">
              <span className="settings-aside-icon"><LockKeyhole size={19} /></span>
              <h3>Account information</h3>
              <p>
                Member since{' '}
                {profileState.profile.createdAt
                  ? new Intl.DateTimeFormat('en-US', {
                      month: 'long',
                      year: 'numeric',
                      timeZone: 'UTC',
                    }).format(new Date(profileState.profile.createdAt))
                  : 'date unavailable'}.
              </p>
              <p>
                Your email and phone are only shown in your signed-in account. Public profiles do not include them.
              </p>
            </div>
            <div className="settings-aside-card">
              <span className="settings-aside-icon"><MapPin size={19} /></span>
              <h3>Neighbourhood privacy</h3>
              <p>Your neighbourhood can appear on your public profile; exact contact details are not public.</p>
              <Link className="text-link" to="/profile">View my profile</Link>
            </div>
            <div className="settings-aside-card">
              <span className="settings-aside-icon"><LogOut size={19} /></span>
              <h3>Sign out</h3>
              <p>End this session and clear the saved sign-in on this device.</p>
              <Button
                to="/login"
                variant="outline"
                onClick={logout}
              >
                Sign out
              </Button>
            </div>
          </aside>
        </form>
      )}
    </div>
  );
}
