import { initialMarketplaceStore, MarketplaceStoreState } from '../data/marketplaceSeed';
import {
  AccountSaleStatus,
  Language,
  MarketplaceCurrency,
  MarketplaceListing,
  MarketplaceListingCategory,
  MarketplaceModerationStatus,
  MarketplaceOffer,
  MarketplaceReport,
  MarketplaceRequest,
  MarketplaceRequestCategory,
  MarketplaceUserRestriction,
  UserRole,
} from '../types/loreverse';
import {
  isListingExpired,
  ListingDraftInput,
  parseExpirationTimestamp,
  RequestDraftInput,
  sanitizeImageUrl,
  validateListingInput,
  validateNoSensitiveCredentials,
  validateRequestInput,
} from './marketplaceSecurity';
import { supabase } from './supabase';

const STORAGE_KEY = 'loreverse_marketplace_state_v1';

export function loadMarketplaceStore(): MarketplaceStoreState {
  if (typeof window === 'undefined') {
    return structuredClone(initialMarketplaceStore);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return structuredClone(initialMarketplaceStore);
    }
    const parsed = JSON.parse(raw) as Partial<MarketplaceStoreState>;
    return {
      listings: Array.isArray(parsed.listings)
        ? parsed.listings
        : initialMarketplaceStore.listings,
      requests: Array.isArray(parsed.requests)
        ? parsed.requests
        : initialMarketplaceStore.requests,
      offers: Array.isArray(parsed.offers) ? parsed.offers : initialMarketplaceStore.offers,
      reports: Array.isArray(parsed.reports) ? parsed.reports : initialMarketplaceStore.reports,
      restrictions: Array.isArray(parsed.restrictions) ? parsed.restrictions : [],
    };
  } catch {
    return structuredClone(initialMarketplaceStore);
  }
}

export function saveMarketplaceStore(state: MarketplaceStoreState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string | null | undefined): value is string {
  return Boolean(value && UUID_RE.test(value));
}

function getSupabaseUuid(userId: string): string | null {
  if (!userId.startsWith('auth-')) return null;
  const candidate = userId.slice(5);
  return isUuid(candidate) ? candidate : null;
}

function toExpiresIso(expiresAt: string): string {
  const ts = parseExpirationTimestamp(expiresAt);
  return Number.isNaN(ts) ? new Date().toISOString() : new Date(ts).toISOString();
}

export function isStaffRole(role: UserRole): boolean {
  return role === 'owner' || role === 'admin' || role === 'editor' || role === 'moderator';
}

export function isUserRestricted(
  restrictions: MarketplaceUserRestriction[],
  userId: string,
): MarketplaceUserRestriction | null {
  return restrictions.find((r) => r.userId === userId && r.active) ?? null;
}

export function isPubliclyVisibleListing(listing: MarketplaceListing): boolean {
  return (
    listing.moderationStatus === 'approved' &&
    listing.isActive &&
    !isListingExpired(listing.expiresAt)
  );
}

export function isPubliclyVisibleRequest(req: MarketplaceRequest): boolean {
  return (
    req.moderationStatus === 'approved' &&
    req.isActive &&
    !isListingExpired(req.expiresAt)
  );
}

