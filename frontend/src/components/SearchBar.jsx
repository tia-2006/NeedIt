import { useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function SearchBar({ initialValue = '', compact = false }) {
  const [keyword, setKeyword] = useState(initialValue);
  const [location, setLocation] = useState('');
  const navigate = useNavigate();

  const submit = (event) => {
    event.preventDefault();
    const query = new URLSearchParams();
    if (keyword.trim()) query.set('keyword', keyword.trim());
    if (!compact && location.trim()) query.set('location', location.trim());
    navigate(`/explore${query.size ? `?${query}` : ''}`);
  };

  return (
    <form className={`search-bar ${compact ? 'search-bar-compact' : ''}`} onSubmit={submit}>
      <label className="search-input-wrap">
        <Search size={18} />
        <input
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="What are you looking to borrow?"
          aria-label="Search items"
        />
      </label>
      {!compact && (
        <label className="search-location-wrap">
          <MapPin size={17} />
          <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Location" aria-label="Location" />
        </label>
      )}
      <button className="button button-primary search-submit" type="submit">
        <Search size={16} />
        <span>Search</span>
      </button>
    </form>
  );
}
