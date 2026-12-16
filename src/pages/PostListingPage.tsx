import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { AccountSafetyBanner } from '../components/marketplace/MarketplaceShared';
import { MediaVisual } from '../components/ui/MediaVisual';
import { EmptyState, Tabs } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { isUserRestricted } from '../lib/marketplaceRepo';
import {
  ACCOUNT_SUPPORTED_GAMES,
  defaultExpirationDate,
  formatMarketplacePrice,
  readImageFileAsDataUrl,
  sanitizeImageUrl,
  SERVER_REGIONS,
} from '../lib/marketplaceSecurity';
import {
  AccountSaleStatus,
  MarketplaceCurrency,
  MarketplaceListingCategory,
} from '../types/loreverse';

const LISTING_CATEGORIES: MarketplaceListingCategory[] = [
  'item',
  'currency',
  'service',
  'account',
  'other',
];

export function PostListingPage() {
  const {
    currentUserId,
    marketplaceListings,
    marketplaceOffers,
    marketplaceRestrictions,
    editingListingId,
    setEditingListingId,
    createMarketplaceListing,
    updateMarketplaceListing,
    toggleMarketplaceListingActive,
    deleteMarketplaceListing,
    respondToMarketplaceOffer,
    language,
    t,
  } = useApp();

  const [tab, setTab] = useState<'form' | 'mine'>('form');
  const [category, setCategory] = useState<MarketplaceListingCategory>('item');
  const [title, setTitle] = useState('');
  const [gameName, setGameName] = useState('Genshin Impact');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState<MarketplaceCurrency>('MNT');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [imageInput, setImageInput] = useState('');
  const [contactMethod, setContactMethod] = useState('');
  const [location, setLocation] = useState('');
  const [expiresAt, setExpiresAt] = useState(() => defaultExpirationDate(14));

  // Optional Account fields when category === 'account'
  const [serverRegion, setServerRegion] = useState('Asia');
  const [accountLevel, setAccountLevel] = useState('');
  const [accountRank, setAccountRank] = useState('');
  const [characterSkinDetails, setCharacterSkinDetails] = useState('');
  const [saleStatus, setSaleStatus] = useState<AccountSaleStatus>('available');

  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const restriction = useMemo(
    () => isUserRestricted(marketplaceRestrictions, currentUserId),
    [marketplaceRestrictions, currentUserId],
  );

  const myListings = useMemo(
    () => marketplaceListings.filter((l) => l.sellerId === currentUserId),
    [marketplaceListings, currentUserId],
  );

  const editingTarget = useMemo(
    () => (editingListingId ? myListings.find((l) => l.id === editingListingId) ?? null : null),
    [editingListingId, myListings],
  );

  useEffect(() => {
    if (editingTarget) {
      setTab('form');
      setCategory(editingTarget.category);
      setTitle(editingTarget.title);
      setGameName(editingTarget.gameName);
      setDescription(editingTarget.description);
      setPrice(String(editingTarget.price));
      setCurrency(editingTarget.currency);
      setImageUrls(editingTarget.images.map((im) => im.url));
      setContactMethod(editingTarget.contactMethod);
      setLocation(editingTarget.location || '');
      setExpiresAt(editingTarget.expiresAt.slice(0, 10));
      setServerRegion(editingTarget.serverRegion || 'Asia');
      setAccountLevel(editingTarget.accountLevel || '');
      setAccountRank(editingTarget.accountRank || '');
      setCharacterSkinDetails(editingTarget.characterSkinDetails || '');
      setSaleStatus(editingTarget.saleStatus || 'available');
      setFormError(null);
      setFormSuccess(null);
    }
  }, [editingTarget]);

  const resetForm = () => {
    setEditingListingId(null);
    setCategory('item');
    setTitle('');
    setGameName('Genshin Impact');
    setDescription('');
    setPrice('');
    setCurrency('MNT');
    setImageUrls([]);
    setImageInput('');
    setContactMethod('');
    setLocation('');
    setExpiresAt(defaultExpirationDate(14));
    setServerRegion('Asia');
    setAccountLevel('');
    setAccountRank('');
    setCharacterSkinDetails('');
    setSaleStatus('available');
  };

  const handleAddImageUrl = () => {
    setFormError(null);
    const safe = sanitizeImageUrl(imageInput);
    if (!safe) {
      setFormError(
        language === 'mn'
          ? 'Зөвхөн хүчинтэй http/https зургийн холбоос оруулна уу.'
          : 'Please enter a valid http/https image URL.',
      );
      return;
    }
    if (imageUrls.length >= 6) {
      setFormError(
        language === 'mn' ? 'Хамгийн ихдээ 6 зураг оруулна.' : 'Maximum 6 images allowed.',
      );
      return;
    }
    setImageUrls((prev) => [...prev, safe]);
    setImageInput('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setFormError(null);
    const nextUrls = [...imageUrls];
    for (const file of files) {
      if (nextUrls.length >= 6) break;
      try {
        const dataUrl = await readImageFileAsDataUrl(file, language);
        nextUrls.push(dataUrl);
      } catch (err) {
        setFormError(err instanceof Error ? err.message : 'Image upload failed');
        break;
      }
    }
    setImageUrls(nextUrls);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const payload = {
      category,
      title,
      description,
      gameName,
      price: Number(price),
      currency,
      imageUrls,
      contactMethod,
      location,
      expiresAt,
      serverRegion: category === 'account' ? serverRegion : undefined,
      accountLevel: category === 'account' ? accountLevel : undefined,
      accountRank: category === 'account' ? accountRank : undefined,
      characterSkinDetails: category === 'account' ? characterSkinDetails : undefined,
      saleStatus: category === 'account' ? saleStatus : undefined,
    };

    if (editingTarget) {
      const res = await updateMarketplaceListing(editingTarget.id, payload);
      if (!res.ok) {
        setFormError(res.error || 'Update failed');
        return;
      }
      resetForm();
      setFormSuccess(t.marketSystem.listingUpdatedNotice);
      setTab('mine');
    } else {
      const res = await createMarketplaceListing(payload);
      if (!res.ok) {
        setFormError(res.error || 'Create failed');
        return;
      }
      resetForm();
      setFormSuccess(t.marketSystem.listingCreatedNotice);
      setTab('mine');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          {t.marketSystem.postListingTitle}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {t.marketSystem.postListingSubtitle}
        </p>
      </div>

      {restriction && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 text-xs text-[var(--accent-primary)]"
        >
          <p className="font-semibold">{t.marketSystem.restrictedBannerTitle}</p>
          <p className="mt-1">{restriction.reason}</p>
        </div>
      )}

      <Tabs
        activeId={tab}
        onChange={(id) => setTab(id as 'form' | 'mine')}
        items={[
          { id: 'form', label: t.marketSystem.createTab },
          { id: 'mine', label: t.marketSystem.myListingsTab, count: myListings.length },
        ]}
      />

      {formSuccess && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-xs font-medium text-[var(--status-success)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formSuccess}</span>
        </div>
      )}

      {tab === 'form' && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
        >
          {category === 'account' && <AccountSafetyBanner />}

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5 text-xs text-[var(--accent-primary)]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.listingTypeLabel}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MarketplaceListingCategory)}
                className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              >
                {LISTING_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t.marketSystem.categories[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.gameLabel}
              </label>
              <input
                type="text"
                list="loreverse-market-games"
                required
                value={gameName}
                onChange={(e) => setGameName(e.target.value)}
                placeholder={t.marketSystem.gamePlaceholder}
                className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
              <datalist id="loreverse-market-games">
                {ACCOUNT_SUPPORTED_GAMES.filter((g) => g !== 'Other').map((g) => (
                  <option key={g} value={g} />
                ))}
                <option value="Valorant" />
                <option value="Dota 2" />
                <option value="CS2" />
              </datalist>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.titleLabel}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.marketSystem.titlePlaceholder}
              className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.descriptionLabel}
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.marketSystem.descriptionPlaceholder}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          {category === 'account' && (
            <div className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    {t.marketSystem.serverRegionLabel}
                  </label>
                  <select
                    value={serverRegion}
                    onChange={(e) => setServerRegion(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                  >
                    {SERVER_REGIONS.map((srv) => (
                      <option key={srv} value={srv}>
                        {srv}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    {t.marketSystem.accountLevelLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={accountLevel}
                    onChange={(e) => setAccountLevel(e.target.value)}
                    placeholder="AR 60 / TL 70 / Lv. 80"
                    className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    {t.marketSystem.accountRankLabel}
                  </label>
                  <input
                    type="text"
                    value={accountRank}
                    onChange={(e) => setAccountRank(e.target.value)}
                    placeholder="Mythic / Conqueror / 36★"
                    className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    {t.marketSystem.saleStatusLabel}
                  </label>
                  <select
                    value={saleStatus}
                    onChange={(e) => setSaleStatus(e.target.value as AccountSaleStatus)}
                    className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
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
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  {t.marketSystem.characterSkinLabel}
                </label>
                <textarea
                  rows={2}
                  value={characterSkinDetails}
                  onChange={(e) => setCharacterSkinDetails(e.target.value)}
                  placeholder={t.marketSystem.characterSkinPlaceholder}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.priceLabel}
              </label>
              <input
                type="number"
                min={0}
                step="any"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="150000"
                className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.currencyLabel}
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as MarketplaceCurrency)}
                className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="MNT">MNT (₮)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.expiresAtLabel}
              </label>
              <input
                type="date"
                required
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.contactLabel}
              </label>
              <input
                type="text"
                required
                value={contactMethod}
                onChange={(e) => setContactMethod(e.target.value)}
                placeholder={t.marketSystem.contactPlaceholder}
                className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.locationLabel}
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={t.marketSystem.locationPlaceholder}
                className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          {/* Multi-Image Input */}
          <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.imagesLabel} ({imageUrls.length}/6)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                value={imageInput}
                onChange={(e) => setImageInput(e.target.value)}
                placeholder={t.marketSystem.imageUrlPlaceholder}
                className="h-10 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap"
              >
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.marketSystem.addImageUrlBtn}</span>
              </button>
              <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.marketSystem.uploadImagesBtn}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={(e) => void handleFileUpload(e)}
                  className="sr-only"
                />
              </label>
            </div>

            {imageUrls.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {imageUrls.map((url, idx) => (
                  <div
                    key={`${url.slice(0, 32)}-${idx}`}
                    className="group relative overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                  >
                    <img
                      src={url}
                      alt={`Listing upload ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                      className="w-full border-t border-[var(--border-hairline)] py-1 text-[11px] font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                    >
                      {t.marketSystem.removeImageBtn}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            {editingTarget && (
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)]"
              >
                {t.marketSystem.cancelEdit}
              </button>
            )}
            <button
              type="submit"
              disabled={Boolean(restriction)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {editingTarget
                  ? t.marketSystem.submitUpdateListing
                  : t.marketSystem.submitCreateListing}
              </span>
            </button>
          </div>
        </form>
      )}

      {tab === 'mine' && (
        myListings.length === 0 ? (
          <EmptyState
            title={t.marketSystem.noListingsTitle}
            description={t.marketSystem.noListingsDesc}
            actionLabel={t.marketSystem.createTab}
            onAction={() => setTab('form')}
          />
        ) : (
          <div className="space-y-4">
            {myListings.map((item) => {
              const incoming = marketplaceOffers.filter(
                (o) => o.targetType === 'listing' && o.targetId === item.id,
              );
              return (
                <article
                  key={item.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-4"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="w-20 shrink-0 overflow-hidden rounded-lg">
                        <MediaVisual
                          src={item.images[0]?.url}
                          alt={item.title}
                          title={item.gameName}
                          aspectClass="aspect-[4/3]"
                        />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                          <span>{item.gameName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{t.marketSystem.categories[item.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[var(--accent-primary)]">
                            {t.marketSystem.moderationStatuses[item.moderationStatus]}
                          </span>
                          {!item.isActive && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[var(--status-warning)]">
                                {t.marketSystem.inactiveBadge}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display text-base font-semibold text-[var(--text-primary)] truncate">
                          {item.title}
                        </h3>
                        <p className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                          {formatMarketplacePrice(item.price, item.currency)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingListingId(item.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)]"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.marketSystem.editBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void toggleMarketplaceListingActive(item.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        {item.isActive ? (
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {item.isActive ? t.marketSystem.pauseBtn : t.marketSystem.activateBtn}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void deleteMarketplaceListing(item.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--status-danger)] hover:border-[var(--accent-border)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.marketSystem.deleteBtn}</span>
                      </button>
                    </div>
                  </div>

                  {incoming.length > 0 && (
                    <div className="border-t border-[var(--border-hairline)] pt-3 space-y-2">
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {t.marketSystem.incomingOffersTitle} ({incoming.length})
                      </p>
                      <div className="space-y-2">
                        {incoming.map((off) => (
                          <div
                            key={off.id}
                            className="flex flex-col gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="space-y-0.5">
                              <p className="font-semibold text-[var(--text-primary)]">
                                {off.senderName} ({off.senderHandle}) ·{' '}
                                <span className="font-mono-num text-[var(--accent-primary)]">
                                  {formatMarketplacePrice(off.priceOffer, off.currency)}
                                </span>
                              </p>
                              <p className="text-[var(--text-secondary)]">{off.message}</p>
                              <p className="text-[var(--text-muted)]">
                                {t.marketSystem.contactLabel}: {off.contactMethod}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {off.status === 'pending' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => respondToMarketplaceOffer(off.id, 'accepted')}
                                    className="min-h-[34px] rounded-md bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white"
                                  >
                                    {t.marketSystem.acceptOffer}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => respondToMarketplaceOffer(off.id, 'declined')}
                                    className="min-h-[34px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)]"
                                  >
                                    {t.marketSystem.declineOffer}
                                  </button>
                                </>
                              ) : (
                                <span className="font-semibold text-[var(--text-primary)]">
                                  {off.status.toUpperCase()}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