export async function syncMarketplaceFromSupabase(
  fallback: MarketplaceStoreState,
): Promise<MarketplaceStoreState> {
  if (!supabase) return fallback;

  try {
    const [listingsRes, imagesRes, requestsRes, offersRes, reportsRes, restrictionsRes] = await Promise.all([
      supabase
        .from('marketplace_listings')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100),
      supabase.from('marketplace_listing_images').select('*').order('sort_order', { ascending: true }),
      supabase
        .from('marketplace_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('marketplace_offers')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200),
      supabase
        .from('marketplace_reports')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('marketplace_user_restrictions')
        .select('*')
        .order('restricted_at', { ascending: false })
        .limit(100),
    ]);

    if (listingsRes.error || requestsRes.error) {
      return fallback;
    }

    const remoteImages = (imagesRes.data ?? []) as Array<{
      id: string;
      listing_id: string;
      image_url: string;
      sort_order: number;
    }>;

    const remoteListings: MarketplaceListing[] = ((listingsRes.data ?? []) as Array<Record<string, unknown>>).map(
      (row) => {
        const id = String(row.id);
        const imgs = remoteImages
          .filter((im) => im.listing_id === id)
          .map((im) => ({
            id: im.id,
            listingId: id,
            url: sanitizeImageUrl(im.image_url) ?? '',
            sortOrder: im.sort_order ?? 0,
          }))
          .filter((im) => Boolean(im.url));

        return {
          id,
          sellerId: `auth-${String(row.seller_id)}`,
          sellerName: String(row.seller_name ?? 'Member'),
          sellerHandle: String(row.seller_handle ?? '@member'),
          category: (row.category as MarketplaceListingCategory) ?? 'other',
          title: String(row.title ?? ''),
          description: String(row.description ?? ''),
          gameName: String(row.game_name ?? ''),
          price: Number(row.price ?? 0),
          currency: (row.currency as MarketplaceCurrency) ?? 'MNT',
          images: imgs,
          contactMethod: String(row.contact_method ?? ''),
          location: row.location ? String(row.location) : undefined,
          expiresAt: String(row.expires_at ?? '').slice(0, 10),
          isActive: Boolean(row.is_active ?? true),
          isFeatured: Boolean(row.is_featured ?? false),
          moderationStatus: (row.moderation_status as MarketplaceModerationStatus) ?? 'pending',
          moderationNote: row.moderation_note ? String(row.moderation_note) : undefined,
          serverRegion: row.server_region ? String(row.server_region) : undefined,
          accountLevel: row.account_level ? String(row.account_level) : undefined,
          accountRank: row.account_rank ? String(row.account_rank) : undefined,
          characterSkinDetails: row.character_skin_details
            ? String(row.character_skin_details)
            : undefined,
          saleStatus: (row.sale_status as AccountSaleStatus | undefined) ?? undefined,
          createdAt: String(row.created_at ?? new Date().toISOString()),
          updatedAt: String(row.updated_at ?? new Date().toISOString()),
        };
      },
    );

    const remoteRequests: MarketplaceRequest[] = ((requestsRes.data ?? []) as Array<Record<string, unknown>>).map(
      (row) => ({
        id: String(row.id),
        requesterId: `auth-${String(row.requester_id)}`,
        requesterName: String(row.requester_name ?? 'Member'),
        requesterHandle: String(row.requester_handle ?? '@member'),
        category: (row.category as MarketplaceRequestCategory) ?? 'other',
        title: String(row.title ?? ''),
        gameName: String(row.game_name ?? ''),
        description: String(row.description ?? ''),
        budgetMin: Number(row.budget_min ?? 0),
        budgetMax: Number(row.budget_max ?? 0),
        currency: (row.currency as MarketplaceCurrency) ?? 'MNT',
        imageUrl: row.image_url ? sanitizeImageUrl(String(row.image_url)) ?? undefined : undefined,
        contactMethod: String(row.contact_method ?? ''),
        expiresAt: String(row.expires_at ?? '').slice(0, 10),
        isActive: Boolean(row.is_active ?? true),
        moderationStatus: (row.moderation_status as MarketplaceModerationStatus) ?? 'pending',
        moderationNote: row.moderation_note ? String(row.moderation_note) : undefined,
        createdAt: String(row.created_at ?? new Date().toISOString()),
        updatedAt: String(row.updated_at ?? new Date().toISOString()),
      }),
    );

    const remoteOffers: MarketplaceOffer[] = !offersRes.error
      ? ((offersRes.data ?? []) as Array<Record<string, unknown>>).map((row) => ({
          id: String(row.id),
          targetType: row.target_type === 'request' ? 'request' : 'listing',
          targetId: String(row.target_id),
          senderId: `auth-${String(row.sender_id)}`,
          senderName: String(row.sender_name ?? 'Member'),
          senderHandle: String(row.sender_handle ?? '@member'),
          priceOffer: Number(row.price_offer ?? 0),
          currency: (row.currency as MarketplaceCurrency) ?? 'MNT',
          message: String(row.message ?? ''),
          contactMethod: String(row.contact_method ?? ''),
          status:
            row.status === 'accepted' || row.status === 'declined' ? row.status : 'pending',
          createdAt: String(row.created_at ?? new Date().toISOString()),
        }))
      : [];

    const remoteReports: MarketplaceReport[] = !reportsRes.error
      ? ((reportsRes.data ?? []) as Array<Record<string, unknown>>).map((row) => ({
          id: String(row.id),
          targetType: row.target_type === 'request' ? 'request' : 'listing',
          targetId: String(row.target_id),
          targetTitle: String(row.target_title ?? ''),
          reporterId: `auth-${String(row.reporter_id)}`,
          reporterName: String(row.reporter_name ?? 'Member'),
          reason: String(row.reason ?? ''),
          details: String(row.details ?? ''),
          status:
            row.status === 'reviewed' || row.status === 'dismissed' ? row.status : 'open',
          createdAt: String(row.created_at ?? new Date().toISOString()),
        }))
      : [];

    const remoteRestrictions: MarketplaceUserRestriction[] = !restrictionsRes.error
      ? ((restrictionsRes.data ?? []) as Array<Record<string, unknown>>).map((row) => ({
          userId: `auth-${String(row.user_id)}`,
          username: String(row.username ?? 'Member'),
          reason: String(row.reason ?? ''),
          restrictedBy: row.restricted_by ? String(row.restricted_by) : 'Staff',
          restrictedAt: String(row.restricted_at ?? '').slice(0, 10),
          active: Boolean(row.active ?? true),
        }))
      : [];

    if (
      remoteListings.length === 0 &&
      remoteRequests.length === 0 &&
      remoteOffers.length === 0 &&
      remoteReports.length === 0 &&
      remoteRestrictions.length === 0
    ) {
      return fallback;
    }

    const merged: MarketplaceStoreState = {
      listings: remoteListings.length > 0 ? remoteListings : fallback.listings,
      requests: remoteRequests.length > 0 ? remoteRequests : fallback.requests,
      offers: remoteOffers.length > 0 ? remoteOffers : fallback.offers,
      reports: remoteReports.length > 0 ? remoteReports : fallback.reports,
      restrictions:
        remoteRestrictions.length > 0 ? remoteRestrictions : fallback.restrictions,
    };
    saveMarketplaceStore(merged);
    return merged;
  } catch {
    return fallback;
  }
}

