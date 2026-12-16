import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { MediaVisual } from '../components/ui/MediaVisual';
import { EmptyState, Modal, SearchBar, Tabs } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { isPubliclyVisibleRequest, isUserRestricted } from '../lib/marketplaceRepo';
import {
  ACCOUNT_SUPPORTED_GAMES,
  defaultExpirationDate,
  formatMarketplacePrice,
  readImageFileAsDataUrl,
} from '../lib/marketplaceSecurity';
import {
  MarketplaceCurrency,
  MarketplaceRequest,
  MarketplaceRequestCategory,
} from '../types/loreverse';

const REQUEST_CATEGORIES: MarketplaceRequestCategory[] = [
  'account_search',
  'item_buy',
  'currency_buy',
  'service_order',
  'other',
];

export function MarketplaceRequestsPage() {
  const {
    currentUserId,
    marketplaceRequests,
    marketplaceOffers,
    marketplaceRestrictions,
    createMarketplaceRequest,
    updateMarketplaceRequest,
    toggleMarketplaceRequestActive,
    deleteMarketplaceRequest,
    sendMarketplaceOffer,
    respondToMarketplaceOffer,
    language,
    t,
  } = useApp();

  const [tab, setTab] = useState<'browse' | 'create' | 'mine'>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Form state
  const [editingRequestId, setEditingRequestId] = useState<string | null>(null);
  const [category, setCategory] = useState<MarketplaceRequestCategory>('account_search');
  const [title, setTitle] = useState('');
  const [gameName, setGameName] = useState('Genshin Impact');
  const [description, setDescription] = useState('');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [currency, setCurrency] = useState<MarketplaceCurrency>('MNT');
  const [imageUrl, setImageUrl] = useState('');
  const [contactMethod, setContactMethod] = useState('');
  const [expiresAt, setExpiresAt] = useState(() => defaultExpirationDate(14));
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Offer modal on someone else's request
  const [offerTarget, setOfferTarget] = useState<MarketplaceRequest | null>(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [offerContact, setOfferContact] = useState('');
  const [offerFeedback, setOfferFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null,
  );

  const restriction = useMemo(
    () => isUserRestricted(marketplaceRestrictions, currentUserId),
    [marketplaceRestrictions, currentUserId],
  );

  const publicRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return marketplaceRequests.filter((req) => {
      if (!isPubliclyVisibleRequest(req)) return false;
      const matchesCat = categoryFilter === 'all' || req.category === categoryFilter;
      const matchesQ =
        !q ||
        req.title.toLowerCase().includes(q) ||
        req.gameName.toLowerCase().includes(q) ||
        req.description.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [marketplaceRequests, categoryFilter, searchQuery]);

  const myRequests = useMemo(
    () => marketplaceRequests.filter((req) => req.requesterId === currentUserId),
    [marketplaceRequests, currentUserId],
  );

  const resetForm = () => {
    setEditingRequestId(null);
    setCategory('account_search');
    setTitle('');
    setGameName('Genshin Impact');
    setDescription('');
    setBudgetMin('');
    setBudgetMax('');
    setCurrency('MNT');
    setImageUrl('');
    setContactMethod('');
    setExpiresAt(defaultExpirationDate(14));
  };

  const startEdit = (req: MarketplaceRequest) => {
    setEditingRequestId(req.id);
    setCategory(req.category);
    setTitle(req.title);
    setGameName(req.gameName);
    setDescription(req.description);
    setBudgetMin(String(req.budgetMin));
    setBudgetMax(String(req.budgetMax));
    setCurrency(req.currency);
    setImageUrl(req.imageUrl || '');
    setContactMethod(req.contactMethod);
    setExpiresAt(req.expiresAt.slice(0, 10));
    setFormError(null);
    setFormSuccess(null);
    setTab('create');
  };

  const handleUploadOptionalImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file, language);
      setImageUrl(dataUrl);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Image upload failed');
    }
    e.target.value = '';
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const payload = {
      category,
      title,
      gameName,
      description,
      budgetMin: Number(budgetMin),
      budgetMax: Number(budgetMax),
      currency,
      imageUrl: imageUrl.trim() || undefined,
      contactMethod,
      expiresAt,
    };

    if (editingRequestId) {
      const res = await updateMarketplaceRequest(editingRequestId, payload);
      if (!res.ok) {
        setFormError(res.error || 'Error');
        return;
      }
      resetForm();
      setFormSuccess(t.marketSystem.requestUpdatedNotice);
      setTab('mine');
    } else {
      const res = await createMarketplaceRequest(payload);
      if (!res.ok) {
        setFormError(res.error || 'Error');
        return;
      }
      resetForm();
      setFormSuccess(t.marketSystem.requestCreatedNotice);
      setTab('mine');
    }
  };

  const handleSendOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerTarget) return;
    const res = await sendMarketplaceOffer({
      targetType: 'request',
      targetId: offerTarget.id,
      priceOffer: Number(offerPrice || offerTarget.budgetMax),
      currency: offerTarget.currency,
      message: offerMessage,
      contactMethod: offerContact,
    });
    if (!res.ok) {
      setOfferFeedback({ type: 'err', msg: res.error || 'Error' });
      return;
    }
    setOfferFeedback({ type: 'ok', msg: t.marketSystem.offerSubmitted });
    setOfferMessage('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {t.marketSystem.requestsTitle}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t.marketSystem.requestsSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setTab('create');
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0 sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.marketSystem.submitCreateRequest}</span>
        </button>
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
        onChange={(id) => setTab(id as 'browse' | 'create' | 'mine')}
        items={[
          {
            id: 'browse',
            label: t.marketSystem.browseRequestsTab,
            count: publicRequests.length,
          },
          { id: 'create', label: t.marketSystem.submitCreateRequest },
          { id: 'mine', label: t.marketSystem.myRequestsTab, count: myRequests.length },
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

      {tab === 'browse' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-8">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder={t.marketSystem.searchPlaceholder}
              />
            </div>
            <select
              aria-label={t.marketSystem.requestTypeLabel}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-11 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] md:col-span-4"
            >
              <option value="all">{t.marketSystem.allTypes}</option>
              {REQUEST_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t.marketSystem.requestCategories[c]}
                </option>
              ))}
            </select>
          </div>

          {publicRequests.length === 0 ? (
            <EmptyState
              title={t.marketSystem.noRequestsTitle}
              description={t.marketSystem.noRequestsDesc}
              actionLabel={t.controls.resetFilters}
              onAction={() => {
                setCategoryFilter('all');
                setSearchQuery('');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {publicRequests.map((req) => (
                <article
                  key={req.id}
                  className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                >
                  <div className="space-y-3">
                    {req.imageUrl && (
                      <MediaVisual
                        src={req.imageUrl}
                        alt={req.title}
                        title={req.gameName}
                        aspectClass="aspect-[16/9]"
                        className="rounded-lg"
                      />
                    )}
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                      <span>{req.gameName}</span>
                      <span>{t.marketSystem.requestCategories[req.category]}</span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                      {req.title}
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)] line-clamp-3">
                      {req.description}
                    </p>
                  </div>

                  <div className="mt-4 space-y-3 border-t border-[var(--border-hairline)] pt-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-muted)]">
                        {req.requesterName} · {req.expiresAt.slice(0, 10)}
                      </span>
                      <span className="font-mono-num font-bold text-[var(--text-primary)]">
                        {formatMarketplacePrice(req.budgetMin, req.currency)} –{' '}
                        {formatMarketplacePrice(req.budgetMax, req.currency)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOfferTarget(req);
                        setOfferPrice(String(req.budgetMax));
                        setOfferMessage('');
                        setOfferContact('');
                        setOfferFeedback(null);
                      }}
                      className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.marketSystem.sendOfferBtn}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'create' && (
        <form
          onSubmit={(e) => void handleSubmitRequest(e)}
          className="space-y-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
        >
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
                {t.marketSystem.requestTypeLabel}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MarketplaceRequestCategory)}
                className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              >
                {REQUEST_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t.marketSystem.requestCategories[c]}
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
                list="loreverse-req-games"
                required
                value={gameName}
                onChange={(e) => setGameName(e.target.value)}
                placeholder={t.marketSystem.gamePlaceholder}
                className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
              <datalist id="loreverse-req-games">
                {ACCOUNT_SUPPORTED_GAMES.filter((g) => g !== 'Other').map((g) => (
                  <option key={g} value={g} />
                ))}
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
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.marketSystem.descriptionPlaceholder}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.budgetMinLabel}
              </label>
              <input
                type="number"
                min={0}
                step="any"
                required
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
                placeholder="100000"
                className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.budgetMaxLabel}
              </label>
              <input
                type="number"
                min={0}
                step="any"
                required
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                placeholder="250000"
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

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              {t.marketSystem.imagesLabel}
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder={t.marketSystem.imageUrlPlaceholder}
                className="h-10 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
              <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.marketSystem.uploadImagesBtn}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleUploadOptionalImage(e)}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            {editingRequestId && (
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[40px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 text-xs font-semibold text-[var(--text-secondary)]"
              >
                {t.marketSystem.cancelEdit}
              </button>
            )}
            <button
              type="submit"
              disabled={Boolean(restriction)}
              className="min-h-[40px] rounded-lg bg-[var(--accent-primary)] px-5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {editingRequestId
                ? t.marketSystem.submitUpdateRequest
                : t.marketSystem.submitCreateRequest}
            </button>
          </div>
        </form>
      )}

      {tab === 'mine' && (
        myRequests.length === 0 ? (
          <EmptyState
            title={t.marketSystem.noRequestsTitle}
            description={t.marketSystem.noRequestsDesc}
            actionLabel={t.marketSystem.submitCreateRequest}
            onAction={() => setTab('create')}
          />
        ) : (
          <div className="space-y-4">
            {myRequests.map((req) => {
              const incoming = marketplaceOffers.filter(
                (o) => o.targetType === 'request' && o.targetId === req.id,
              );
              return (
                <article
                  key={req.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                        <span>{req.gameName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{t.marketSystem.requestCategories[req.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[var(--accent-primary)]">
                          {t.marketSystem.moderationStatuses[req.moderationStatus]}
                        </span>
                        {!req.isActive && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[var(--status-warning)]">
                              {t.marketSystem.inactiveBadge}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                        {req.title}
                      </h3>
                      <p className="font-mono-num text-xs font-semibold text-[var(--text-secondary)]">
                        {formatMarketplacePrice(req.budgetMin, req.currency)} –{' '}
                        {formatMarketplacePrice(req.budgetMax, req.currency)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(req)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)]"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.marketSystem.editBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleMarketplaceRequestActive(req.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {req.isActive ? (
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {req.isActive ? t.marketSystem.pauseBtn : t.marketSystem.activateBtn}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteMarketplaceRequest(req.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--status-danger)]"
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
                  )}
                </article>
              );
            })}
          </div>
        )
      )}

      <Modal
        open={Boolean(offerTarget)}
        onClose={() => setOfferTarget(null)}
        title={offerTarget ? offerTarget.title : ''}
      >
        {offerTarget && (
          <form onSubmit={(e) => void handleSendOffer(e)} className="space-y-4">
            <p className="text-xs text-[var(--text-secondary)]">{offerTarget.description}</p>

            {offerFeedback && (
              <div
                role="status"
                className={`rounded-lg border p-3 text-xs ${
                  offerFeedback.type === 'ok'
                    ? 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--status-success)]'
                    : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                }`}
              >
                {offerFeedback.msg}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  {t.marketSystem.offerPriceLabel} ({offerTarget.currency})
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  {t.marketSystem.contactLabel}
                </label>
                <input
                  type="text"
                  required
                  value={offerContact}
                  onChange={(e) => setOfferContact(e.target.value)}
                  placeholder={t.marketSystem.contactPlaceholder}
                  className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.offerMessageLabel}
              </label>
              <textarea
                rows={3}
                required
                value={offerMessage}
                onChange={(e) => setOfferMessage(e.target.value)}
                placeholder={t.marketSystem.offerMessagePlaceholder}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[40px] rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                {t.marketSystem.sendOfferBtn}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
