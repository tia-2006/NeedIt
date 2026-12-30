import { useState } from 'react';
import { ArrowLeft, ArrowRight, BadgeCheck, Eye, EyeOff, Leaf, LoaderCircle, Mail, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormInputs.jsx';
import { getApiErrorMessage } from '../services/api.js';
import { useAuth } from '../services/useAuth.js';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState(location.state?.message || '');
  const [noticeType, setNoticeType] = useState(location.state?.message ? 'success' : 'error');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get('email') || '').trim().toLowerCase();
    const password = String(formData.get('password') || '');
    setNotice('');
    if (isRegister) {
      const confirmPassword = String(formData.get('confirmPassword') || '');
      if (password !== confirmPassword) {
        setNoticeType('error');
        setNotice('Passwords do not match.');
        return;
      }
      if (password.length < 8) {
        setNoticeType('error');
        setNotice('Use at least 8 characters for your password.');
        return;
      }
    }
    setIsSubmitting(true);
    try {
      if (isRegister) {
        await register({
          name: String(formData.get('name') || '').trim(),
          email,
          password,
          phone: String(formData.get('phone') || '').trim(),
          location: String(formData.get('location') || '').trim(),
        });
        navigate('/login', {
          replace: true,
          state: {
            email,
            message: 'Your account was created. Sign in to continue.',
          },
        });
        return;
      }
      await login({ email, password });
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (error) {
      setNoticeType('error');
      setNotice(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-panel">
        <Link to="/" className="back-link"><ArrowLeft size={15} /> Back to NeedIt</Link>
        <Link className="brand auth-brand" to="/"><span className="brand-mark"><Leaf size={21} /></span><span>Need<span>It</span></span></Link>
        <span className="eyebrow">{isRegister ? 'A little more sharing, a little less buying' : 'Good to see you again'}</span>
        <h1>{isRegister ? 'Join your neighbourhood.' : 'Welcome back.'}</h1>
        <p className="auth-intro">{isRegister ? 'Create your free account and start borrowing the good stuff nearby.' : 'Sign in to pick up where you left off with your community.'}</p>
        <form className="auth-form" onSubmit={submit}>
          {isRegister && <FormField label="Your name" name="name" placeholder="e.g. Tia Morgan" autoComplete="name" required />}
          <FormField label="Email address" name="email" type="email" placeholder="you@example.com" autoComplete="email" defaultValue={location.state?.email || ''} required />
          <label className="form-field password-field" htmlFor="password">
            <span className="field-label">Password</span>
            <span className="password-input"><input id="password" name="password" type={showPassword ? 'text' : 'password'} placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'} autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={isRegister ? 8 : undefined} required /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>
          </label>
          {isRegister && <>
            <label className="form-field password-field" htmlFor="confirmPassword">
              <span className="field-label">Confirm password</span>
              <span className="password-input"><input id="confirmPassword" name="confirmPassword" type={showPassword ? 'text' : 'password'} placeholder="Re-enter your password" autoComplete="new-password" required /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>
            </label>
            <FormField label="Phone number (optional)" name="phone" type="tel" placeholder="e.g. (206) 555-0142" autoComplete="tel" />
            <FormField label="Neighbourhood (optional)" name="location" placeholder="e.g. Capitol Hill" autoComplete="address-level2" />
          </>}
          {!isRegister && <div className="auth-between"><label><input type="checkbox" /> Remember me</label><button type="button" onClick={() => setNotice('Password reset isn’t connected in this frontend demo.')}>Forgot password?</button></div>}
          {notice && <p className={`form-notice ${noticeType}`} role="status">{notice}</p>}
          <Button type="submit" className="auth-submit" disabled={isSubmitting}>{isSubmitting ? <><LoaderCircle className="auth-spinner" size={16} /> {isRegister ? 'Creating account…' : 'Signing in…'}</> : <>{isRegister ? 'Create your account' : 'Sign in'} <ArrowRight size={16} /></>}</Button>
        </form>
        <div className="auth-switch">{isRegister ? 'Already part of the neighbourhood?' : 'New to NeedIt?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></div>
        <div className="auth-trust"><ShieldCheck size={16} /><span>Your personal details are only shared when you choose to share them.</span><BadgeCheck size={15} /></div>
      </div>
      <aside className="auth-aside">
        <div className="auth-aside-leaf"><Leaf size={26} /></div>
        <span className="eyebrow">Good neighbours make good things happen</span>
        <h2>Borrow what you need.<br />Share what you have.</h2>
        <p>Tools, tents, projectors, and the little things that make life easier—right around the corner.</p>
        <div className="auth-aside-note"><span className="avatar">N</span><div><strong>Sharing feels good.</strong><small>Thousands of useful things, already borrowed nearby.</small></div><Mail size={18} /></div>
      </aside>
    </div>
  );
}