export interface RepoActor {
  userId: string;
  username: string;
  handle: string;
  role: UserRole;
  isAuthenticated: boolean;
}

export async function createListingInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  input: ListingDraftInput,
  language: Language,
): Promise<{ ok: boolean; error?: string; listing?: MarketplaceListing; nextStore: MarketplaceStoreState }> {
  const restriction = isUserRestricted(store.restrictions, actor.userId);
  if (restriction) {
    return {
      ok: false,
      error:
        language === 'mn'
          ? `Таны зар оруулах эрх хязгаарлагдсан байна (${restriction.reason}).`
          : `Your marketplace posting privileges are restricted (${restriction.reason}).`,
      nextStore: store,
    };
  }

  const validationError = validateListingInput(input, language);
  if (validationError) {
    return { ok: false, error: validationError, nextStore: store };
  }

  const nowIso = new Date().toISOString();
  const id = `ml-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const sanitizedImages = input.imageUrls
    .map((u) => sanitizeImageUrl(u))
    .filter((u): u is string => Boolean(u))
    .map((url, idx) => ({
      id: `mli-${Date.now()}-${idx}`,
      listingId: id,
      url,
      sortOrder: idx,
    }));

  const newListing: MarketplaceListing = {
    id,
    sellerId: actor.userId,
    sellerName: actor.username,
    sellerHandle: actor.handle,
    category: input.category,
    title: input.title.trim(),
    description: input.description.trim(),
    gameName: input.gameName.trim(),
    price: Number(input.price),
    currency: input.currency,
    images: sanitizedImages,
    contactMethod: input.contactMethod.trim(),
    location: input.location?.trim() || undefined,
    expiresAt: input.expiresAt,
    isActive: true,
    isFeatured: false,
    moderationStatus: 'pending',
    serverRegion: input.category === 'account' ? input.serverRegion?.trim() : undefined,
    accountLevel: input.category === 'account' ? input.accountLevel?.trim() : undefined,
    accountRank: input.category === 'account' ? input.accountRank?.trim() : undefined,
    characterSkinDetails:
      input.category === 'account' ? input.characterSkinDetails?.trim() : undefined,
    saleStatus: input.category === 'account' ? input.saleStatus ?? 'available' : undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const authUuid = getSupabaseUuid(actor.userId);
  if (supabase && authUuid) {
    try {
      const { data, error } = await supabase
        .from('marketplace_listings')
        .insert({
          seller_id: authUuid,
          seller_name: newListing.sellerName,
          seller_handle: newListing.sellerHandle,
          category: newListing.category,
          title: newListing.title,
          description: newListing.description,
          game_name: newListing.gameName,
          price: newListing.price,
          currency: newListing.currency,
          contact_method: newListing.contactMethod,
          location: newListing.location ?? null,
          expires_at: toExpiresIso(newListing.expiresAt),
          is_active: true,
          moderation_status: 'pending',
          server_region: newListing.serverRegion ?? null,
          account_level: newListing.accountLevel ?? null,
          account_rank: newListing.accountRank ?? null,
          character_skin_details: newListing.characterSkinDetails ?? null,
          sale_status: newListing.saleStatus ?? null,
        })
        .select('id')
        .single();

      if (!error && data?.id) {
        newListing.id = String(data.id);
        newListing.images = newListing.images.map((im) => ({ ...im, listingId: newListing.id }));
        if (newListing.images.length > 0) {
          await supabase.from('marketplace_listing_images').insert(
            newListing.images.map((im) => ({
              listing_id: newListing.id,
              image_url: im.url,
              sort_order: im.sortOrder,
            })),
          );
        }
      }
    } catch {
      // Fallback to local state persistence
    }
  }

  const nextStore: MarketplaceStoreState = {
    ...store,
    listings: [newListing, ...store.listings],
  };
  saveMarketplaceStore(nextStore);
  return { ok: true, listing: newListing, nextStore };
}

export async function updateListingInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  listingId: string,
  input: ListingDraftInput,
  language: Language,
): Promise<{ ok: boolean; error?: string; nextStore: MarketplaceStoreState }> {
  const target = store.listings.find((l) => l.id === listingId);
  if (!target) {
    return {
      ok: false,
      error: language === 'mn' ? 'Зар олдсонгүй.' : 'Listing not found.',
      nextStore: store,
    };
  }
  if (target.sellerId !== actor.userId && !isStaffRole(actor.role)) {
    return {
      ok: false,
      error: language === 'mn' ? 'Та зөвхөн өөрийн зарыг засах эрхтэй.' : 'You can only edit your own listings.',
      nextStore: store,
    };
  }

  const validationError = validateListingInput(input, language);
  if (validationError) {
    return { ok: false, error: validationError, nextStore: store };
  }

  const sanitizedImages = input.imageUrls
    .map((u) => sanitizeImageUrl(u))
    .filter((u): u is string => Boolean(u))
    .map((url, idx) => ({
      id: `mli-${Date.now()}-${idx}`,
      listingId,
      url,
      sortOrder: idx,
    }));

  const updatedListing: MarketplaceListing = {
    ...target,
    category: input.category,
    title: input.title.trim(),
    description: input.description.trim(),
    gameName: input.gameName.trim(),
    price: Number(input.price),
    currency: input.currency,
    images: sanitizedImages,
    contactMethod: input.contactMethod.trim(),
    location: input.location?.trim() || undefined,
    expiresAt: input.expiresAt,
    serverRegion: input.category === 'account' ? input.serverRegion?.trim() : undefined,
    accountLevel: input.category === 'account' ? input.accountLevel?.trim() : undefined,
    accountRank: input.category === 'account' ? input.accountRank?.trim() : undefined,
    characterSkinDetails:
      input.category === 'account' ? input.characterSkinDetails?.trim() : undefined,
    saleStatus: input.category === 'account' ? input.saleStatus ?? 'available' : undefined,
    updatedAt: new Date().toISOString(),
  };

  const authUuid = getSupabaseUuid(actor.userId);
  if (supabase && authUuid && isUuid(listingId)) {
    try {
      const { error } = await supabase
        .from('marketplace_listings')
        .update({
          category: updatedListing.category,
          title: updatedListing.title,
          description: updatedListing.description,
          game_name: updatedListing.gameName,
          price: updatedListing.price,
          currency: updatedListing.currency,
          contact_method: updatedListing.contactMethod,
          location: updatedListing.location ?? null,
          expires_at: toExpiresIso(updatedListing.expiresAt),
          server_region: updatedListing.serverRegion ?? null,
          account_level: updatedListing.accountLevel ?? null,
          account_rank: updatedListing.accountRank ?? null,
          character_skin_details: updatedListing.characterSkinDetails ?? null,
          sale_status: updatedListing.saleStatus ?? null,
          updated_at: updatedListing.updatedAt,
        })
        .eq('id', listingId);

      if (!error) {
        await supabase.from('marketplace_listing_images').delete().eq('listing_id', listingId);
        if (updatedListing.images.length > 0) {
          await supabase.from('marketplace_listing_images').insert(
            updatedListing.images.map((im) => ({
              listing_id: listingId,
              image_url: im.url,
              sort_order: im.sortOrder,
            })),
          );
        }
      }
    } catch {
      // Keep local update
    }
  }

  const nextStore: MarketplaceStoreState = {
    ...store,
    listings: store.listings.map((l) => (l.id === listingId ? updatedListing : l)),
  };
  saveMarketplaceStore(nextStore);
  return { ok: true, nextStore };
}

export async function toggleListingActiveInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  listingId: string,
): Promise<{ ok: boolean; nextStore: MarketplaceStoreState }> {
  const target = store.listings.find((l) => l.id === listingId);
  if (!target) return { ok: false, nextStore: store };
  if (target.sellerId !== actor.userId && !isStaffRole(actor.role)) {
    return { ok: false, nextStore: store };
  }

  const nextActive = !target.isActive;
  const authUuid = getSupabaseUuid(actor.userId);
  if (supabase && authUuid && isUuid(listingId)) {
    try {
      await supabase
        .from('marketplace_listings')
        .update({ is_active: nextActive, updated_at: new Date().toISOString() })
        .eq('id', listingId);
    } catch {
      // Ignore fallback
    }
  }

  const nextStore: MarketplaceStoreState = {
    ...store,
    listings: store.listings.map((l) =>
      l.id === listingId ? { ...l, isActive: nextActive, updatedAt: new Date().toISOString() } : l,
    ),
  };
  saveMarketplaceStore(nextStore);
  return { ok: true, nextStore };
}

export async function deleteListingInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  listingId: string,
): Promise<{ ok: boolean; nextStore: MarketplaceStoreState }> {
  const target = store.listings.find((l) => l.id === listingId);
  if (!target) return { ok: false, nextStore: store };
  if (target.sellerId !== actor.userId && !isStaffRole(actor.role)) {
    return { ok: false, nextStore: store };
  }

  const authUuid = getSupabaseUuid(actor.userId);
  if (supabase && authUuid && isUuid(listingId)) {
    try {
      await supabase.from('marketplace_listings').delete().eq('id', listingId);
    } catch {
      // Ignore fallback
    }
  }

  const nextStore: MarketplaceStoreState = {
    ...store,
    listings: store.listings.filter((l) => l.id !== listingId),
    offers: store.offers.filter((o) => !(o.targetType === 'listing' && o.targetId === listingId)),
  };
  saveMarketplaceStore(nextStore);
  return { ok: true, nextStore };
}

export async function createRequestInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  input: RequestDraftInput,
  language: Language,
): Promise<{ ok: boolean; error?: string; request?: MarketplaceRequest; nextStore: MarketplaceStoreState }> {
  const restriction = isUserRestricted(store.restrictions, actor.userId);
  if (restriction) {
    return {
      ok: false,
      error:
        language === 'mn'
          ? `Таны хүсэлт үүсгэх эрх хязгаарлагдсан байна (${restriction.reason}).`
          : `Your marketplace request privileges are restricted (${restriction.reason}).`,
      nextStore: store,
    };
  }

  const validationError = validateRequestInput(input, language);
  if (validationError) {
    return { ok: false, error: validationError, nextStore: store };
  }

  const nowIso = new Date().toISOString();
  const safeImage = input.imageUrl ? sanitizeImageUrl(input.imageUrl) ?? undefined : undefined;
  const newRequest: MarketplaceRequest = {
    id: `mr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    requesterId: actor.userId,
    requesterName: actor.username,
    requesterHandle: actor.handle,
    category: input.category,
    title: input.title.trim(),
    gameName: input.gameName.trim(),
    description: input.description.trim(),
    budgetMin: Number(input.budgetMin),
    budgetMax: Number(input.budgetMax),
    currency: input.currency,
    imageUrl: safeImage,
    contactMethod: input.contactMethod.trim(),
    expiresAt: input.expiresAt,
    isActive: true,
    moderationStatus: 'pending',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const authUuid = getSupabaseUuid(actor.userId);
  if (supabase && authUuid) {
    try {
      const { data, error } = await supabase
        .from('marketplace_requests')
        .insert({
          requester_id: authUuid,
          requester_name: newRequest.requesterName,
          requester_handle: newRequest.requesterHandle,
          category: newRequest.category,
          title: newRequest.title,
          game_name: newRequest.gameName,
          description: newRequest.description,
          budget_min: newRequest.budgetMin,
          budget_max: newRequest.budgetMax,
          currency: newRequest.currency,
          image_url: newRequest.imageUrl ?? null,
          contact_method: newRequest.contactMethod,
          expires_at: toExpiresIso(newRequest.expiresAt),
          is_active: true,
          moderation_status: 'pending',
        })
        .select('id')
        .single();
      if (!error && data?.id) {
        newRequest.id = String(data.id);
      }
    } catch {
      // Fallback
    }
  }

  const nextStore: MarketplaceStoreState = {
    ...store,
    requests: [newRequest, ...store.requests],
  };
  saveMarketplaceStore(nextStore);
  return { ok: true, request: newRequest, nextStore };
}

