import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { currentUser as sampleUser } from '../data/items.js';
import { readStorage, writeStorage } from './storage.js';
import { MarketplaceContext } from './marketplaceContext.js';
import { useAuth } from './useAuth.js';
import { getApiErrorMessage } from './api.js';
import { getAvailableItems, getMyItems } from './itemService.js';

const emptyItems = [];

export function MarketplaceProvider({ children }) {
  const { user: authenticatedUser } = useAuth();
  const { pathname } = useLocation();
  const currentUser = useMemo(() => {
    if (!authenticatedUser) {
      return sampleUser;
    }
    const name = authenticatedUser.name || 'NeedIt neighbour';
    const initials = name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    return {
      ...authenticatedUser,
      id: authenticatedUser.id || authenticatedUser._id,
      name,
      initials,
      location: authenticatedUser.location || 'Neighbourhood not set',
      rating: Number.isFinite(authenticatedUser.rating) ? authenticatedUser.rating : 0,
      completedBorrowings: Number.isFinite(authenticatedUser.completedBorrowings)
        ? authenticatedUser.completedBorrowings
        : 0,
    };
  }, [authenticatedUser]);
  const [itemState, setItemState] = useState({
    pathname: null,
    items: [],
    loading: true,
    error: '',
  });
  const itemListingRoute =
    pathname === '/' || pathname === '/dashboard' || pathname === '/profile';
  const items = itemState.pathname === pathname ? itemState.items : emptyItems;
  const itemsLoading =
    itemListingRoute &&
    (itemState.pathname !== pathname || itemState.loading);
  const itemsError = itemState.pathname === pathname ? itemState.error : '';
  const [favorites, setFavorites] = useState(() =>
    readStorage('needit-favorites', ['item-projector'])
  );

  useEffect(() => writeStorage('needit-favorites', favorites), [favorites]);

  const refreshItems = useCallback(async () => {
    const requestPath =
      pathname === '/dashboard' || pathname === '/profile'
        ? pathname
        : '/';
    setItemState({
      pathname: requestPath,
      items: [],
      loading: true,
      error: '',
    });
    try {
      setItemState({
        pathname: requestPath,
        items:
          requestPath === '/'
            ? await getAvailableItems()
            : await getMyItems(),
        loading: false,
        error: '',
      });
    } catch (error) {
      setItemState({
        pathname: requestPath,
        items: [],
        loading: false,
        error: getApiErrorMessage(error),
      });
    }
  }, [pathname]);

  useEffect(() => {
    if (!itemListingRoute) return undefined;
    let active = true;
    const request =
      pathname === '/' ? getAvailableItems() : getMyItems();
    request
      .then((loadedItems) => {
        if (active) {
          setItemState({
            pathname,
            items: loadedItems,
            loading: false,
            error: '',
          });
        }
      })
      .catch((error) => {
        if (active) {
          setItemState({
            pathname,
            items: [],
            loading: false,
            error: getApiErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [itemListingRoute, pathname]);

  const value = useMemo(
    () => ({
      items,
      itemsLoading,
      itemsError,
      refreshItems,
      favorites,
      currentUser,
      toggleFavorite(id) {
        setFavorites((current) =>
          current.includes(id)
            ? current.filter((favorite) => favorite !== id)
            : [...current, id]
        );
      },
    }),
    [
      items,
      itemsLoading,
      itemsError,
      refreshItems,
      favorites,
      currentUser,
    ]
  );

  return (
    <MarketplaceContext.Provider value={value}>
      {children}
    </MarketplaceContext.Provider>
  );
}
