import { Heart, Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <Link className="brand footer-brand" to="/">
          <span className="brand-mark"><Leaf size={19} /></span>
          <span>Need<span>It</span></span>
        </Link>
        <p>Borrow more. Buy less. Bring your neighbourhood closer.</p>
        <small>Made for good neighbours <Heart size={13} fill="currentColor" /></small>
      </div>
    </footer>
  );
}