export async function updateRequestInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  requestId: string,
  input: RequestDraftInput,
  language: Language,
): Promise<{ ok: boolean; error?: string; nextStore: MarketplaceStoreState }> {
  const target = store.requests.find((r) => r.id === requestId);
  if (!target) {
    return {
      ok: false,
      error: language === 'mn' ? 'Хүсэлт олдсонгүй.' : 'Request not found.',
      nextStore: store,
    };
  }
  if (target.requesterId !== actor.userId && !isStaffRole(actor.role)) {
    return {
      ok: false,
      error: language === 'mn' ? 'Та зөвхөн өөрийн хүсэлтийг засах эрхтэй.' : 'You can only edit your own requests.',
      nextStore: store,
    };
  }

  const validationError = validateRequestInput(input, language);
  if (validationError) {
    return { ok: false, error: validationError, nextStore: store };
  }

  const safeImage = input.imageUrl ? sanitizeImageUrl(input.imageUrl) ?? undefined : undefined;
  const updated: MarketplaceRequest = {
    ...target,
    category: input.category,
    title: input.title.trim(),
    gameName: input.gameName.trim(),
    description: input.description.trim(),
    budgetMin: Number(input.budgetMin),
    budgetMax: Number(input.budgetMax),
    currency: input.currency,
    imageUrl: safeImage,
    contactMethod: input.contactMethod.trim(),
    expiresAt: input.expiresAt,
    updatedAt: new Date().toISOString(),
  };

  const authUuid = getSupabaseUuid(actor.userId);
  if (supabase && authUuid && isUuid(requestId)) {
    try {
      await supabase
        .from('marketplace_requests')
        .update({
          category: updated.category,
          title: updated.title,
          game_name: updated.gameName,
          description: updated.description,
          budget_min: updated.budgetMin,
          budget_max: updated.budgetMax,
          currency: updated.currency,
          image_url: updated.imageUrl ?? null,
          contact_method: updated.contactMethod,
          expires_at: toExpiresIso(updated.expiresAt),
          updated_at: updated.updatedAt,
        })
        .eq('id', requestId);
    } catch {
      // Keep local update
    }
  }

  const nextStore: MarketplaceStoreState = {
    ...store,
    requests: store.requests.map((r) => (r.id === requestId ? updated : r)),
  };
  saveMarketplaceStore(nextStore);
  return { ok: true, nextStore };
}

