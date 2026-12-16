import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ImagePlus, Plus, Snowflake, Upload } from 'lucide-react';
import {
  AccountSafetyBanner,
  CommunityListingCard,
  ListingDetailModal,
} from '../components/marketplace/MarketplaceShared';
import { EmptyState, Modal, SearchBar } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { isPubliclyVisibleListing, isUserRestricted } from '../lib/marketplaceRepo';
import {
  ACCOUNT_SUPPORTED_GAMES,
  defaultExpirationDate,
  readImageFileAsDataUrl,
  sanitizeImageUrl,
  SERVER_REGIONS,
} from '../lib/marketplaceSecurity';
import {
  AccountSaleStatus,
  MarketplaceCurrency,
  MarketplaceListing,
} from '../types/loreverse';

export function AccountMarketplacePage() {
  const {
    currentUserId,
    marketplaceListings,
    marketplaceRestrictions,
    createMarketplaceListing,
    language,
    isSeasonalActive,
    seasonalCampaign,
    t,
  } = useApp();

  const [query, setQuery] = useState('');
  const [gameFilter, setGameFilter] = useState('all');
  const [serverFilter, setServerFilter] = useState('all');
  const [levelRankQuery, setLevelRankQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'lowestPrice'>('newest');

  const [inspectListing, setInspectListing] = useState<MarketplaceListing | null>(null);
  const [inspectMode, setInspectMode] = useState<'view' | 'offer'>('view');

  // Quick Sell Account modal state
  const [sellOpen, setSellOpen] = useState(false);
  const [gameName, setGameName] = useState<string>('Genshin Impact');
  const [customGameName, setCustomGameName] = useState('');
  const [title, setTitle] = useState('');
  const [serverRegion, setServerRegion] = useState<string>('Asia');
  const [accountLevel, setAccountLevel] = useState('');
  const [accountRank, setAccountRank] = useState('');
  const [characterSkinDetails, setCharacterSkinDetails] = useState('');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState<MarketplaceCurrency>('MNT');
  const [saleStatus, setSaleStatus] = useState<AccountSaleStatus>('available');
  const [description, setDescription] = useState('');
  const [contactMethod, setContactMethod] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [imageInput, setImageInput] = useState('');
  const [expiresAt, setExpiresAt] = useState(() => defaultExpirationDate(14));
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const restriction = useMemo(
    () => isUserRestricted(marketplaceRestrictions, currentUserId),
    [marketplaceRestrictions, currentUserId],
  );

  const filteredAccounts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const lr = levelRankQuery.trim().toLowerCase();
    const maxP = maxPrice.trim() ? Number(maxPrice) : null;

    const base = marketplaceListings.filter((item) => {
      if (item.category !== 'account' || !isPubliclyVisibleListing(item)) return false;

      if (gameFilter !== 'all') {
        if (gameFilter === 'Other') {
          const standardSet = new Set<string>(
            ACCOUNT_SUPPORTED_GAMES.filter((g) => g !== 'Other'),
          );
          if (standardSet.has(item.gameName)) return false;
        } else if (item.gameName.toLowerCase() !== gameFilter.toLowerCase()) {
          return false;
        }
      }

      if (serverFilter !== 'all') {
        if ((item.serverRegion || '').toLowerCase() !== serverFilter.toLowerCase()) {
          return false;
        }
      }

      if (maxP !== null && Number.isFinite(maxP) && item.price > maxP) {
        return false;
      }

      if (lr) {
        const hay = `${item.accountLevel || ''} ${item.accountRank || ''}`.toLowerCase();
        if (!hay.includes(lr)) return false;
      }

      if (q) {
        const hay = `${item.title} ${item.gameName} ${item.description} ${item.characterSkinDetails || ''} ${item.sellerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    if (sortBy === 'lowestPrice') {
      return [...base].sort((a, b) => a.price - b.price);
    }
    return [...base].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [marketplaceListings, query, gameFilter, serverFilter, levelRankQuery, maxPrice, sortBy]);

  const handleAddImageUrl = () => {
    setFormError(null);
    const safe = sanitizeImageUrl(imageInput);
    if (!safe) {
      setFormError(
        language === 'mn'
          ? 'Зөвхөн хүчинтэй http/https зургийн холбоос оруулна уу.'
          : 'Enter a valid http/https image URL.',
      );
      return;
    }
    if (imageUrls.length >= 6) return;
    setImageUrls((prev) => [...prev, safe]);
    setImageInput('');
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setFormError(null);
    const next = [...imageUrls];
    for (const f of files) {
      if (next.length >= 6) break;
      try {
        next.push(await readImageFileAsDataUrl(f, language));
      } catch (err) {
        setFormError(err instanceof Error ? err.message : 'Upload failed');
        break;
      }
    }
    setImageUrls(next);
    e.target.value = '';
  };

  const handleCreateAccountListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const resolvedGame =
      gameName === 'Other' ? customGameName.trim() || 'Other Game' : gameName;

    const res = await createMarketplaceListing({
      category: 'account',
      title,
      description,
      gameName: resolvedGame,
      price: Number(price),
      currency,
      imageUrls,
      contactMethod,
      expiresAt,
      serverRegion,
      accountLevel,
      accountRank,
      characterSkinDetails,
      saleStatus,
    });

    if (!res.ok) {
      setFormError(res.error || 'Failed to publish account listing.');
      return;
    }

    setSellOpen(false);
    setTitle('');
    setAccountLevel('');
    setAccountRank('');
    setCharacterSkinDetails('');
    setPrice('');
    setDescription('');
    setContactMethod('');
    setImageUrls([]);
    setFormSuccess(t.marketSystem.listingCreatedNotice);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {t.marketSystem.accountMarketTitle}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t.marketSystem.accountMarketSubtitle}
          </p>
        </div>

        <button
          type="button"
          disabled={Boolean(restriction)}
          onClick={() => {
            setFormError(null);
            setSellOpen(true);
          }}
          className="inline-flex min-h-[42px] items-center gap-1.5 self-start rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap shrink-0 sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.marketSystem.sellAccountBtn}</span>
        </button>
      </div>

      <AccountSafetyBanner />

      {isSeasonalActive && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--winter-gold-border)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          <Snowflake className="h-4 w-4 shrink-0 text-[var(--winter-gold)]" aria-hidden="true" />
          <span>
            <strong className="text-[var(--text-primary)]">{t.seasonal.badgeLabel}:</strong>{' '}
            {seasonalCampaign.eventTitle[language]}
          </span>
        </div>
      )}

      {formSuccess && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-xs font-medium text-[var(--status-success)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formSuccess}</span>
        </div>
      )}

      {/* Filters */}
      <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder={t.marketSystem.searchPlaceholder}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.filterGame}
            </label>
            <select
              value={gameFilter}
              onChange={(e) => setGameFilter(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)]"
            >
              <option value="all">{t.marketSystem.allGames}</option>
              {ACCOUNT_SUPPORTED_GAMES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.filterServer}
            </label>
            <select
              value={serverFilter}
              onChange={(e) => setServerFilter(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)]"
            >
              <option value="all">{t.marketSystem.allServers}</option>
              {SERVER_REGIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.filterLevelRank}
            </label>
            <input
              type="text"
              value={levelRankQuery}
              onChange={(e) => setLevelRankQuery(e.target.value)}
              placeholder="AR 60, Mythic..."
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.filterMaxPrice}
            </label>
            <input
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="500000"
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.sortLabel}
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'lowestPrice')}
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)]"
            >
              <option value="newest">{t.marketSystem.sortNewest}</option>
              <option value="lowestPrice">{t.marketSystem.sortLowestPrice}</option>
            </select>
          </div>
        </div>
      </div>

      {filteredAccounts.length === 0 ? (
        <EmptyState
          title={t.marketSystem.noListingsTitle}
          description={t.marketSystem.noListingsDesc}
          actionLabel={t.controls.resetFilters}
          onAction={() => {
            setQuery('');
            setGameFilter('all');
            setServerFilter('all');
            setLevelRankQuery('');
            setMaxPrice('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAccounts.map((acc) => (
            <CommunityListingCard
              key={acc.id}
              listing={acc}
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

      <ListingDetailModal
        listing={inspectListing}
        initialMode={inspectMode}
        onClose={() => setInspectListing(null)}
      />

      {/* Sell Game Account Modal */}
      <Modal
        open={sellOpen}
        onClose={() => setSellOpen(false)}
        title={t.marketSystem.sellAccountBtn}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={(e) => void handleCreateAccountListing(e)} className="space-y-4">
          <AccountSafetyBanner />

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 text-xs text-[var(--accent-primary)]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.gameLabel}
              </label>
              <select
                value={gameName}
                onChange={(e) => setGameName(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              >
                {ACCOUNT_SUPPORTED_GAMES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            {gameName === 'Other' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  {t.marketSystem.gamePlaceholder}
                </label>
                <input
                  type="text"
                  required
                  value={customGameName}
                  onChange={(e) => setCustomGameName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
            )}
            <div className={gameName === 'Other' ? 'sm:col-span-2' : ''}>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.serverRegionLabel}
              </label>
              <select
                value={serverRegion}
                onChange={(e) => setServerRegion(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              >
                {SERVER_REGIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.titleLabel}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.marketSystem.titlePlaceholder}
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.accountLevelLabel}
              </label>
              <input
                type="text"
                required
                value={accountLevel}
                onChange={(e) => setAccountLevel(e.target.value)}
                placeholder="AR 60 / Lv. 75"
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.accountRankLabel}
              </label>
              <input
                type="text"
                value={accountRank}
                onChange={(e) => setAccountRank(e.target.value)}
                placeholder="Conqueror / Mythic"
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.saleStatusLabel}
              </label>
              <select
                value={saleStatus}
                onChange={(e) => setSaleStatus(e.target.value as AccountSaleStatus)}
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              >
                {(['available', 'reserved', 'sold'] as const).map((st) => (
                  <option key={st} value={st}>
                    {t.marketSystem.saleStatuses[st]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.characterSkinLabel}
            </label>
            <textarea
              rows={2}
              value={characterSkinDetails}
              onChange={(e) => setCharacterSkinDetails(e.target.value)}
              placeholder={t.marketSystem.characterSkinPlaceholder}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.descriptionLabel}
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.marketSystem.descriptionPlaceholder}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.priceLabel}
              </label>
              <input
                type="number"
                min={0}
                step="any"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.currencyLabel}
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as MarketplaceCurrency)}
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="MNT">MNT (₮)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.expiresAtLabel}
              </label>
              <input
                type="date"
                required
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.contactLabel}
            </label>
            <input
              type="text"
              required
              value={contactMethod}
              onChange={(e) => setContactMethod(e.target.value)}
              placeholder={t.marketSystem.contactPlaceholder}
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.imagesLabel} ({imageUrls.length}/6)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                value={imageInput}
                onChange={(e) => setImageInput(e.target.value)}
                placeholder={t.marketSystem.imageUrlPlaceholder}
                className="h-10 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="inline-flex h-10 items-center justify-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)]"
              >
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.marketSystem.addImageUrlBtn}</span>
              </button>
              <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)]">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.marketSystem.uploadImagesBtn}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={(e) => void handleUploadFiles(e)}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSellOpen(false)}
              className="min-h-[40px] rounded-lg border border-[var(--border-hairline)] px-4 text-xs font-semibold text-[var(--text-secondary)]"
            >
              {t.controls.cancel}
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-[var(--accent-primary)] px-5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              {t.marketSystem.submitCreateListing}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
