import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ClipboardList,
  KeyRound,
  Minus,
  Plus,
  PlusCircle,
  RefreshCw,
  ShoppingBag,
  Snowflake,
} from 'lucide-react';
import { ProductCard } from '../components/cards/DomainCards';
import {
  CommunityListingCard,
  ListingDetailModal,
} from '../components/marketplace/MarketplaceShared';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  SearchBar,
  Tabs,
} from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import {
  isPubliclyVisibleListing,
  isPubliclyVisibleRequest,
} from '../lib/marketplaceRepo';
import { formatMarketplacePrice } from '../lib/marketplaceSecurity';
import {
  MarketplaceItem,
  MarketplaceListing,
  MarketplaceListingCategory,
} from '../types/loreverse';

export function MarketplacePage() {
  const {
    marketplace,
    cart,
    addToCart,
    updateCartQty,
    clearCart,
    marketplaceListings,
    marketplaceRequests,
    marketplaceLoading,
    marketplaceError,
    refreshMarketplace,
    setPage,
    language,
    isSeasonalActive,
    seasonalCampaign,
    t,
  } = useApp();

  const [category, setCategory] = useState('all');
  const [listingType, setListingType] = useState<'all' | MarketplaceListingCategory>('all');
  const [query, setQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [inspectItem, setInspectItem] = useState<MarketplaceItem | null>(null);
  const [inspectListing, setInspectListing] = useState<MarketplaceListing | null>(null);
  const [inspectMode, setInspectMode] = useState<'view' | 'offer'>('view');

  const publicListings = useMemo(
    () => marketplaceListings.filter(isPubliclyVisibleListing),
    [marketplaceListings],
  );

  const filteredListings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publicListings.filter((item) => {
      const matchesType = listingType === 'all' || item.category === listingType;
      const matchesQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.gameName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.sellerName.toLowerCase().includes(q);
      return matchesType && matchesQ;
    });
  }, [publicListings, listingType, query]);

  const featuredListings = useMemo(
    () => filteredListings.filter((item) => item.isFeatured),
    [filteredListings],
  );

  const accountPreviewListings = useMemo(
    () =>
      publicListings
        .filter((item) => {
          if (item.category !== 'account') return false;
          const q = query.trim().toLowerCase();
          if (!q) return true;
          return (
            item.title.toLowerCase().includes(q) ||
            item.gameName.toLowerCase().includes(q) ||
            (item.characterSkinDetails || '').toLowerCase().includes(q)
          );
        })
        .slice(0, 3),
    [publicListings, query],
  );

  const publicRequests = useMemo(() => {
    const q = query.trim().toLowerCase();
    return marketplaceRequests
      .filter((req) => {
        if (!isPubliclyVisibleRequest(req)) return false;
        if (!q) return true;
        return (
          req.title.toLowerCase().includes(q) ||
          req.gameName.toLowerCase().includes(q) ||
          req.description.toLowerCase().includes(q) ||
          req.requesterName.toLowerCase().includes(q)
        );
      })
      .slice(0, 3);
  }, [marketplaceRequests, query]);

  const filteredGear = useMemo(() => {
    const q = query.trim().toLowerCase();
    return marketplace.filter((item) => {
      const matchesCat = category === 'all' || item.category === category;
      const matchesQ =
        !q ||
        item.name[language].toLowerCase().includes(q) ||
        item.description[language].toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [marketplace, category, query, language]);

  const totalCount = cart.reduce((acc, c) => acc + c.qty, 0);
  const totalUsd = cart.reduce((acc, c) => {
    const prod = marketplace.find((m) => m.id === c.itemId);
    return acc + (prod ? prod.priceUsd * c.qty : 0);
  }, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {t.marketplace.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.marketplace.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPage('post-listing')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>{t.nav.postListing}</span>
          </button>

          <button
            type="button"
            onClick={() => setPage('marketplace-requests')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap shrink-0"
          >
            <ClipboardList className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>{t.nav.marketplaceRequests}</span>
          </button>

          <button
            type="button"
            onClick={() => setPage('account-marketplace')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap shrink-0"
          >
            <KeyRound className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>{t.nav.accountMarketplace}</span>
          </button>

          <button
            type="button"
            onClick={() => void refreshMarketplace()}
            aria-label={t.states.retry}
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)] shrink-0"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>{t.controls.cart}</span>
            <span className="font-mono-num text-[var(--accent-primary)]">({totalCount})</span>
          </button>
        </div>
      </div>

      {isSeasonalActive && (
        <div className="flex flex-col gap-2 rounded-xl border border-[var(--winter-gold-border)] bg-[var(--bg-surface)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs">
            <Snowflake className="h-4 w-4 shrink-0 text-[var(--winter-gold)]" aria-hidden="true" />
            <span className="font-semibold text-[var(--text-primary)]">
              {t.seasonal.marketplaceTitle}:
            </span>
            <span className="text-[var(--text-secondary)]">
              {seasonalCampaign.marketplaceCategoryHighlight === 'all'
                ? t.marketSystem.allTypes
                : t.marketSystem.categories[seasonalCampaign.marketplaceCategoryHighlight]}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setListingType(seasonalCampaign.marketplaceCategoryHighlight)}
            className="self-start text-xs font-semibold text-[var(--accent-primary)] hover:underline sm:self-auto whitespace-nowrap"
          >
            {t.seasonal.marketplaceCta}
          </button>
        </div>
      )}

      <SearchBar
        value={query}
        onChange={setQuery}
        placeholder={t.marketSystem.searchPlaceholder}
      />

      <Tabs
        activeId={listingType}
        onChange={(id) => setListingType(id as 'all' | MarketplaceListingCategory)}
        items={[
          { id: 'all', label: t.marketSystem.allTypes, count: publicListings.length },
          {
            id: 'item',
            label: t.marketSystem.categories.item,
            count: publicListings.filter((l) => l.category === 'item').length,
          },
          {
            id: 'currency',
            label: t.marketSystem.categories.currency,
            count: publicListings.filter((l) => l.category === 'currency').length,
          },
          {
            id: 'service',
            label: t.marketSystem.categories.service,
            count: publicListings.filter((l) => l.category === 'service').length,
          },
          {
            id: 'account',
            label: t.marketSystem.categories.account,
            count: publicListings.filter((l) => l.category === 'account').length,
          },
          {
            id: 'other',
            label: t.marketSystem.categories.other,
            count: publicListings.filter((l) => l.category === 'other').length,
          },
        ]}
      />

      {marketplaceLoading ? (
        <LoadingState />
      ) : marketplaceError ? (
        <ErrorState onRetry={() => void refreshMarketplace()} />
      ) : (
        <>
          {/* Featured Community Listings */}
          {featuredListings.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {t.marketSystem.hubFeaturedTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setPage('post-listing')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0"
                >
                  <span>{t.nav.postListing}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {featuredListings.slice(0, 3).map((item) => (
                  <CommunityListingCard
                    key={item.id}
                    listing={item}
                    onInspect={(l) => {
                      setInspectMode('view');
                      setInspectListing(l);
                    }}
                    onExpressInterest={(l) => {
                      setInspectMode('offer');
                      setInspectListing(l);
                    }}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Latest Community Listings */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {t.marketSystem.hubNewTitle}
              </h2>
              <span className="font-mono-num text-xs text-[var(--text-muted)]">
                {filteredListings.length}
              </span>
            </div>

            {filteredListings.length === 0 ? (
              <EmptyState
                title={t.marketSystem.noListingsTitle}
                description={t.marketSystem.noListingsDesc}
                actionLabel={t.controls.resetFilters}
                onAction={() => {
                  setListingType('all');
                  setQuery('');
                }}
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredListings.map((item) => (
                  <CommunityListingCard
                    key={item.id}
                    listing={item}
                    onInspect={(l) => {
                      setInspectMode('view');
                      setInspectListing(l);
                    }}
                    onExpressInterest={(l) => {
                      setInspectMode('offer');
                      setInspectListing(l);
                    }}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Game Accounts for Sale Preview */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {t.marketSystem.hubAccountsTitle}
              </h2>
              <button
                type="button"
                onClick={() => setPage('account-marketplace')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0"
              >
                <span>{t.controls.viewAll}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            {accountPreviewListings.length === 0 ? (
              <EmptyState
                title={t.marketSystem.noListingsTitle}
                description={t.marketSystem.noListingsDesc}
                actionLabel={t.nav.accountMarketplace}
                onAction={() => setPage('account-marketplace')}
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {accountPreviewListings.map((item) => (
                  <CommunityListingCard
                    key={item.id}
                    listing={item}
                    onInspect={(l) => {
                      setInspectMode('view');
                      setInspectListing(l);
                    }}
                    onExpressInterest={(l) => {
                      setInspectMode('offer');
                      setInspectListing(l);
                    }}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Player Requests Preview */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {t.marketSystem.hubRequestsTitle}
              </h2>
              <button
                type="button"
                onClick={() => setPage('marketplace-requests')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0"
              >
                <span>{t.controls.viewAll}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {publicRequests.length === 0 ? (
              <EmptyState
                title={t.marketSystem.noRequestsTitle}
                description={t.marketSystem.noRequestsDesc}
                actionLabel={t.nav.marketplaceRequests}
                onAction={() => setPage('marketplace-requests')}
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {publicRequests.map((req) => (
                  <article
                    key={req.id}
                    className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                        <span className="truncate">
                          {req.gameName} · {t.marketSystem.requestCategories[req.category]}
                        </span>
                        <span className="font-mono-num shrink-0">
                          {req.expiresAt.slice(0, 10)}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-[var(--text-primary)] line-clamp-2">
                        {req.title}
                      </h3>
                      <p className="text-sm text-[var(--text-secondary)] line-clamp-2">
                        {req.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                      <span className="font-mono-num text-xs font-semibold text-[var(--accent-primary)]">
                        {formatMarketplacePrice(req.budgetMin, req.currency)} –{' '}
                        {formatMarketplacePrice(req.budgetMax, req.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPage('marketplace-requests')}
                        className="min-h-[34px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap shrink-0"
                      >
                        {t.marketSystem.sendOfferBtn}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Existing LOREVERSE Gear & Digital Packs Catalog */}
      <section className="space-y-4 border-t border-[var(--border-hairline)] pt-6">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          {t.marketSystem.hubGearTitle}
        </h2>

        <Tabs
          activeId={category}
          onChange={setCategory}
          items={[
            { id: 'all', label: t.marketplace.allCategories, count: marketplace.length },
            { id: 'Hardware', label: 'Hardware' },
            { id: 'Digital', label: 'Digital' },
            { id: 'Collectibles', label: 'Collectibles' },
          ]}
        />

        {filteredGear.length === 0 ? (
          <EmptyState
            actionLabel={t.controls.resetFilters}
            onAction={() => {
              setCategory('all');
              setQuery('');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredGear.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                onAdd={addToCart}
                onInspect={setInspectItem}
              />
            ))}
          </div>
        )}
      </section>

      {/* Community Listing Detail / Offer / Report Modal */}
      <ListingDetailModal
        listing={inspectListing}
        initialMode={inspectMode}
        onClose={() => setInspectListing(null)}
      />

      {/* Inspect Product Modal */}
      <Modal
        open={Boolean(inspectItem)}
        onClose={() => setInspectItem(null)}
        title={inspectItem ? inspectItem.name[language] : ''}
      >
        {inspectItem && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                {inspectItem.category} · {inspectItem.seller}
              </span>
              <span className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                ${inspectItem.priceUsd.toFixed(2)}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              {inspectItem.description[language]}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  addToCart(inspectItem.id);
                  setInspectItem(null);
                  setCartOpen(true);
                }}
                className="min-h-[40px] rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                {t.controls.addToCart}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Cart Preview Modal */}
      <Modal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title={`${t.controls.cart} (${totalCount})`}
      >
        {cart.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="space-y-4">
            <div className="divide-y divide-[var(--border-hairline)]">
              {cart.map((c) => {
                const prod = marketplace.find((m) => m.id === c.itemId);
                if (!prod) return null;
                return (
                  <div key={c.itemId} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {prod.name[language]}
                      </p>
                      <p className="font-mono-num text-xs text-[var(--text-secondary)]">
                        ${prod.priceUsd.toFixed(2)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateCartQty(c.itemId, -1)}
                        aria-label="Decrease quantity"
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="font-mono-num w-6 text-center text-xs font-semibold">
                        {c.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(c.itemId, 1)}
                        aria-label="Increase quantity"
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-3">
              <span className="text-sm font-medium text-[var(--text-secondary)]">
                {t.marketplace.total}
              </span>
              <span className="font-mono-num text-lg font-bold text-[var(--text-primary)]">
                ${totalUsd.toFixed(2)}
              </span>
            </div>

            <p className="text-xs text-[var(--text-muted)]">{t.marketplace.checkoutNote}</p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={clearCart}
                className="min-h-[40px] rounded-lg border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)]"
              >
                {t.controls.clear}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