export async function toggleRequestActiveInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  requestId: string,
): Promise<{ ok: boolean; nextStore: MarketplaceStoreState }> {
  const target = store.requests.find((r) => r.id === requestId);
  if (!target) return { ok: false, nextStore: store };
  if (target.requesterId !== actor.userId && !isStaffRole(actor.role)) {
    return { ok: false, nextStore: store };
  }

  const nextActive = !target.isActive;
  const nowIso = new Date().toISOString();
  const authUuid = getSupabaseUuid(actor.userId);
  if (supabase && authUuid && isUuid(requestId)) {
    try {
      await supabase
        .from('marketplace_requests')
        .update({ is_active: nextActive, updated_at: nowIso })
        .eq('id', requestId);
    } catch {
      // Ignore fallback
    }
  }

  const nextStore: MarketplaceStoreState = {
    ...store,
    requests: store.requests.map((r) =>
      r.id === requestId ? { ...r, isActive: nextActive, updatedAt: nowIso } : r,
    ),
  };
  saveMarketplaceStore(nextStore);
  return { ok: true, nextStore };
}

export async function deleteRequestInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  requestId: string,
): Promise<{ ok: boolean; nextStore: MarketplaceStoreState }> {
  const target = store.requests.find((r) => r.id === requestId);
  if (!target) return { ok: false, nextStore: store };
  if (target.requesterId !== actor.userId && !isStaffRole(actor.role)) {
    return { ok: false, nextStore: store };
  }

  const authUuid = getSupabaseUuid(actor.userId);
  if (supabase && authUuid && isUuid(requestId)) {
    try {
      await supabase.from('marketplace_requests').delete().eq('id', requestId);
    } catch {
      // Ignore fallback
    }
  }

  const nextStore: MarketplaceStoreState = {
    ...store,
    requests: store.requests.filter((r) => r.id !== requestId),
    offers: store.offers.filter((o) => !(o.targetType === 'request' && o.targetId === requestId)),
  };
  saveMarketplaceStore(nextStore);
  return { ok: true, nextStore };
}

