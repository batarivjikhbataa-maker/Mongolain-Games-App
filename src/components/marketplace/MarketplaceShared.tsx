import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  MapPin,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatMarketplacePrice } from '../../lib/marketplaceSecurity';
import { MarketplaceListing } from '../../types/loreverse';
import { MediaVisual } from '../ui/MediaVisual';
import { Modal } from '../ui/Primitives';

export function AccountSafetyBanner() {
  const { t } = useApp();
  return (
    <div
      role="note"
      className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 text-xs"
    >
      <div className="flex items-start gap-3">
        <ShieldAlert
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
            {t.marketSystem.accountSafetyTitle}
          </p>
          <p className="leading-relaxed text-[var(--text-secondary)]">
            {t.marketSystem.accountSafetyDesc}
          </p>
          <p className="font-semibold text-[var(--accent-primary)]">
            {t.marketSystem.accountSafetyNoCreds}
          </p>
        </div>
      </div>
    </div>
  );
}

export function CommunityListingCard({
  listing,
  onInspect,
  onExpressInterest,
}: {
  listing: MarketplaceListing;
  onInspect: (listing: MarketplaceListing) => void;
  onExpressInterest: (listing: MarketplaceListing) => void;
}) {
  const { t } = useApp();
  const primaryImage = listing.images[0]?.url;
  const priceText = formatMarketplacePrice(listing.price, listing.currency);

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-transform duration-150 hover:-translate-y-0.5">
      <MediaVisual
        src={primaryImage}
        alt={listing.title}
        title={listing.gameName}
        subtitle={priceText}
        tone={listing.category === 'account' ? 'crimson' : 'slate'}
        aspectClass="aspect-[4/3]"
      />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <span className="truncate">
            {listing.gameName} · {t.marketSystem.categories[listing.category]}
          </span>
          {listing.category === 'account' && listing.saleStatus ? (
            <span className="font-medium text-[var(--accent-primary)] whitespace-nowrap shrink-0">
              {t.marketSystem.saleStatuses[listing.saleStatus]}
            </span>
          ) : (
            listing.isFeatured && (
              <span className="font-medium text-[var(--accent-primary)] whitespace-nowrap shrink-0">
                {t.marketSystem.featuredBadge}
              </span>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => onInspect(listing)}
          className="mt-2 text-left font-display text-base font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] line-clamp-2"
        >
          {listing.title}
        </button>

        {listing.category === 'account' && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
            {listing.serverRegion && <span>{listing.serverRegion}</span>}
            {listing.accountLevel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{listing.accountLevel}</span>
              </>
            )}
            {listing.accountRank && (
              <>
                <span aria-hidden="true">·</span>
                <span>{listing.accountRank}</span>
              </>
            )}
          </div>
        )}

        <p className="mt-1.5 flex-1 text-sm text-[var(--text-secondary)] line-clamp-2">
          {listing.characterSkinDetails || listing.description}
        </p>

        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span className="truncate">{listing.sellerName}</span>
          {listing.location && (
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{listing.location}</span>
            </span>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
          <span className="font-mono-num text-base font-bold text-[var(--text-primary)]">
            {priceText}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onInspect(listing)}
              className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap shrink-0"
            >
              {t.marketSystem.inspectBtn}
            </button>
            <button
              type="button"
              onClick={() => onExpressInterest(listing)}
              disabled={listing.saleStatus === 'sold'}
              className="min-h-[36px] rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              {t.marketSystem.expressInterestBtn}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ListingDetailModal({
  listing,
  initialMode = 'view',
  onClose,
}: {
  listing: MarketplaceListing | null;
  initialMode?: 'view' | 'offer' | 'report';
  onClose: () => void;
}) {
  const { sendMarketplaceOffer, reportMarketplaceTarget, t } = useApp();
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [panelMode, setPanelMode] = useState<'view' | 'offer' | 'report'>(initialMode);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [offerContact, setOfferContact] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  React.useEffect(() => {
    if (listing) {
      setActiveImageIdx(0);
      setPanelMode(initialMode);
      setOfferPrice(String(listing.price));
      setOfferMessage('');
      setOfferContact('');
      setReportReason('');
      setReportDetails('');
      setFeedback(null);
    }
  }, [listing, initialMode]);

  if (!listing) return null;

  const activeImage = listing.images[activeImageIdx]?.url;

  const handleOfferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await sendMarketplaceOffer({
      targetType: 'listing',
      targetId: listing.id,
      priceOffer: Number(offerPrice || listing.price),
      currency: listing.currency,
      message: offerMessage,
      contactMethod: offerContact,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', msg: res.error || 'Error' });
      return;
    }
    setFeedback({ type: 'ok', msg: t.marketSystem.offerSubmitted });
    setOfferMessage('');
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await reportMarketplaceTarget({
      targetType: 'listing',
      targetId: listing.id,
      targetTitle: listing.title,
      reason: reportReason,
      details: reportDetails,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', msg: res.error || 'Error' });
      return;
    }
    setFeedback({ type: 'ok', msg: t.marketSystem.reportSubmitted });
    setReportReason('');
    setReportDetails('');
  };

  return (
    <Modal open={Boolean(listing)} onClose={onClose} title={listing.title} maxWidthClass="max-w-2xl">
      <div className="space-y-4">
        <MediaVisual
          src={activeImage}
          alt={listing.title}
          title={listing.gameName}
          subtitle={formatMarketplacePrice(listing.price, listing.currency)}
          aspectClass="aspect-[16/9]"
          className="rounded-lg"
        />

        {listing.images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {listing.images.map((im, idx) => (
              <button
                key={im.id}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border transition-colors ${
                  idx === activeImageIdx
                    ? 'border-[var(--accent-primary)]'
                    : 'border-[var(--border-hairline)] opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={im.url}
                  alt={`${listing.title} ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <span>
            {listing.gameName} · {t.marketSystem.categories[listing.category]} · {listing.sellerName}{' '}
            ({listing.sellerHandle})
          </span>
          <span className="font-mono-num text-base font-bold text-[var(--text-primary)]">
            {formatMarketplacePrice(listing.price, listing.currency)}
          </span>
        </div>

        {listing.category === 'account' && (
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-xs sm:grid-cols-4">
            <div>
              <p className="text-[var(--text-muted)]">{t.marketSystem.serverRegionLabel}</p>
              <p className="mt-0.5 font-semibold text-[var(--text-primary)]">
                {listing.serverRegion || '—'}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">{t.marketSystem.accountLevelLabel}</p>
              <p className="font-mono-num mt-0.5 font-semibold text-[var(--text-primary)]">
                {listing.accountLevel || '—'}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">{t.marketSystem.accountRankLabel}</p>
              <p className="mt-0.5 font-semibold text-[var(--text-primary)]">
                {listing.accountRank || '—'}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">{t.marketSystem.saleStatusLabel}</p>
              <p className="mt-0.5 font-semibold text-[var(--accent-primary)]">
                {listing.saleStatus ? t.marketSystem.saleStatuses[listing.saleStatus] : '—'}
              </p>
            </div>
            {listing.characterSkinDetails && (
              <div className="col-span-2 sm:col-span-4 border-t border-[var(--border-hairline)] pt-2">
                <p className="text-[var(--text-muted)]">{t.marketSystem.characterSkinLabel}</p>
                <p className="mt-0.5 text-[var(--text-primary)]">{listing.characterSkinDetails}</p>
              </div>
            )}
          </div>
        )}

        <p className="text-sm leading-relaxed text-[var(--text-primary)]">{listing.description}</p>

        <div className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-xs sm:grid-cols-3">
          <div>
            <span className="text-[var(--text-muted)]">{t.marketSystem.contactLabel}: </span>
            <span className="font-medium text-[var(--text-primary)]">{listing.contactMethod}</span>
          </div>
          <div>
            <span className="text-[var(--text-muted)]">{t.marketSystem.locationLabel}: </span>
            <span className="font-medium text-[var(--text-primary)]">
              {listing.location || '—'}
            </span>
          </div>
          <div>
            <span className="text-[var(--text-muted)]">{t.marketSystem.expiresAtLabel}: </span>
            <span className="font-mono-num font-medium text-[var(--text-primary)]">
              {listing.expiresAt.slice(0, 10)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-3">
          <button
            type="button"
            onClick={() => {
              setPanelMode('offer');
              setFeedback(null);
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.marketSystem.expressInterestBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPanelMode('report');
              setFeedback(null);
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)]"
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.marketSystem.reportBtn}</span>
          </button>
        </div>

        {feedback && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-lg border p-3 text-xs ${
              feedback.type === 'ok'
                ? 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--status-success)]'
                : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.msg}</span>
          </div>
        )}

        {panelMode === 'offer' && (
          <form
            onSubmit={(e) => void handleOfferSubmit(e)}
            className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  {t.marketSystem.offerPriceLabel} ({listing.currency})
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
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
                  className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.offerMessageLabel}
              </label>
              <textarea
                rows={2}
                required
                value={offerMessage}
                onChange={(e) => setOfferMessage(e.target.value)}
                placeholder={t.marketSystem.offerMessagePlaceholder}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[38px] rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                {t.marketSystem.sendOfferBtn}
              </button>
            </div>
          </form>
        )}

        {panelMode === 'report' && (
          <form
            onSubmit={(e) => void handleReportSubmit(e)}
            className="space-y-3 rounded-xl border border-[var(--accent-border)] bg-[var(--bg-elevated)] p-4"
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.reportReasonLabel}
              </label>
              <input
                type="text"
                required
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Scam attempt, fake screenshot, stolen account..."
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {t.marketSystem.reportDetailsLabel}
              </label>
              <textarea
                rows={2}
                required
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[38px] rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                {t.controls.submit}
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
