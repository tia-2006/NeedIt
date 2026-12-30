import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { categories } from '../data/items.js';
import ItemCard from '../components/ItemCard.jsx';
import { FormField, SelectField } from '../components/FormInputs.jsx';
import { Button } from '../components/Button.jsx';
import { ErrorState, LoadingState } from '../components/AsyncState.jsx';
import { getApiErrorMessage } from '../services/api.js';
import { searchItems } from '../services/itemService.js';

const resultsPerPage = 12;
const categoryOptions = [
  { value: '', label: 'All categories' },
  ...categories.map(({ name }) => ({ value: name, label: name })),
];
const conditionOptions = [
  { value: '', label: 'Any condition' },
  { value: 'New', label: 'New' },
  { value: 'Like New', label: 'Like new' },
  { value: 'Good', label: 'Good' },
  { value: 'Fair', label: 'Fair' },
];

export default function ExplorePage() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [searchResult, setSearchResult] = useState({
    queryKey: '',
    items: [],
    totalItems: 0,
    currentPage: 1,
    totalPages: 0,
    error: '',
  });

  const keyword = params.get('keyword') || '';
  const category = params.get('category') || '';
  const location = params.get('location') || '';
  const minFee = params.get('minFee') || '';
  const maxFee = params.get('maxFee') || '';
  const condition = params.get('condition') || '';
  const availabilityStatus = params.get('availabilityStatus') || 'Available';
  const sort = params.get('sort') || 'newest';
  const rawPage = Number(params.get('page') || 1);
  const page =
    Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const filters = useMemo(
    () => ({
      keyword: keyword.trim() || undefined,
      category: category || undefined,
      location: location.trim() || undefined,
      availabilityStatus,
      condition: condition || undefined,
      minFee: minFee || undefined,
      maxFee: maxFee || undefined,
      sort,
      page,
      limit: resultsPerPage,
    }),
    [
      keyword,
      category,
      location,
      availabilityStatus,
      condition,
      minFee,
      maxFee,
      sort,
      page,
    ]
  );
  const queryKey = JSON.stringify(filters);
  const currentResult =
    searchResult.queryKey === queryKey ? searchResult : null;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const result = await searchItems(filters, {
          signal: controller.signal,
        });
        if (active) {
          setSearchResult({ queryKey, ...result, error: '' });
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setSearchResult({
            queryKey,
            items: [],
            totalItems: 0,
            currentPage: page,
            totalPages: 0,
            error: getApiErrorMessage(error),
          });
        }
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [filters, page, queryKey, retryCount]);

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value !== undefined && String(value).trim()) {
      next.set(key, String(value).trim());
    } else {
      next.delete(key);
    }
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };
  const reset = () => setParams({}, { replace: true });
  const isLoading = !currentResult;
  const error = currentResult?.error || '';
  const items = currentResult?.items || [];
  const totalItems = currentResult?.totalItems || 0;
  const currentPage = currentResult?.currentPage || page;
  const totalPages = currentResult?.totalPages || 0;

  return (
    <div className="page-container explore-page">
      <div className="page-heading explore-heading">
        <div>
          <span className="eyebrow">A little closer to home</span>
          <h1>Explore items</h1>
          <p>Borrow the useful things your neighbours are happy to share.</p>
        </div>
        <div className="results-location">
          <MapPin size={15} /> Available near you <span>·</span>
          <strong>{isLoading ? 'Searching…' : `${totalItems} items`}</strong>
        </div>
      </div>

      <div className="explore-toolbar">
        <label className="toolbar-search">
          <Search size={17} />
          <input
            value={keyword}
            onChange={(event) => update('keyword', event.target.value)}
            placeholder="Search items, tools, or more"
            aria-label="Search items"
          />
        </label>
        <label className="toolbar-location">
          <MapPin size={16} />
          <input
            value={location}
            onChange={(event) => update('location', event.target.value)}
            placeholder="Location"
            aria-label="Filter by location"
          />
        </label>
        <button
          type="button"
          className="button button-outline filter-toggle"
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <SlidersHorizontal size={16} /> Filters <Filter size={14} />
        </button>
        <SelectField
          name="sort"
          label="Sort"
          className="sort-field"
          value={sort}
          onChange={(event) => update('sort', event.target.value)}
          options={[
            { value: 'newest', label: 'Newest first' },
            { value: 'oldest', label: 'Oldest first' },
            { value: 'fee_asc', label: 'Lowest fee' },
            { value: 'fee_desc', label: 'Highest fee' },
          ]}
        />
      </div>

      {filtersOpen && (
        <div className="filter-panel">
          <SelectField
            name="category"
            label="Category"
            value={category}
            onChange={(event) => update('category', event.target.value)}
            options={categoryOptions}
          />
          <SelectField
            name="condition"
            label="Condition"
            value={condition}
            onChange={(event) => update('condition', event.target.value)}
            options={conditionOptions}
          />
          <SelectField
            name="availabilityStatus"
            label="Availability"
            value={availabilityStatus}
            onChange={(event) =>
              update('availabilityStatus', event.target.value)
            }
            options={[
              { value: 'Available', label: 'Available items' },
              { value: 'Unavailable', label: 'Unavailable items' },
            ]}
          />
          <FormField
            name="minFee"
            label="Minimum daily fee"
            type="number"
            min="0"
            step="0.01"
            placeholder="No minimum"
            value={minFee}
            onChange={(event) => update('minFee', event.target.value)}
          />
          <FormField
            name="maxFee"
            label="Maximum daily fee"
            type="number"
            min="0"
            step="0.01"
            placeholder="No maximum"
            value={maxFee}
            onChange={(event) => update('maxFee', event.target.value)}
          />
          <Button type="button" variant="ghost" onClick={reset}>
            <X size={15} /> Clear filters
          </Button>
        </div>
      )}

      <div className="category-pills">
        <button
          type="button"
          className={!category ? 'active' : ''}
          onClick={() => update('category', '')}
        >
          All items
        </button>
        {categories.map((entry) => (
          <button
            type="button"
            className={category === entry.name ? 'active' : ''}
            key={entry.name}
            onClick={() =>
              update('category', category === entry.name ? '' : entry.name)
            }
          >
            {entry.name}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingState message="Searching available items…" />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => setRetryCount((count) => count + 1)}
        />
      ) : items.length ? (
        <>
          <div className="item-grid item-grid-three">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
          {totalPages > 1 && (
            <nav className="search-pagination" aria-label="Search results pages">
              <span>
                Page {currentPage} of {totalPages} · {totalItems} items
              </span>
              <div>
                <button
                  type="button"
                  className="button button-outline"
                  disabled={currentPage <= 1}
                  onClick={() => update('page', currentPage - 1)}
                >
                  <ChevronLeft size={15} /> Previous
                </button>
                <button
                  type="button"
                  className="button button-outline"
                  disabled={currentPage >= totalPages}
                  onClick={() => update('page', currentPage + 1)}
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </nav>
          )}
        </>
      ) : (
        <div className="empty-state">
          <span className="empty-icon"><Search size={22} /></span>
          <h2>No items found just yet</h2>
          <p>Try a different search or clear a filter to see more nearby listings.</p>
          <Button type="button" variant="outline" onClick={reset}>
            Clear all filters
          </Button>
        </div>
      )}
    </div>
  );
}