export async function sendMarketplaceOfferInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  params: {
    targetType: 'listing' | 'request';
    targetId: string;
    priceOffer: number;
    currency: MarketplaceCurrency;
    message: string;
    contactMethod: string;
  },
  language: Language,
): Promise<{ ok: boolean; error?: string; nextStore: MarketplaceStoreState }> {
  const restriction = isUserRestricted(store.restrictions, actor.userId);
  if (restriction) {
    return {
      ok: false,
      error:
        language === 'mn'
          ? 'Таны харилцах эрх хязгаарлагдсан байна.'
          : 'Your marketplace privileges are restricted.',
      nextStore: store,
    };
  }
  if (!Number.isFinite(params.priceOffer) || params.priceOffer < 0) {
    return {
      ok: false,
      error: language === 'mn' ? 'Санал болгох үнэ зөв байх ёстой.' : 'Offer price must be valid.',
      nextStore: store,
    };
  }
  if (params.message.trim().length < 3 || params.contactMethod.trim().length < 3) {
    return {
      ok: false,
      error:
        language === 'mn'
          ? 'Мессеж болон холбоо барих мэдээллээ оруулна уу.'
          : 'Please enter a message and contact method.',
      nextStore: store,
    };
  }
  const credErr = validateNoSensitiveCredentials([params.message, params.contactMethod], language);
  if (credErr) {
    return { ok: false, error: credErr, nextStore: store };
  }

  const offer: MarketplaceOffer = {
    id: `mo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    targetType: params.targetType,
    targetId: params.targetId,
    senderId: actor.userId,
    senderName: actor.username,
    senderHandle: actor.handle,
    priceOffer: Number(params.priceOffer),
    currency: params.currency,
    message: params.message.trim(),
    contactMethod: params.contactMethod.trim(),
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  const authUuid = getSupabaseUuid(actor.userId);
  if (supabase && authUuid && isUuid(offer.targetId)) {
    try {
      const { data } = await supabase
        .from('marketplace_offers')
        .insert({
          target_type: offer.targetType,
          target_id: offer.targetId,
          sender_id: authUuid,
          sender_name: offer.senderName,
          sender_handle: offer.senderHandle,
          price_offer: offer.priceOffer,
          currency: offer.currency,
          message: offer.message,
          contact_method: offer.contactMethod,
        })
        .select('id')
        .single();
      if (data?.id) {
        offer.id = String(data.id);
      }
    } catch {
      // Fallback
    }
  }

  const nextStore: MarketplaceStoreState = {
    ...store,
    offers: [offer, ...store.offers],
  };
  saveMarketplaceStore(nextStore);
  return { ok: true, nextStore };
}

export function respondToOfferInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  offerId: string,
  decision: 'accepted' | 'declined',
): MarketplaceStoreState {
  const offer = store.offers.find((o) => o.id === offerId);
  if (!offer) return store;

  const isOwner =
    offer.targetType === 'listing'
      ? store.listings.some((l) => l.id === offer.targetId && l.sellerId === actor.userId)
      : store.requests.some((r) => r.id === offer.targetId && r.requesterId === actor.userId);

  if (!isOwner && !isStaffRole(actor.role)) {
    return store;
  }

  const authUuid = getSupabaseUuid(actor.userId);
  if (supabase && authUuid && isUuid(offerId)) {
    void supabase
      .from('marketplace_offers')
      .update({ status: decision })
      .eq('id', offerId);
  }

  const nextStore: MarketplaceStoreState = {
    ...store,
    offers: store.offers.map((o) => (o.id === offerId ? { ...o, status: decision } : o)),
  };
  saveMarketplaceStore(nextStore);
  return nextStore;
}

export async function reportMarketplaceTargetInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  params: {
    targetType: 'listing' | 'request';
    targetId: string;
    targetTitle: string;
    reason: string;
    details: string;
  },
  language: Language,
): Promise<{ ok: boolean; error?: string; nextStore: MarketplaceStoreState }> {
  if (params.reason.trim().length < 3 || params.details.trim().length < 5) {
    return {
      ok: false,
      error:
        language === 'mn'
          ? 'Гомдлын шалтгаан болон тайлбарыг бүрэн оруулна уу.'
          : 'Please provide a report reason and details.',
      nextStore: store,
    };
  }

  const report: MarketplaceReport = {
    id: `mrep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    targetType: params.targetType,
    targetId: params.targetId,
    targetTitle: params.targetTitle,
    reporterId: actor.userId,
    reporterName: actor.username,
    reason: params.reason.trim(),
    details: params.details.trim(),
    status: 'open',
    createdAt: new Date().toISOString(),
  };

  const authUuid = getSupabaseUuid(actor.userId);
  if (supabase && authUuid && isUuid(report.targetId)) {
    try {
      const { data } = await supabase
        .from('marketplace_reports')
        .insert({
          target_type: report.targetType,
          target_id: report.targetId,
          target_title: report.targetTitle,
          reporter_id: authUuid,
          reporter_name: report.reporterName,
          reason: report.reason,
          details: report.details,
        })
        .select('id')
        .single();
      if (data?.id) {
        report.id = String(data.id);
      }
    } catch {
      // Fallback
    }
  }

  const nextStore: MarketplaceStoreState = {
    ...store,
    reports: [report, ...store.reports],
  };
  saveMarketplaceStore(nextStore);
  return { ok: true, nextStore };
}

