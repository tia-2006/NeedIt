import { ArrowRight, ArrowUpRight, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { categories } from '../data/items.js';
import { useMarketplace } from '../services/useMarketplace.js';
import heroIllustration from '../assets/neighbor-share.svg';
import { Button as ActionButton } from '../components/Button.jsx';
import CategoryCard from '../components/CategoryCard.jsx';
import ItemCard from '../components/ItemCard.jsx';
import SearchBar from '../components/SearchBar.jsx';
import { ErrorState, LoadingState } from '../components/AsyncState.jsx';

export default function HomePage() {
  const { items, itemsLoading, itemsError, refreshItems } = useMarketplace();

  return (
    <div className="home-page">
      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14} /> Your neighbourhood, shared</div>
          <h1>Need<span>It</span></h1>
          <h2>Borrow Before Buying</h2>
          <p>
            A neighbourhood platform to lend and borrow useful things nearby.
            Find what you need, share what you have, and make more room for good.
          </p>
          <div className="hero-actions">
            <ActionButton to="/explore"><MapPin size={16} /> Browse Items</ActionButton>
            <ActionButton to="/add-item" variant="outline">＋ <span>List an Item</span></ActionButton>
          </div>
          <div className="hero-trust"><ShieldCheck size={15} /> Neighbours helping neighbours, one borrow at a time.</div>
        </div>
        <div className="hero-art">
          <div className="hero-art-glow" />
          <img src={heroIllustration} alt="Two neighbours sharing a useful tool" />
          <div className="hero-note">
            <span className="hero-note-icon"><Sparkles size={16} /></span>
            <span><strong>Good things go further</strong><small>when we share them.</small></span>
          </div>
          <div className="hero-map-pin"><MapPin size={18} fill="currentColor" /></div>
        </div>
      </section>

      <section className="home-search-section" aria-label="Find something nearby">
        <SearchBar />
      </section>

      <section className="content-section category-section">
        <div className="section-heading">
          <div><span className="eyebrow">Find your next borrow</span><h2>Popular categories</h2></div>
          <Link className="text-link" to="/explore">View all <ArrowUpRight size={16} /></Link>
        </div>
        <div className="category-grid">
          {categories.map((category) => <CategoryCard key={category.name} category={category} />)}
        </div>
      </section>

      <section className="content-section nearby-section">
        <div className="section-heading">
          <div><span className="eyebrow">Good finds, close by</span><h2>Nearby items</h2></div>
          <Link className="text-link" to="/explore">Explore everything <ArrowRight size={16} /></Link>
        </div>
        {itemsLoading ? (
          <LoadingState message="Finding available items nearby…" />
        ) : itemsError ? (
          <ErrorState message={itemsError} onRetry={refreshItems} />
        ) : items.length ? (
          <div className="item-grid item-grid-four">
            {items.slice(0, 4).map((item) => <ItemCard key={item.id} item={item} />)}
          </div>
        ) : (
          <div className="empty-state nearby-empty-state">
            <h3>No available items nearby yet</h3>
            <p>Check back soon or be the first neighbour to list something useful.</p>
            <ActionButton to="/add-item" variant="outline">List an item</ActionButton>
          </div>
        )}
      </section>

      <section className="neighbor-promo">
        <div className="promo-icon"><Sparkles size={21} /></div>
        <div>
          <span className="eyebrow">The best things are shared</span>
          <h2>Have something gathering dust?</h2>
          <p>Let a neighbour put it to good use. List it in just a few minutes.</p>
        </div>
        <ActionButton to="/add-item" variant="light">List an item <ArrowRight size={16} /></ActionButton>
      </section>
    </div>
  );
}