export function moderateListingInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  listingId: string,
  updates: {
    moderationStatus?: MarketplaceModerationStatus;
    isFeatured?: boolean;
    isActive?: boolean;
    saleStatus?: AccountSaleStatus;
    moderationNote?: string;
  },
): MarketplaceStoreState {
  if (!isStaffRole(actor.role)) return store;
  const nextStore: MarketplaceStoreState = {
    ...store,
    listings: store.listings.map((l) =>
      l.id === listingId
        ? {
            ...l,
            moderationStatus: updates.moderationStatus ?? l.moderationStatus,
            isFeatured: updates.isFeatured !== undefined ? updates.isFeatured : l.isFeatured,
            isActive: updates.isActive !== undefined ? updates.isActive : l.isActive,
            saleStatus: updates.saleStatus ?? l.saleStatus,
            moderationNote:
              updates.moderationNote !== undefined ? updates.moderationNote : l.moderationNote,
            updatedAt: new Date().toISOString(),
          }
        : l,
    ),
  };

  if (supabase && getSupabaseUuid(actor.userId) && isUuid(listingId)) {
    void supabase
      .from('marketplace_listings')
      .update({
        ...(updates.moderationStatus ? { moderation_status: updates.moderationStatus } : {}),
        ...(typeof updates.isFeatured === 'boolean' ? { is_featured: updates.isFeatured } : {}),
        ...(typeof updates.isActive === 'boolean' ? { is_active: updates.isActive } : {}),
        ...(updates.saleStatus ? { sale_status: updates.saleStatus } : {}),
        ...(updates.moderationNote !== undefined
          ? { moderation_note: updates.moderationNote }
          : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', listingId);
  }

  saveMarketplaceStore(nextStore);
  return nextStore;
}

export function moderateRequestInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  requestId: string,
  updates: {
    moderationStatus?: MarketplaceModerationStatus;
    isActive?: boolean;
    moderationNote?: string;
  },
): MarketplaceStoreState {
  if (!isStaffRole(actor.role)) return store;
  const nextStore: MarketplaceStoreState = {
    ...store,
    requests: store.requests.map((r) =>
      r.id === requestId
        ? {
            ...r,
            moderationStatus: updates.moderationStatus ?? r.moderationStatus,
            isActive: updates.isActive !== undefined ? updates.isActive : r.isActive,
            moderationNote:
              updates.moderationNote !== undefined ? updates.moderationNote : r.moderationNote,
            updatedAt: new Date().toISOString(),
          }
        : r,
    ),
  };
  if (supabase && getSupabaseUuid(actor.userId) && isUuid(requestId)) {
    void supabase
      .from('marketplace_requests')
      .update({
        ...(updates.moderationStatus ? { moderation_status: updates.moderationStatus } : {}),
        ...(typeof updates.isActive === 'boolean' ? { is_active: updates.isActive } : {}),
        ...(updates.moderationNote !== undefined
          ? { moderation_note: updates.moderationNote }
          : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', requestId);
  }

  saveMarketplaceStore(nextStore);
  return nextStore;
}

export function resolveReportInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  reportId: string,
  decision: 'reviewed' | 'dismissed',
  flagTarget?: boolean,
): MarketplaceStoreState {
  if (!isStaffRole(actor.role)) return store;
  const targetReport = store.reports.find((r) => r.id === reportId);
  if (!targetReport) return store;

  let listings = store.listings;
  let requests = store.requests;
  const flagNote = `Flagged from report: ${targetReport.reason}`;
  if (flagTarget && targetReport.targetType === 'listing') {
    listings = listings.map((l) =>
      l.id === targetReport.targetId
        ? {
            ...l,
            moderationStatus: 'flagged',
            isActive: false,
            moderationNote: flagNote,
          }
        : l,
    );
  } else if (flagTarget && targetReport.targetType === 'request') {
    requests = requests.map((r) =>
      r.id === targetReport.targetId
        ? {
            ...r,
            moderationStatus: 'flagged',
            isActive: false,
            moderationNote: flagNote,
          }
        : r,
    );
  }

  if (supabase && getSupabaseUuid(actor.userId)) {
    if (isUuid(reportId)) {
      void supabase
        .from('marketplace_reports')
        .update({ status: decision })
        .eq('id', reportId);
    }
    if (flagTarget && isUuid(targetReport.targetId)) {
      const targetTable =
        targetReport.targetType === 'listing' ? 'marketplace_listings' : 'marketplace_requests';
      void supabase
        .from(targetTable)
        .update({
          moderation_status: 'flagged',
          is_active: false,
          moderation_note: flagNote,
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetReport.targetId);
    }
  }

  const nextStore: MarketplaceStoreState = {
    ...store,
    listings,
    requests,
    reports: store.reports.map((rep) =>
      rep.id === reportId ? { ...rep, status: decision } : rep,
    ),
  };
  saveMarketplaceStore(nextStore);
  return nextStore;
}

export function toggleUserRestrictionInRepo(
  store: MarketplaceStoreState,
  actor: RepoActor,
  targetUserId: string,
  targetUsername: string,
  reason: string,
): MarketplaceStoreState {
  if (!isStaffRole(actor.role)) return store;
  const existing = store.restrictions.find((r) => r.userId === targetUserId);
  let nextRestrictions: MarketplaceUserRestriction[];
  const nowIso = new Date().toISOString();
  const nextActive = existing ? !existing.active : true;
  const nextReason = existing
    ? reason.trim() || existing.reason
    : reason.trim() || 'Marketplace policy violation';

  if (existing) {
    nextRestrictions = store.restrictions.map((r) =>
      r.userId === targetUserId
        ? {
            ...r,
            active: nextActive,
            reason: nextReason,
            restrictedBy: actor.username,
            restrictedAt: nowIso.slice(0, 10),
          }
        : r,
    );
  } else {
    nextRestrictions = [
      {
        userId: targetUserId,
        username: targetUsername,
        reason: nextReason,
        restrictedBy: actor.username,
        restrictedAt: nowIso.slice(0, 10),
        active: true,
      },
      ...store.restrictions,
    ];
  }

  const actorUuid = getSupabaseUuid(actor.userId);
  const targetUuid = getSupabaseUuid(targetUserId);
  if (supabase && actorUuid && targetUuid) {
    void supabase.from('marketplace_user_restrictions').upsert(
      {
        user_id: targetUuid,
        username: targetUsername,
        reason: nextReason,
        restricted_by: actorUuid,
        restricted_at: nowIso,
        active: nextActive,
      },
      { onConflict: 'user_id' },
    );
  }

  const nextStore: MarketplaceStoreState = {
    ...store,
    restrictions: nextRestrictions,
  };
  saveMarketplaceStore(nextStore);
  return nextStore;
}
