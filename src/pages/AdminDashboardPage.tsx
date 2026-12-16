import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Ban,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  ClipboardList,
  Database,
  Eye,
  EyeOff,
  FileWarning,
  Flag,
  MessageSquare,
  BrainCircuit,
  Save,
  RefreshCw,
  Gamepad2,
  KeyRound,
  LayoutDashboard,
  Lock,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Snowflake,
  Star,
  Trash2,
  UserPlus,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import { AccountSafetyBanner } from '../components/marketplace/MarketplaceShared';
import { GameKnowledgeAdminPanel } from '../components/admin/GameKnowledgeAdminPanel';
import { AdminModerationContentManager } from '../components/admin/AdminModerationContentManager';
import { StatusIndicator } from '../components/cards/DomainCards';
import { SeasonalAdminPanel } from '../components/seasonal/SeasonalAdminPanel';
import { EmptyState, Modal, Tabs } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { askAdminAi, buildRealAdminSnapshot, loadAiTelemetry } from '../lib/aiService';
import { formatMarketplacePrice } from '../lib/marketplaceSecurity';
import { getRolePermissions, isStaffAccessRole } from '../lib/rbac';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AccessRole,
  AccountSaleStatus,
  BuildReviewStatus,
  GenshinBuild,
  MarketplaceListing,
  MarketplaceRequest,
} from '../types/loreverse';

type AdminSectionId =
  | 'overview'
  | 'adminAi'
  | 'users'
  | 'gameMgmt'
  | 'gameKnowledge'
  | 'marketplaceListings'
  | 'requestsMgmt'
  | 'accountSales'
  | 'reportsModeration'
  | 'aiStats'
  | 'settings'
  | 'ownerControl'
  | 'postSettings'
  | 'communitySettings'
  | 'adRequests'
  | 'adSettings'
  | 'aiSettings'
  | 'contactCenter';

interface AdminAiMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: 'live-edge' | 'grounded-local';
  citations?: Array<{ title: string; url: string }>;
  createdAt: string;
}

const ALL_REVIEW_STATUSES: BuildReviewStatus[] = [
  'Draft',
  'Pending Review',
  'In Review',
  'Published',
  'Changes Requested',
  'Rejected',
  'Outdated',
];

const RBAC_ROLES_ORDER: AccessRole[] = [
  'owner',
  'admin',
  'editor',
  'moderator',
  'user',
  'guest',
];

export function AdminDashboardPage() {
  const {
    previewRole,
    setPreviewRole,
    effectiveRole,
    rolePermissions,
    isAuthenticated,
    authUser,
    globalAccounts,
    moderators,
    appointModerator,
    removeModerator,
    games,
    builds,
    updateBuildReviewStatus,
    openBuildDetails,
    openGameDetails,
    marketplaceListings,
    marketplaceRequests,
    marketplaceReports,
    marketplaceRestrictions,
    moderateMarketplaceListing,
    deleteMarketplaceListing,
    moderateMarketplaceRequest,
    deleteMarketplaceRequest,
    resolveMarketplaceReport,
    toggleMarketplaceUserRestriction,
    auditLogs,
    aiUsageLogs,
    systemAlerts,
    liveUserStats,
    refreshAiTelemetry,
    resolveSystemAlertEntry,
    language,
    isSeasonalActive,
    t,
  } = useApp();

  const [activeSection, setActiveSection] = useState<AdminSectionId>('overview');

  // Admin AI state
  const [adminAiInput, setAdminAiInput] = useState('');
  const [adminAiSending, setAdminAiSending] = useState(false);
  const [adminAiMessages, setAdminAiMessages] = useState<AdminAiMessage[]>([]);
  const [adminAiError, setAdminAiError] = useState<string | null>(null);
  const adminAiThreadRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    adminAiThreadRef.current?.scrollTo({ top: adminAiThreadRef.current.scrollHeight, behavior: 'smooth' });
  }, [adminAiMessages.length, adminAiSending]);

  // Users / Staff form state
  const [userSearch, setUserSearch] = useState('');
  const [modUsername, setModUsername] = useState('');
  const [modEmail, setModEmail] = useState('');
  const [modRole, setModRole] = useState<'moderator' | 'editor' | 'admin'>('moderator');

  // Live owner controls: sourced from the protected Supabase staff roster.
  const [staffRoster, setStaffRoster] = useState<Array<{
    user_id: string;
    role: AccessRole;
    active: boolean;
    created_at: string;
    username: string;
    display_name: string;
  }>>([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [staffNotice, setStaffNotice] = useState<string | null>(null);
  const [staffUserId, setStaffUserId] = useState('');
  const [staffRole, setStaffRole] = useState<'admin' | 'editor' | 'moderator'>('moderator');
  const [staffSaving, setStaffSaving] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState<Array<{
    id: string; username: string; display_name: string | null; role: string;
    created_at: string; last_active_at: string;
  }>>([]);
  const [ownerPanelError, setOwnerPanelError] = useState<string | null>(null);
  const [ownerPanelNotice, setOwnerPanelNotice] = useState<string | null>(null);
  const [communityPosts, setCommunityPosts] = useState<Array<{
    id: string; author_id: string; game_slug: string; category: string;
    body: string; status: 'published' | 'hidden' | 'removed'; created_at: string;
  }>>([]);
  const [communityServers, setCommunityServers] = useState<Array<{
    id: string; name: string; description: string; owner_id: string;
    is_public: boolean; created_at: string;
  }>>([]);
  const [adRequests, setAdRequests] = useState<Array<{
    id: string; advertiser_id: string; advertiser_name: string; contact_email: string;
    title: string; description: string; image_url: string; target_url: string;
    placement: 'featured' | 'standard'; start_date: string | null; end_date: string | null;
    status: 'pending' | 'approved' | 'rejected' | 'expired'; admin_note: string;
    created_at: string;
  }>>([]);
  const [advertisements, setAdvertisements] = useState<Array<{
    id: string; advertiser_id: string | null; title: string; image_url: string | null;
    target_url: string | null; placement: 'homepage' | 'anime' | 'games' | 'manga' | 'sidebar';
    starts_at: string | null; ends_at: string | null;
    status: 'pending' | 'approved' | 'rejected' | 'paused' | 'expired';
    price_amount: number; currency: string; created_at: string;
  }>>([]);
  const [newAdTitle, setNewAdTitle] = useState('');
  const [newAdImage, setNewAdImage] = useState('');
  const [newAdUrl, setNewAdUrl] = useState('');
  const [newAdPlacement, setNewAdPlacement] = useState<'homepage' | 'anime' | 'games' | 'manga' | 'sidebar'>('homepage');
  const [newAdPrice, setNewAdPrice] = useState('0');
  const [creatingAd, setCreatingAd] = useState(false);
  type SiteAiSettings = {
    ai_enabled: boolean; primary_provider: 'gemini' | 'openai';
    fallback_provider: 'gemini' | 'openai' | 'none';
    gemini_fast_model: string; gemini_standard_model: string; gemini_complex_model: string;
    openai_fast_model: string; openai_standard_model: string; openai_complex_model: string;
    enable_web_search: boolean; guest_daily_limit: number; system_prompt: string;
  };
  const DEFAULT_AI_SETTINGS: SiteAiSettings = {
    ai_enabled: true, primary_provider: 'gemini', fallback_provider: 'openai',
    gemini_fast_model: 'gemini-4-hydrogen', gemini_standard_model: 'gemini-4-hydrogen',
    gemini_complex_model: 'gemini-4-hydrogen', openai_fast_model: 'gpt-4o-mini',
    openai_standard_model: 'gpt-4o-mini', openai_complex_model: 'gpt-4o-mini',
    enable_web_search: true, guest_daily_limit: 5, system_prompt: '',
  };
  const [aiSettings, setAiSettings] = useState<SiteAiSettings>(DEFAULT_AI_SETTINGS);
  const [aiSettingsLoading, setAiSettingsLoading] = useState(false);
  const [aiSettingsSaving, setAiSettingsSaving] = useState(false);
  const [contactFeedback, setContactFeedback] = useState<Array<any>>([]);
  const [contactBugs, setContactBugs] = useState<Array<any>>([]);
  const [contactTickets, setContactTickets] = useState<Array<any>>([]);
  const [contactLoading, setContactLoading] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactNotice, setContactNotice] = useState<string | null>(null);
  const [ticketReplyDrafts, setTicketReplyDrafts] = useState<Record<string, string>>({});
  const [contactFilter, setContactFilter] = useState<'all' | 'pending'>('all');
  const [restrictUserId, setRestrictUserId] = useState('');
  const [restrictUsername, setRestrictUsername] = useState('');
  const [restrictReason, setRestrictReason] = useState('');

  // Game Management / Build Queue state
  const [gameSearch, setGameSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [reviewingBuild, setReviewingBuild] = useState<GenshinBuild | null>(null);
  const [reviewNote, setReviewNote] = useState('');

  // Marketplace Listings & Accounts & Requests filters
  const [listingTab, setListingTab] = useState<'all' | 'new_today' | 'pending' | 'reported'>('all');
  const [listingSearch, setListingSearch] = useState('');
  const [requestFilter, setRequestFilter] = useState<'all' | 'new_today' | 'pending' | 'reported'>('all');
  const [requestSearch, setRequestSearch] = useState('');
  const [accountSaleFilter, setAccountSaleFilter] = useState<'all' | AccountSaleStatus | 'pending'>('all');
  const [accountSearch, setAccountSearch] = useState('');
  const [reportTargetFilter, setReportTargetFilter] = useState<string | null>(null);

  // Inspection & Zoom Modals
  const [inspectingListing, setInspectingListing] = useState<MarketplaceListing | null>(null);
  const [inspectingRequest, setInspectingRequest] = useState<MarketplaceRequest | null>(null);
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);

  useEffect(() => {
    const staffClient = supabase;
    let active = true;
    if (effectiveRole !== 'owner' || !staffClient) {
      setStaffRoster([]);
      return () => { active = false; };
    }

    const loadStaffRoster = async () => {
      setStaffLoading(true);
      setStaffError(null);
      const { data, error } = await staffClient
        .from('staff_members')
        .select('user_id, role, active, created_at')
        .order('created_at', { ascending: true });

      if (!active) return;
      if (error) {
        setStaffError(error.message);
        setStaffLoading(false);
        return;
      }

      const rows = (data ?? []) as Array<{
        user_id: string; role: AccessRole; active: boolean; created_at: string;
      }>;
      const ids = rows.map((row) => row.user_id);
      let profiles: Array<{ id: string; username: string | null; display_name: string | null }> = [];
      if (ids.length) {
        const profileResult = await staffClient
          .from('profiles')
          .select('id, username, display_name')
          .in('id', ids);
        if (!active) return;
        if (!profileResult.error) profiles = profileResult.data ?? [];
      }
      const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
      setStaffRoster(rows.map((row) => {
        const profile = profileById.get(row.user_id);
        return {
          ...row,
          username: profile?.username ?? '',
          display_name: profile?.display_name ?? '',
        };
      }));
      setStaffLoading(false);
    };

    void loadStaffRoster();
    return () => { active = false; };
  }, [effectiveRole]);

  useEffect(() => {
    const usersClient = supabase;
    let active = true;
    if (effectiveRole !== 'owner' || !usersClient) {
      setRegisteredUsers([]);
      return () => { active = false; };
    }
    void usersClient
      .from('profiles')
      .select('id, username, display_name, role, created_at, last_active_at')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setOwnerPanelError(error.message);
          return;
        }
        setRegisteredUsers((data ?? []) as typeof registeredUsers);
      });
    return () => { active = false; };
  }, [effectiveRole]);

  useEffect(() => {
    const ownerPanelClient = supabase;
    let active = true;
    if (effectiveRole !== 'owner' || !ownerPanelClient) return () => { active = false; };
    const load = async () => {
      setOwnerPanelError(null);
      if (activeSection === 'postSettings') {
        const { data, error } = await ownerPanelClient
          .from('community_posts')
          .select('id, author_id, game_slug, category, body, status, created_at')
          .order('created_at', { ascending: false }).limit(100);
        if (!active) return;
        if (error) setOwnerPanelError(error.message);
        else setCommunityPosts((data ?? []) as typeof communityPosts);
      } else if (activeSection === 'communitySettings') {
        const { data, error } = await ownerPanelClient
          .from('community_servers')
          .select('id, name, description, owner_id, is_public, created_at')
          .order('created_at', { ascending: false }).limit(100);
        if (!active) return;
        if (error) setOwnerPanelError(error.message);
        else setCommunityServers((data ?? []) as typeof communityServers);
      } else if (activeSection === 'adRequests') {
        const { data, error } = await ownerPanelClient
          .from('advertisement_requests')
          .select('id, advertiser_id, advertiser_name, contact_email, title, description, image_url, target_url, placement, start_date, end_date, status, admin_note, created_at')
          .order('created_at', { ascending: false }).limit(100);
        if (!active) return;
        if (error) setOwnerPanelError(error.message);
        else setAdRequests((data ?? []) as typeof adRequests);
      } else if (activeSection === 'adSettings') {
        const { data, error } = await ownerPanelClient
          .from('advertisements')
          .select('id, advertiser_id, title, image_url, target_url, placement, starts_at, ends_at, status, price_amount, currency, created_at')
          .order('created_at', { ascending: false }).limit(100);
        if (!active) return;
        if (error) setOwnerPanelError(error.message);
        else setAdvertisements((data ?? []) as typeof advertisements);
      }
    };
    void load();
    return () => { active = false; };
  }, [effectiveRole, activeSection]);

  useEffect(() => {
    const aiSettingsClient = supabase;
    let active = true;
    if (effectiveRole !== 'owner' || activeSection !== 'aiSettings' || !aiSettingsClient) return () => { active = false; };
    setAiSettingsLoading(true);
    void aiSettingsClient.from('site_ai_settings').select('ai_enabled, primary_provider, fallback_provider, gemini_fast_model, gemini_standard_model, gemini_complex_model, openai_fast_model, openai_standard_model, openai_complex_model, enable_web_search, guest_daily_limit, system_prompt').eq('id', 1).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setOwnerPanelError(error.message);
        else if (data) setAiSettings({ ...DEFAULT_AI_SETTINGS, ...data } as SiteAiSettings);
        setAiSettingsLoading(false);
      });
    return () => { active = false; };
  }, [effectiveRole, activeSection]);

  useEffect(() => {
    const contactClient = supabase;
    let active = true;
    if (effectiveRole !== 'owner' || activeSection !== 'contactCenter' || !contactClient) return () => { active = false; };
    const loadContact = async () => {
      setContactLoading(true);
      setContactError(null);
      const [feedbackRes, bugRes, ticketRes] = await Promise.all([
        contactClient.from('app_feedback').select('id, ticket_number, user_id, category, title, description, app_section, status, admin_reply, created_at').order('created_at', { ascending: false }).limit(100),
        contactClient.from('bug_reports').select('id, user_id, title, description, page_url, expected_result, actual_result, severity, status, review_note, created_at').order('created_at', { ascending: false }).limit(100),
        contactClient.from('support_tickets').select('id, ticket_number, user_id, category, subject, initial_message, status, priority, assigned_to, created_at, support_ticket_replies(id, sender_id, message, is_staff, created_at)').order('created_at', { ascending: false }).limit(100),
      ]);
      if (!active) return;
      const errors = [feedbackRes.error, bugRes.error, ticketRes.error].filter(Boolean);
      if (errors.length) setContactError(errors.map((e) => e?.message).join(' · '));
      setContactFeedback(feedbackRes.data ?? []);
      setContactBugs(bugRes.data ?? []);
      setContactTickets(ticketRes.data ?? []);
      setContactLoading(false);
    };
    void loadContact();
    return () => { active = false; };
  }, [effectiveRole, activeSection]);

  const saveAiSettings = async () => {
    if (effectiveRole !== 'owner' || !supabase) return;
    setAiSettingsSaving(true);
    setOwnerPanelError(null);
    const { error } = await supabase.from('site_ai_settings').update({
      ...aiSettings,
      guest_daily_limit: Math.max(0, Math.min(100, Number(aiSettings.guest_daily_limit) || 0)),
      updated_by: authUser?.id ?? null,
      updated_at: new Date().toISOString(),
    }).eq('id', 1);
    if (error) setOwnerPanelError(error.message);
    else setOwnerPanelNotice('AI тохиргоо хадгалагдлаа. Нууц түлхүүрүүд сервер дээр хэвээр байна.');
    setAiSettingsSaving(false);
  };

  const updateFeedback = async (id: string, status: string, admin_reply?: string) => {
    if (effectiveRole !== 'owner' || !supabase) return;
    const { error } = await supabase.from('app_feedback').update({
      status, admin_reply: admin_reply ?? null, reviewed_by: authUser?.id ?? null,
      reviewed_at: new Date().toISOString(),
    }).eq('id', id);
    if (error) setContactError(error.message);
    else {
      setContactFeedback((rows) => rows.map((row) => row.id === id ? { ...row, status, admin_reply: admin_reply ?? null } : row));
      setContactNotice('Санал хүсэлтийн төлөв хадгалагдлаа.');
    }
  };

  const updateBugReport = async (id: string, status: string) => {
    if (effectiveRole !== 'owner' || !supabase) return;
    const { error } = await supabase.from('bug_reports').update({
      status, reviewed_by: authUser?.id ?? null, updated_at: new Date().toISOString(),
    }).eq('id', id);
    if (error) setContactError(error.message);
    else {
      setContactBugs((rows) => rows.map((row) => row.id === id ? { ...row, status } : row));
      setContactNotice('Алдааны мэдээллийн төлөв хадгалагдлаа.');
    }
  };

  const updateTicketStatus = async (id: string, status: string) => {
    if (effectiveRole !== 'owner' || !supabase) return;
    const { error } = await supabase.from('support_tickets').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) setContactError(error.message);
    else {
      setContactTickets((rows) => rows.map((row) => row.id === id ? { ...row, status } : row));
      setContactNotice('Support хүсэлтийн төлөв хадгалагдлаа.');
    }
  };

  const sendTicketReply = async (ticketId: string) => {
    const message = (ticketReplyDrafts[ticketId] ?? '').trim();
    if (effectiveRole !== 'owner' || !supabase || !authUser || !message) return;
    const { error } = await supabase.from('support_ticket_replies').insert({
      ticket_id: ticketId, sender_id: authUser.id, message, is_staff: true,
    });
    if (error) {
      setContactError(error.message);
      return;
    }
    const { error: updateError } = await supabase.from('support_tickets').update({
      status: 'waiting_user', updated_at: new Date().toISOString(), last_reply_at: new Date().toISOString(),
    }).eq('id', ticketId);
    if (updateError) setContactError(updateError.message);
    else {
      setTicketReplyDrafts((drafts) => ({ ...drafts, [ticketId]: '' }));
      setContactTickets((rows) => rows.map((row) => row.id === ticketId ? {
        ...row, status: 'waiting_user',
        support_ticket_replies: [...(row.support_ticket_replies ?? []), {
          id: crypto.randomUUID(), sender_id: authUser.id, message, is_staff: true, created_at: new Date().toISOString(),
        }],
      } : row));
      setContactNotice('Хариу хэрэглэгчид илгээгдлээ.');
    }
  };

  const updateCommunityPostStatus = async (id: string, status: 'published' | 'hidden' | 'removed') => {
    if (effectiveRole !== 'owner' || !supabase) return;
    const { error } = await supabase.from('community_posts').update({ status }).eq('id', id);
    if (error) setOwnerPanelError(error.message);
    else {
      setCommunityPosts((rows) => rows.map((row) => row.id === id ? { ...row, status } : row));
      setOwnerPanelNotice('Постын төлөв шинэчлэгдлээ.');
    }
  };

  const updateCommunityVisibility = async (id: string, is_public: boolean) => {
    if (effectiveRole !== 'owner' || !supabase) return;
    const { error } = await supabase.from('community_servers').update({ is_public }).eq('id', id);
    if (error) setOwnerPanelError(error.message);
    else {
      setCommunityServers((rows) => rows.map((row) => row.id === id ? { ...row, is_public } : row));
      setOwnerPanelNotice('Community харагдах тохиргоо хадгалагдлаа.');
    }
  };

  const reviewAdvertisementRequest = async (request: (typeof adRequests)[number], approve: boolean) => {
    if (effectiveRole !== 'owner' || !supabase || !authUser) return;
    setOwnerPanelError(null);
    setOwnerPanelNotice(null);
    if (approve) {
      const { error: adError } = await supabase.from('advertisements').insert({
        advertiser_id: request.advertiser_id,
        title: request.title,
        image_url: request.image_url,
        target_url: request.target_url,
        placement: request.placement === 'featured' ? 'homepage' : 'sidebar',
        starts_at: request.start_date ? new Date(request.start_date).toISOString() : null,
        ends_at: request.end_date ? new Date(request.end_date + 'T23:59:59.000Z').toISOString() : null,
        status: 'approved',
        price_amount: 0,
        currency: 'MNT',
      });
      if (adError) {
        setOwnerPanelError(adError.message);
        return;
      }
    }
    const { error } = await supabase.from('advertisement_requests').update({
      status: approve ? 'approved' : 'rejected',
      reviewed_by: authUser.id,
      reviewed_at: new Date().toISOString(),
      admin_note: approve ? 'Approved and published by owner.' : 'Rejected by owner.',
    }).eq('id', request.id).eq('status', 'pending');
    if (error) setOwnerPanelError(error.message);
    else {
      setAdRequests((rows) => rows.map((row) => row.id === request.id
        ? { ...row, status: approve ? 'approved' : 'rejected', admin_note: approve ? 'Approved and published by owner.' : 'Rejected by owner.' }
        : row));
      setOwnerPanelNotice(approve ? 'Зарын хүсэлт зөвшөөрөгдөж, зар үүслээ.' : 'Зарын хүсэлт татгалзагдлаа.');
    }
  };

  const createAdvertisement = async (event: React.FormEvent) => {
    event.preventDefault();
    if (effectiveRole !== 'owner' || !supabase || !newAdTitle.trim() || !/^https:\/\//i.test(newAdUrl.trim())) return;
    if (newAdImage.trim() && !/^https:\/\//i.test(newAdImage.trim())) {
      setOwnerPanelError('Зургийн холбоос HTTPS байх ёстой.');
      return;
    }
    setCreatingAd(true);
    setOwnerPanelError(null);
    const { data, error } = await supabase.from('advertisements').insert({
      title: newAdTitle.trim(),
      image_url: newAdImage.trim() || null,
      target_url: newAdUrl.trim(),
      placement: newAdPlacement,
      status: 'approved',
      price_amount: Math.max(0, Number(newAdPrice) || 0),
      currency: 'MNT',
      advertiser_id: authUser?.id ?? null,
    }).select('id, advertiser_id, title, image_url, target_url, placement, starts_at, ends_at, status, price_amount, currency, created_at').single();
    if (error) setOwnerPanelError(error.message);
    else {
      setAdvertisements((rows) => [data as (typeof advertisements)[number], ...rows]);
      setNewAdTitle('');
      setNewAdImage('');
      setNewAdUrl('');
      setNewAdPrice('0');
      setOwnerPanelNotice('Шинэ зар үүслээ.');
    }
    setCreatingAd(false);
  };

  const updateAdvertisement = async (
    id: string,
    updates: Partial<Pick<(typeof advertisements)[number], 'status' | 'placement' | 'price_amount'>>,
  ) => {
    if (effectiveRole !== 'owner' || !supabase) return;
    const { error } = await supabase.from('advertisements').update(updates).eq('id', id);
    if (error) setOwnerPanelError(error.message);
    else {
      setAdvertisements((rows) => rows.map((row) => row.id === id ? { ...row, ...updates } : row));
      setOwnerPanelNotice('Зарын тохиргоо хадгалагдлаа.');
    }
  };

  const saveStaffRole = async (userId: string, role: 'admin' | 'editor' | 'moderator') => {
    if (effectiveRole !== 'owner' || !supabase || !userId) return;
    setStaffSaving(true);
    setStaffError(null);
    setStaffNotice(null);
    const { error } = await supabase
      .from('staff_members')
      .upsert({ user_id: userId, role, active: true }, { onConflict: 'user_id' });
    if (error) setStaffError(error.message);
    else {
      setStaffNotice('Staff role saved.');
      const { data } = await supabase
        .from('staff_members')
        .select('user_id, role, active, created_at')
        .order('created_at', { ascending: true });
      const rows = data ?? [];
      const ids = rows.map((row) => row.user_id);
      const profileResult = ids.length
        ? await supabase.from('profiles').select('id, username, display_name').in('id', ids)
        : { data: [] };
      const profileById = new Map((profileResult.data ?? []).map((profile) => [profile.id, profile]));
      setStaffRoster(rows.map((row) => ({
        ...row,
        username: profileById.get(row.user_id)?.username ?? '',
        display_name: profileById.get(row.user_id)?.display_name ?? '',
      })));
      setStaffUserId('');
    }
    setStaffSaving(false);
  };

  const deactivateStaff = async (userId: string) => {
    if (effectiveRole !== 'owner' || !supabase) return;
    const target = staffRoster.find((row) => row.user_id === userId);
    if (!target || target.role === 'owner') return;
    setStaffSaving(true);
    setStaffError(null);
    setStaffNotice(null);
    const { error } = await supabase
      .from('staff_members')
      .update({ active: false })
      .eq('user_id', userId);
    if (error) setStaffError(error.message);
    else {
      setStaffRoster((current) => current.map((row) =>
        row.user_id === userId ? { ...row, active: false } : row,
      ));
      setStaffNotice('Staff access deactivated.');
    }
    setStaffSaving(false);
  };

  const handleAddStaff = (event: React.FormEvent) => {
    event.preventDefault();
    const id = staffUserId.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      setStaffError('Enter a valid Supabase user UUID.');
      return;
    }
    void saveStaffRole(id, staffRole);
  };

  const todayKey = new Date().toISOString().slice(0, 10);

  const reportedTargetIds = useMemo(() => {
    const set = new Set<string>();
    for (const r of marketplaceReports) {
      set.add(r.targetId);
    }
    return set;
  }, [marketplaceReports]);

  const reportCountByTarget = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of marketplaceReports) {
      map.set(r.targetId, (map.get(r.targetId) ?? 0) + 1);
    }
    return map;
  }, [marketplaceReports]);

  const snapshot = useMemo(() => {
    const telemetry = loadAiTelemetry();
    return buildRealAdminSnapshot({
      totalUsers: liveUserStats.totalUsers,
      activeUsers7d: liveUserStats.activeUsers7d,
      gamesCount: games.length,
      listings: marketplaceListings,
      requests: marketplaceRequests,
      reports: marketplaceReports,
      telemetry: {
        usageLogs: aiUsageLogs.length > 0 ? aiUsageLogs : telemetry.usageLogs,
        systemAlerts: systemAlerts.length > 0 ? systemAlerts : telemetry.systemAlerts,
      },
      dataSource: liveUserStats.source,
    });
  }, [
    liveUserStats,
    games.length,
    marketplaceListings,
    marketplaceRequests,
    marketplaceReports,
    aiUsageLogs,
    systemAlerts,
  ]);

  const filteredQueue = useMemo(() => {
    if (statusFilter === 'all') return builds;
    return builds.filter((b) => b.status === statusFilter);
  }, [builds, statusFilter]);

  const filteredGames = useMemo(() => {
    const q = gameSearch.trim().toLowerCase();
    if (!q) return games;
    return games.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.developer.toLowerCase().includes(q) ||
        g.genre[language].toLowerCase().includes(q),
    );
  }, [games, gameSearch, language]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return globalAccounts;
    return globalAccounts.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.handle.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q),
    );
  }, [globalAccounts, userSearch]);

  const filteredListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    return marketplaceListings.filter((item) => {
      if (listingTab === 'new_today' && !item.createdAt.startsWith(todayKey)) return false;
      if (listingTab === 'pending' && item.moderationStatus !== 'pending') return false;
      if (listingTab === 'reported' && !reportedTargetIds.has(item.id)) return false;
      if (!q) return true;
      return `${item.title} ${item.gameName} ${item.sellerName} ${item.category} ${item.description}`
        .toLowerCase()
        .includes(q);
    });
  }, [marketplaceListings, listingTab, listingSearch, todayKey, reportedTargetIds]);

  const filteredRequests = useMemo(() => {
    const q = requestSearch.trim().toLowerCase();
    return marketplaceRequests.filter((req) => {
      if (requestFilter === 'new_today' && !req.createdAt.startsWith(todayKey)) return false;
      if (requestFilter === 'pending' && req.moderationStatus !== 'pending') return false;
      if (requestFilter === 'reported' && !reportedTargetIds.has(req.id)) return false;
      if (!q) return true;
      return `${req.id} ${req.title} ${req.gameName} ${req.requesterName} ${req.description}`
        .toLowerCase()
        .includes(q);
    });
  }, [marketplaceRequests, requestFilter, requestSearch, todayKey, reportedTargetIds]);

  const accountListings = useMemo(
    () => marketplaceListings.filter((l) => l.category === 'account'),
    [marketplaceListings],
  );

  const filteredAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    return accountListings.filter((acc) => {
      if (accountSaleFilter === 'pending' && acc.moderationStatus !== 'pending') return false;
      if (
        accountSaleFilter !== 'all' &&
        accountSaleFilter !== 'pending' &&
        (acc.saleStatus ?? 'available') !== accountSaleFilter
      ) {
        return false;
      }
      if (!q) return true;
      return `${acc.title} ${acc.gameName} ${acc.sellerName} ${acc.serverRegion ?? ''} ${acc.accountRank ?? ''} ${acc.characterSkinDetails ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [accountListings, accountSaleFilter, accountSearch]);

  const visibleReports = useMemo(() => {
    if (!reportTargetFilter) return marketplaceReports;
    return marketplaceReports.filter((r) => r.targetId === reportTargetFilter);
  }, [marketplaceReports, reportTargetFilter]);

  /* RBAC Gate: only Owner, Admin, Editor, Moderator may enter */
  if (!isStaffAccessRole(effectiveRole) || !rolePermissions.canAccessAdminDashboard) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[var(--accent-border)] bg-[var(--bg-surface)] p-6 text-center sm:p-8">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
          <Lock className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
          {t.admin.restrictedTitle}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {t.admin.restrictedDesc}
        </p>
        {!isSupabaseConfigured && (
          <>
            <p className="mt-4 text-xs text-[var(--text-muted)]">
              {t.admin.switchRoleHint}{' '}
              <span className="font-semibold text-[var(--text-primary)]">
                {effectiveRole.toUpperCase()}
              </span>
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewRole('moderator')}
                className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)]"
              >
                {t.controls.roleModerator}
              </button>
              <button
                type="button"
                onClick={() => setPreviewRole('editor')}
                className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)]"
              >
                {t.controls.roleEditor}
              </button>
              <button
                type="button"
                onClick={() => setPreviewRole('admin')}
                className="min-h-[42px] rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                {t.controls.roleAdmin}
              </button>
              <button
                type="button"
                onClick={() => setPreviewRole('owner')}
                className="min-h-[42px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent-primary)]"
              >
                {t.controls.roleOwner}
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  const navItems: Array<{
    id: AdminSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'overview', label: t.adminHub.sections.overview, icon: LayoutDashboard },
    { id: 'adminAi', label: t.adminHub.sections.adminAi, icon: Bot },
    { id: 'users', label: t.adminHub.sections.users, icon: Users, badge: liveUserStats.totalUsers ?? globalAccounts.length },
    { id: 'gameMgmt', label: t.adminHub.sections.gameMgmt, icon: Gamepad2, badge: games.length },
    { id: 'gameKnowledge', label: 'Тоглоомын Guide / Build', icon: BookOpen },
    {
      id: 'marketplaceListings',
      label: t.adminHub.sections.marketplaceListings,
      icon: ShoppingBag,
      badge: snapshot.pendingListings > 0 ? snapshot.pendingListings : marketplaceListings.length,
    },
    {
      id: 'requestsMgmt',
      label: t.adminHub.sections.requestsMgmt,
      icon: ClipboardList,
      badge: marketplaceRequests.length,
    },
    {
      id: 'accountSales',
      label: t.adminHub.sections.accountSales,
      icon: KeyRound,
      badge: accountListings.length,
    },
    {
      id: 'reportsModeration',
      label: t.adminHub.sections.reportsModeration,
      icon: Flag,
      badge: snapshot.openReportsCount,
    },
    {
      id: 'aiStats',
      label: t.adminHub.sections.aiStats,
      icon: Activity,
      badge: snapshot.unresolvedAlertsCount,
    },
    { id: 'settings', label: t.adminHub.sections.settings, icon: Settings },
    ...(effectiveRole === 'owner'
      ? [
          { id: 'ownerControl' as const, label: 'Эзэмшигч / Эрх', icon: ShieldCheck },
          { id: 'postSettings' as const, label: 'Пост тохиргоо', icon: ClipboardList },
          { id: 'communitySettings' as const, label: 'Community тохиргоо', icon: Users },
          { id: 'adRequests' as const, label: 'Зарын хүсэлт', icon: FileWarning, badge: adRequests.filter((item) => item.status === 'pending').length },
          { id: 'adSettings' as const, label: 'Зарын тохиргоо', icon: Settings, badge: advertisements.length },
          { id: 'aiSettings' as const, label: 'Сайтын AI тохиргоо', icon: BrainCircuit },
          { id: 'contactCenter' as const, label: 'Харилцах төв', icon: MessageSquare, badge: contactFeedback.filter((x) => x.status === 'pending').length + contactBugs.filter((x) => x.status === 'open').length + contactTickets.filter((x) => x.status === 'open' || x.status === 'in_progress').length },
        ]
      : []),
  ];

  const handleAppoint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modUsername.trim() || !modEmail.trim()) return;
    appointModerator(modUsername, modEmail, modRole);
    setModUsername('');
    setModEmail('');
  };

  const applyReviewDecision = (nextStatus: BuildReviewStatus) => {
    if (!reviewingBuild) return;
    updateBuildReviewStatus(reviewingBuild.id, nextStatus, reviewNote);
    setReviewNote('');
    setReviewingBuild(null);
  };

  const handleSendAdminAi = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || adminAiSending) return;
    setAdminAiError(null);
    setAdminAiSending(true);
    setAdminAiInput('');

    const userMsg: AdminAiMessage = {
      id: `aai-u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    setAdminAiMessages((prev) => [...prev, userMsg]);

    try {
      const res = await askAdminAi({
        question: trimmed,
        language,
        actorRole: effectiveRole,
        isAuthenticated,
        snapshot,
        alerts: systemAlerts,
        history: [...adminAiMessages, userMsg].slice(-8).map((message) => ({
          role: message.role,
          content: message.text,
        })),
      });
      void refreshAiTelemetry();

      if (!res.ok || !res.answer) {
        setAdminAiError(res.error ?? 'Admin AI хариу өгөх боломжгүй байна.');
        setAdminAiInput(trimmed);
        return;
      }

      setAdminAiMessages((prev) => [
        ...prev,
        {
          id: `aai-a-${Date.now()}`,
          role: 'assistant',
          text: res.answer!,
          mode: res.mode,
          citations: res.citations ?? [],
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch (error) {
      setAdminAiError(error instanceof Error ? error.message : 'Admin AI хүсэлтийг боловсруулах үед алдаа гарлаа.');
      setAdminAiInput(trimmed);
    } finally {
      setAdminAiSending(false);
    }
  };

  const jumpToTargetReports = (targetId: string) => {
    setReportTargetFilter(targetId);
    setInspectingListing(null);
    setInspectingRequest(null);
    setActiveSection('reportsModeration');
  };

  const adminAiPrompts = [
    t.adminHub.adminAiPrompts.todayListings,
    t.adminHub.adminAiPrompts.pendingListings,
    t.adminHub.adminAiPrompts.requestsCount,
    t.adminHub.adminAiPrompts.accountSalesCount,
    t.adminHub.adminAiPrompts.topGame,
    t.adminHub.adminAiPrompts.mostReported,
    t.adminHub.adminAiPrompts.recentErrors,
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {t.admin.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.admin.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {isSeasonalActive && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--winter-gold-border)] bg-[var(--winter-gold-soft)] px-3 py-1.5 font-semibold text-[var(--winter-gold)]">
              <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.seasonal.badgeLabel}</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[var(--text-secondary)]">
            <Database className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>
              {t.adminHub.dataSourceLabel}:{' '}
              <strong className="font-mono-num text-[var(--text-primary)]">
                {snapshot.dataSource}
              </strong>
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 font-semibold text-[var(--accent-primary)]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>{effectiveRole.toUpperCase()}</span>
          </span>
        </div>
      </div>

      {/* Mobile Horizontal Navigation Strip (< lg) */}
      <div className="flex gap-2 overflow-x-auto pb-2 lg:hidden" role="tablist" aria-label="Admin sections">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveSection(item.id)}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{item.label}</span>
              {typeof item.badge === 'number' && (
                <span
                  className={`font-mono-num text-[11px] ${
                    active ? 'text-white/90' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Split Shell: Desktop Left Rail + Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block xl:col-span-2">
          <nav
            aria-label="Admin Dashboard Sections"
            className="sticky top-20 space-y-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)] border border-[var(--accent-border)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && (
                    <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 space-y-6 lg:col-span-9 xl:col-span-10">
          {/* OWNER CONTROL PANEL — only visible to the database-verified owner */}
          {activeSection === 'ownerControl' && effectiveRole === 'owner' && (
            <section className="space-y-5 rounded-xl border border-[var(--accent-border)] bg-[var(--bg-surface)] p-4 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-[var(--accent-soft)] p-3 text-[var(--accent-primary)]">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">Owner Controls</h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Manage platform staff access. Changes are saved to the protected Supabase staff roster.
                  </p>
                </div>
              </div>

              {staffError && (
                <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                  {staffError}
                </div>
              )}
              {staffNotice && (
                <div role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
                  {staffNotice}
                </div>
              )}

              <form onSubmit={handleAddStaff} className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-hairline)] p-4 sm:grid-cols-12">
                <div className="sm:col-span-7">
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]" htmlFor="staff-user-id">
                    Бүртгэлтэй хэрэглэгч сонгох
                  </label>
                  <select
                    id="staff-user-id"
                    value={staffUserId}
                    onChange={(event) => setStaffUserId(event.target.value)}
                    className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
                  >
                    <option value="">Хэрэглэгч сонгоно уу ({registeredUsers.length})</option>
                    {registeredUsers.map((user) => (
                      <option key={user.id} value={user.id}>
                        {(user.display_name || user.username || 'Player')} · {user.id.slice(0, 8)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]" htmlFor="staff-role">Эрх олгох</label>
                  <select id="staff-role" value={staffRole} onChange={(event) => setStaffRole(event.target.value as 'admin' | 'editor' | 'moderator')} className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]">
                    <option value="admin">Admin</option><option value="editor">Editor</option><option value="moderator">Moderator</option>
                  </select>
                </div>
                <div className="flex items-end sm:col-span-2">
                  <button type="submit" disabled={staffSaving || !staffUserId} className="h-11 w-full rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-bold text-white disabled:opacity-50">{staffSaving ? 'Хадгалж байна…' : 'Эрх олгох'}</button>
                </div>
              </form>

              <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)]">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="bg-[var(--bg-elevated)] text-xs text-[var(--text-muted)]">
                    <tr>
                      <th className="px-4 py-3">Member</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Added</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {staffLoading ? (
                      <tr><td colSpan={5} className="px-4 py-6 text-center text-[var(--text-muted)]">Loading staff roster…</td></tr>
                    ) : staffRoster.length === 0 ? (
                      <tr><td colSpan={5} className="px-4 py-6 text-center text-[var(--text-muted)]">No staff records found.</td></tr>
                    ) : staffRoster.map((member) => (
                      <tr key={member.user_id}>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[var(--text-primary)]">
                            {member.display_name || member.username || 'Unnamed user'}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">{member.user_id}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-[var(--accent-soft)] px-2 py-1 text-xs font-bold uppercase text-[var(--accent-primary)]">{member.role}</span>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span className={member.active ? 'text-emerald-400' : 'text-[var(--text-muted)]'}>
                            {member.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{new Date(member.created_at).toLocaleDateString()}</td>
                        <td className="px-4 py-3 text-right">
                          {member.role === 'owner' ? (
                            <span className="text-xs font-semibold text-[var(--text-muted)]">Protected</span>
                          ) : member.active ? (
                            <button type="button" disabled={staffSaving} onClick={() => void deactivateStaff(member.user_id)} className="rounded-md border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-300 disabled:opacity-50">
                              Revoke
                            </button>
                          ) : (
                            <button type="button" disabled={staffSaving} onClick={() => void saveStaffRole(member.user_id, member.role as 'admin' | 'editor' | 'moderator')} className="rounded-md border border-[var(--accent-border)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary)] disabled:opacity-50">
                              Restore
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Owner records are protected from revocation in this panel. Role changes are enforced by Supabase row-level security.
              </p>
            </section>
          )}

          {/* OWNER MANAGEMENT PANELS */}
          {effectiveRole === 'owner' && ownerPanelError && (
            <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{ownerPanelError}</div>
          )}
          {effectiveRole === 'owner' && ownerPanelNotice && (
            <div role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">{ownerPanelNotice}</div>
          )}

          {activeSection === 'postSettings' && effectiveRole === 'owner' && (
            <section className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-6">
              <div><h2 className="text-lg font-bold text-[var(--text-primary)]">Пост тохиргоо</h2><p className="text-sm text-[var(--text-secondary)]">Community постуудыг нийтлэх, нуух, устгасан төлөвт оруулах.</p></div>
              {communityPosts.length === 0 ? <EmptyState title="Пост олдсонгүй" /> : (
                <div className="space-y-3">{communityPosts.map((post) => (
                  <article key={post.id} className="rounded-lg border border-[var(--border-hairline)] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-xs text-[var(--text-muted)]">{post.game_slug} · {post.category} · {new Date(post.created_at).toLocaleString()}</div><span className="text-xs font-semibold uppercase text-[var(--accent-primary)]">{post.status}</span></div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--text-primary)]">{post.body}</p>
                    <div className="mt-3 flex flex-wrap gap-2">{(['published', 'hidden', 'removed'] as const).map((status) => (
                      <button key={status} type="button" disabled={post.status === status} onClick={() => void updateCommunityPostStatus(post.id, status)} className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] disabled:opacity-40">{status === 'published' ? 'Нийтлэх' : status === 'hidden' ? 'Нуух' : 'Устгасан төлөв'}</button>
                    ))}</div>
                  </article>
                ))}</div>
              )}
            </section>
          )}

          {activeSection === 'communitySettings' && effectiveRole === 'owner' && (
            <section className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-6">
              <div><h2 className="text-lg font-bold text-[var(--text-primary)]">Community тохиргоо</h2><p className="text-sm text-[var(--text-secondary)]">Community серверүүдийн нийтэд харагдах эсэхийг удирдана.</p></div>
              {communityServers.length === 0 ? <EmptyState title="Community сервер олдсонгүй" /> : (
                <div className="space-y-3">{communityServers.map((server) => (
                  <article key={server.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] p-3">
                    <div className="min-w-0"><h3 className="font-semibold text-[var(--text-primary)]">{server.name}</h3><p className="mt-1 text-xs text-[var(--text-secondary)]">{server.description || 'Тайлбаргүй'}</p></div>
                    <button type="button" onClick={() => void updateCommunityVisibility(server.id, !server.is_public)} className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]">{server.is_public ? 'Нийтийн — нуух' : 'Нууц — нийтэд нээх'}</button>
                  </article>
                ))}</div>
              )}
            </section>
          )}

          {activeSection === 'adRequests' && effectiveRole === 'owner' && (
            <section className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-6">
              <div><h2 className="text-lg font-bold text-[var(--text-primary)]">Зарын хүсэлт</h2><p className="text-sm text-[var(--text-secondary)]">Ирсэн хүсэлтийг шалгаж зөвшөөрөх эсвэл татгалзах.</p></div>
              {adRequests.length === 0 ? <EmptyState title="Зарын хүсэлт алга" /> : (
                <div className="space-y-3">{adRequests.map((request) => (
                  <article key={request.id} className="space-y-3 rounded-lg border border-[var(--border-hairline)] p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-semibold text-[var(--text-primary)]">{request.title}</h3><p className="text-xs text-[var(--text-secondary)]">{request.advertiser_name} · {request.contact_email}</p></div><span className="rounded-md bg-[var(--accent-soft)] px-2 py-1 text-xs font-bold uppercase text-[var(--accent-primary)]">{request.status}</span></div>
                    <p className="text-sm text-[var(--text-secondary)]">{request.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-[var(--text-muted)]"><a href={request.target_url} target="_blank" rel="noreferrer" className="underline">Зорилтот холбоос</a><a href={request.image_url} target="_blank" rel="noreferrer" className="underline">Зургийг харах</a><span>Байрлал: {request.placement}</span><span>{request.start_date || 'Эхлэх огноогүй'} — {request.end_date || 'Дуусах огноогүй'}</span></div>
                    {request.status === 'pending' && <div className="flex flex-wrap gap-2"><button type="button" onClick={() => void reviewAdvertisementRequest(request, true)} className="rounded-md bg-[var(--accent-primary)] px-3 py-2 text-xs font-bold text-white">Зөвшөөрч нийтлэх</button><button type="button" onClick={() => void reviewAdvertisementRequest(request, false)} className="rounded-md border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-300">Татгалзах</button></div>}
                  </article>
                ))}</div>
              )}
            </section>
          )}

          {activeSection === 'adSettings' && effectiveRole === 'owner' && (
            <section className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-6">
              <div><h2 className="text-lg font-bold text-[var(--text-primary)]">Зарын тохиргоо</h2><p className="text-sm text-[var(--text-secondary)]">Нийтлэгдсэн зарын төлөв, байрлал, үнийг удирдах.</p></div>
              <form onSubmit={createAdvertisement} className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-hairline)] p-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]" htmlFor="new-ad-title">Зарын гарчиг</label>
                  <input id="new-ad-title" required maxLength={120} value={newAdTitle} onChange={(event) => setNewAdTitle(event.target.value)} className="h-10 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]" htmlFor="new-ad-url">Зорилтот HTTPS холбоос</label>
                  <input id="new-ad-url" required type="url" placeholder="https://" value={newAdUrl} onChange={(event) => setNewAdUrl(event.target.value)} className="h-10 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]" htmlFor="new-ad-image">Зургийн HTTPS холбоос</label>
                  <input id="new-ad-image" type="url" placeholder="https://… (заавал биш)" value={newAdImage} onChange={(event) => setNewAdImage(event.target.value)} className="h-10 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]" htmlFor="new-ad-placement">Байрлал</label>
                    <select id="new-ad-placement" value={newAdPlacement} onChange={(event) => setNewAdPlacement(event.target.value as typeof newAdPlacement)} className="h-10 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 text-xs text-[var(--text-primary)]">
                      <option value="homepage">Homepage</option><option value="anime">Anime</option><option value="games">Games</option><option value="manga">Manga</option><option value="sidebar">Sidebar</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]" htmlFor="new-ad-price">Үнэ (₮)</label>
                    <input id="new-ad-price" type="number" min="0" value={newAdPrice} onChange={(event) => setNewAdPrice(event.target.value)} className="h-10 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 text-xs text-[var(--text-primary)]" />
                  </div>
                </div>
                <div className="flex items-end sm:col-span-2">
                  <button type="submit" disabled={creatingAd || !newAdTitle.trim() || !newAdUrl.trim()} className="min-h-10 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{creatingAd ? 'Үүсгэж байна…' : 'Шинэ зар нэмэх'}</button>
                </div>
              </form>
              {advertisements.length === 0 ? <EmptyState title="Зар бүртгэгдээгүй байна" /> : (
                <div className="space-y-3">{advertisements.map((ad) => (
                  <article key={ad.id} className="space-y-3 rounded-lg border border-[var(--border-hairline)] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold text-[var(--text-primary)]">{ad.title}</h3><p className="text-xs text-[var(--text-muted)]">{ad.currency} {Number(ad.price_amount).toLocaleString()}</p></div><span className="text-xs font-bold uppercase text-[var(--accent-primary)]">{ad.status}</span></div>
                    <div className="flex flex-wrap items-center gap-2"><label className="text-xs text-[var(--text-secondary)]">Байрлал</label><select value={ad.placement} onChange={(event) => void updateAdvertisement(ad.id, { placement: event.target.value as typeof ad.placement })} className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 text-xs text-[var(--text-primary)]"><option value="homepage">Homepage</option><option value="anime">Anime</option><option value="games">Games</option><option value="manga">Manga</option><option value="sidebar">Sidebar</option></select><label className="text-xs text-[var(--text-secondary)]">Үнэ</label><input type="number" min="0" value={ad.price_amount} onChange={(event) => setAdvertisements((rows) => rows.map((row) => row.id === ad.id ? { ...row, price_amount: Number(event.target.value) } : row))} onBlur={() => void updateAdvertisement(ad.id, { price_amount: ad.price_amount })} className="h-9 w-28 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 text-xs text-[var(--text-primary)]" /><button type="button" onClick={() => void updateAdvertisement(ad.id, { status: ad.status === 'approved' ? 'paused' : 'approved' })} className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]">{ad.status === 'approved' ? 'Түр зогсоох' : 'Идэвхжүүлэх'}</button></div>
                  </article>
                ))}</div>
              )}
            </section>
          )}

          {activeSection === 'aiSettings' && effectiveRole === 'owner' && (
            <section className="space-y-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h2 className="text-lg font-bold text-[var(--text-primary)]">Сайтын AI тохиргоо</h2><p className="text-sm text-[var(--text-secondary)]">Mongol AI Edge Function-ийн provider, model, хайлт, зочны лимит.</p></div>
                <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">API түлхүүр серверт хадгалагдана</span>
              </div>
              {aiSettingsLoading ? <p className="text-sm text-[var(--text-secondary)]">Тохиргоо ачаалж байна…</p> : (
                <>
                  <label className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] p-3">
                    <span><strong className="block text-sm text-[var(--text-primary)]">Сайтын AI</strong><span className="text-xs text-[var(--text-secondary)]">AI үйлчилгээний үндсэн унтраалга</span></span>
                    <input type="checkbox" checked={aiSettings.ai_enabled} onChange={(e) => setAiSettings((v) => ({ ...v, ai_enabled: e.target.checked }))} className="h-5 w-5 accent-[var(--accent-primary)]" />
                  </label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-1 text-xs font-semibold text-[var(--text-secondary)]">Үндсэн AI provider
                      <select value={aiSettings.primary_provider} onChange={(e) => setAiSettings((v) => ({ ...v, primary_provider: e.target.value as SiteAiSettings['primary_provider'] }))} className="h-10 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"><option value="gemini">Google Gemini</option><option value="openai">OpenAI</option></select>
                    </label>
                    <label className="space-y-1 text-xs font-semibold text-[var(--text-secondary)]">Нөөц provider
                      <select value={aiSettings.fallback_provider} onChange={(e) => setAiSettings((v) => ({ ...v, fallback_provider: e.target.value as SiteAiSettings['fallback_provider'] }))} className="h-10 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"><option value="openai">OpenAI</option><option value="gemini">Google Gemini</option><option value="none">Нөөцгүй</option></select>
                    </label>
                  </div>
                  <div className="grid gap-4 rounded-lg border border-[var(--border-hairline)] p-3 sm:grid-cols-2">
                    <h3 className="font-semibold text-[var(--text-primary)] sm:col-span-2">Gemini загварууд</h3>
                    {(['gemini_fast_model','gemini_standard_model','gemini_complex_model'] as const).map((key) => <label key={key} className="space-y-1 text-xs text-[var(--text-secondary)]">{key.replace('gemini_','').replace('_model','')}<input value={aiSettings[key]} onChange={(e) => setAiSettings((v) => ({ ...v, [key]: e.target.value }))} maxLength={100} className="h-10 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]" /></label>)}
                  </div>
                  <div className="grid gap-4 rounded-lg border border-[var(--border-hairline)] p-3 sm:grid-cols-2">
                    <h3 className="font-semibold text-[var(--text-primary)] sm:col-span-2">OpenAI загварууд</h3>
                    {(['openai_fast_model','openai_standard_model','openai_complex_model'] as const).map((key) => <label key={key} className="space-y-1 text-xs text-[var(--text-secondary)]">{key.replace('openai_','').replace('_model','')}<input value={aiSettings[key]} onChange={(e) => setAiSettings((v) => ({ ...v, [key]: e.target.value }))} maxLength={100} className="h-10 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]" /></label>)}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] p-3 text-sm text-[var(--text-primary)]">Web Search ашиглах<input type="checkbox" checked={aiSettings.enable_web_search} onChange={(e) => setAiSettings((v) => ({ ...v, enable_web_search: e.target.checked }))} className="h-5 w-5 accent-[var(--accent-primary)]" /></label>
                    <label className="space-y-1 text-xs font-semibold text-[var(--text-secondary)]">Guest өдрийн лимит (0–100)<input type="number" min="0" max="100" value={aiSettings.guest_daily_limit} onChange={(e) => setAiSettings((v) => ({ ...v, guest_daily_limit: Number(e.target.value) }))} className="h-10 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]" /></label>
                  </div>
                  <label className="block space-y-1 text-xs font-semibold text-[var(--text-secondary)]">Нэмэлт системийн заавар (5000 тэмдэгт хүртэл)<textarea maxLength={5000} rows={5} value={aiSettings.system_prompt} onChange={(e) => setAiSettings((v) => ({ ...v, system_prompt: e.target.value }))} placeholder="AI-ийн сайтын нэмэлт дүрэм, хариултын хэв маяг…" className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)]" /></label>
                  <p className="text-xs text-[var(--text-muted)]">Gemini/OpenAI API key-ийг энд бичихгүй. Supabase Edge Function Secrets дотор тохируулна. Энэ хэсэг зөвхөн model/provider сонголтыг удирдана.</p>
                  <button type="button" disabled={aiSettingsSaving} onClick={() => void saveAiSettings()} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"><Save className="h-4 w-4" />{aiSettingsSaving ? 'Хадгалж байна…' : 'AI тохиргоо хадгалах'}</button>
                </>
              )}
            </section>
          )}

          {activeSection === 'contactCenter' && effectiveRole === 'owner' && (
            <section className="space-y-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="text-lg font-bold text-[var(--text-primary)]">Харилцах төв</h2><p className="text-sm text-[var(--text-secondary)]">Хэрэглэгчийн санал, алдааны тайлан, Support хүсэлт.</p></div>
                <select value={contactFilter} onChange={(e) => setContactFilter(e.target.value as typeof contactFilter)} className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)]"><option value="all">Бүгд</option><option value="pending">Шийдвэрлээгүй</option></select>
              </div>
              {contactError && <div role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{contactError}</div>}
              {contactNotice && <div role="status" className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-300">{contactNotice}</div>}
              {contactLoading ? <p className="text-sm text-[var(--text-secondary)]">Хүсэлтүүд ачаалж байна…</p> : (
                <>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border border-[var(--border-hairline)] p-3"><p className="text-xs text-[var(--text-muted)]">Санал хүсэлт</p><strong className="text-2xl text-[var(--text-primary)]">{contactFeedback.filter((x) => x.status === 'pending').length}</strong></div>
                    <div className="rounded-lg border border-[var(--border-hairline)] p-3"><p className="text-xs text-[var(--text-muted)]">Алдааны тайлан</p><strong className="text-2xl text-[var(--text-primary)]">{contactBugs.filter((x) => x.status === 'open' || x.status === 'reviewing').length}</strong></div>
                    <div className="rounded-lg border border-[var(--border-hairline)] p-3"><p className="text-xs text-[var(--text-muted)]">Support хүсэлт</p><strong className="text-2xl text-[var(--text-primary)]">{contactTickets.filter((x) => !['resolved','closed'].includes(x.status)).length}</strong></div>
                  </div>
                  <div className="space-y-3">
                    <h3 className="font-semibold text-[var(--text-primary)]">Санал хүсэлт</h3>
                    {contactFeedback.filter((x) => contactFilter === 'all' || x.status === 'pending').map((item) => (
                      <article key={item.id} className="space-y-2 rounded-lg border border-[var(--border-hairline)] p-3">
                        <div className="flex flex-wrap justify-between gap-2"><strong className="text-sm text-[var(--text-primary)]">#{item.ticket_number} · {item.title}</strong><span className="text-xs text-[var(--text-muted)]">{item.category} · {item.status}</span></div>
                        <p className="whitespace-pre-wrap text-sm text-[var(--text-secondary)]">{item.description}</p><p className="text-xs text-[var(--text-muted)]">User: {item.user_id} · {item.app_section}</p>
                        <textarea rows={2} defaultValue={item.admin_reply ?? ''} id={'feedback-reply-'+item.id} placeholder="Хариу бичих…" className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-2 text-sm text-[var(--text-primary)]" />
                        <div className="flex flex-wrap gap-2"><button type="button" onClick={() => { const el=document.getElementById('feedback-reply-'+item.id) as HTMLTextAreaElement | null; void updateFeedback(item.id,'reviewing',el?.value ?? ''); }} className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)]">Хариу хадгалах</button><button type="button" onClick={() => void updateFeedback(item.id,'resolved',item.admin_reply ?? '')} className="rounded-md bg-[var(--accent-primary)] px-3 py-2 text-xs font-bold text-white">Шийдвэрлэсэн</button><button type="button" onClick={() => void updateFeedback(item.id,'rejected',item.admin_reply ?? '')} className="rounded-md border border-red-500/30 px-3 py-2 text-xs text-red-300">Татгалзах</button></div>
                      </article>
                    ))}
                    {contactFeedback.length===0 && <EmptyState title="Санал хүсэлт алга" />}
                  </div>
                  <div className="space-y-3">
                    <h3 className="font-semibold text-[var(--text-primary)]">Алдааны тайлан</h3>
                    {contactBugs.filter((x) => contactFilter === 'all' || ['open','reviewing'].includes(x.status)).map((item) => (
                      <article key={item.id} className="space-y-2 rounded-lg border border-[var(--border-hairline)] p-3">
                        <div className="flex flex-wrap justify-between gap-2"><strong className="text-sm text-[var(--text-primary)]">{item.title}</strong><span className="text-xs text-[var(--text-muted)]">{item.severity} · {item.status}</span></div>
                        <p className="whitespace-pre-wrap text-sm text-[var(--text-secondary)]">{item.description}</p><p className="text-xs text-[var(--text-muted)]">User: {item.user_id} · {item.page_url}</p>
                        <div className="flex flex-wrap gap-2">{(['open','reviewing','resolved','rejected'] as const).map((status) => <button key={status} type="button" disabled={item.status===status} onClick={() => void updateBugReport(item.id,status)} className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-secondary)] disabled:opacity-40">{status}</button>)}</div>
                      </article>
                    ))}
                    {contactBugs.length===0 && <EmptyState title="Алдааны тайлан алга" />}
                  </div>
                  <div className="space-y-3">
                    <h3 className="font-semibold text-[var(--text-primary)]">Support хүсэлт ба харилцан яриа</h3>
                    {contactTickets.filter((x) => contactFilter === 'all' || !['resolved','closed'].includes(x.status)).map((item) => (
                      <article key={item.id} className="space-y-3 rounded-lg border border-[var(--border-hairline)] p-3">
                        <div className="flex flex-wrap justify-between gap-2"><strong className="text-sm text-[var(--text-primary)]">#{item.ticket_number} · {item.subject}</strong><span className="text-xs text-[var(--text-muted)]">{item.category} · {item.priority} · {item.status}</span></div>
                        <p className="whitespace-pre-wrap text-sm text-[var(--text-secondary)]">{item.initial_message}</p><p className="text-xs text-[var(--text-muted)]">User: {item.user_id}</p>
                        <div className="space-y-2 rounded-md bg-[var(--bg-elevated)] p-2">{(item.support_ticket_replies ?? []).map((reply: any) => <div key={reply.id} className="text-xs"><strong className="text-[var(--text-primary)]">{reply.is_staff ? 'Support' : 'Хэрэглэгч'}:</strong> <span className="text-[var(--text-secondary)]">{reply.message}</span></div>)}</div>
                        <textarea rows={2} value={ticketReplyDrafts[item.id] ?? ''} onChange={(e) => setTicketReplyDrafts((v) => ({...v,[item.id]:e.target.value}))} placeholder="Хэрэглэгчид хариу бичих…" className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-2 text-sm text-[var(--text-primary)]" />
                        <div className="flex flex-wrap gap-2"><button type="button" disabled={!(ticketReplyDrafts[item.id] ?? '').trim()} onClick={() => void sendTicketReply(item.id)} className="rounded-md bg-[var(--accent-primary)] px-3 py-2 text-xs font-bold text-white">Хариу илгээх</button><select value={item.status} onChange={(e) => void updateTicketStatus(item.id,e.target.value)} className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 text-xs text-[var(--text-primary)]"><option value="open">Open</option><option value="in_progress">In progress</option><option value="waiting_user">Waiting user</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></div>
                      </article>
                    ))}
                    {contactTickets.length===0 && <EmptyState title="Support хүсэлт алга" />}
                  </div>
                </>
              )}
            </section>
          )}

          {/* 1. OVERVIEW */}
          {activeSection === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: t.adminHub.kpiTotalUsers,
                    value:
                      snapshot.totalUsers !== null
                        ? String(snapshot.totalUsers)
                        : language === 'mn'
                          ? 'Мэдээлэлгүй'
                          : 'Unavailable',
                    sub: `${t.adminHub.kpiActiveUsers}: ${snapshot.activeUsers7d ?? '—'}`,
                  },
                  {
                    label: t.adminHub.kpiTotalListings,
                    value: String(snapshot.totalListings),
                    sub: `${t.adminHub.kpiPendingListings}: ${snapshot.pendingListings}`,
                  },
                  {
                    label: t.adminHub.kpiTotalRequests,
                    value: String(snapshot.totalRequests),
                    sub: `${t.adminHub.kpiNewRequests}: ${snapshot.newRequestsToday}`,
                  },
                  {
                    label: t.adminHub.kpiOpenReports,
                    value: String(snapshot.openReportsCount),
                    sub: `${t.adminHub.kpiAccountSales}: ${snapshot.accountListings}`,
                  },
                  {
                    label: t.adminHub.kpiTotalGames,
                    value: String(snapshot.totalGames),
                    sub: `${builds.length} Genshin builds`,
                  },
                  {
                    label: t.adminHub.kpiAiCalls,
                    value: String(snapshot.aiTotalCalls),
                    sub: `Quota hits: ${snapshot.aiQuotaHits}`,
                  },
                  {
                    label: t.adminHub.kpiSystemAlerts,
                    value: String(snapshot.unresolvedAlertsCount),
                    sub: `Errors: ${snapshot.aiErrors}`,
                  },
                  {
                    label: t.adminHub.dataSourceLabel,
                    value: snapshot.dataSource === 'supabase-live' ? 'Supabase' : 'Local',
                    sub: isSupabaseConfigured ? 'Configured' : 'Preview Store',
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                  >
                    <p className="text-xs font-medium text-[var(--text-muted)]">{kpi.label}</p>
                    <p className="font-mono-num mt-2 text-2xl font-bold text-[var(--text-primary)]">
                      {kpi.value}
                    </p>
                    <p className="font-mono-num mt-1 text-xs text-[var(--text-secondary)]">
                      {kpi.sub}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                      {t.adminHub.adminAiPrompts.topGame}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('marketplaceListings')}
                      className="text-xs font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
                    >
                      {t.controls.viewAll}
                    </button>
                  </div>
                  {snapshot.topGamesByListings.length === 0 ? (
                    <EmptyState />
                  ) : (
                    <ul className="divide-y divide-[var(--border-hairline)] text-sm">
                      {snapshot.topGamesByListings.map((row) => (
                        <li key={row.game} className="flex items-center justify-between py-2.5">
                          <span className="text-[var(--text-primary)]">{row.game}</span>
                          <span className="font-mono-num font-semibold text-[var(--accent-primary)]">
                            {row.count}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                      {t.adminHub.adminAiPrompts.mostReported}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setReportTargetFilter(null);
                        setActiveSection('reportsModeration');
                      }}
                      className="text-xs font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
                    >
                      {t.controls.viewAll}
                    </button>
                  </div>
                  {snapshot.mostReportedTargets.length === 0 ? (
                    <EmptyState title={language === 'mn' ? 'Гомдол бүртгэгдээгүй' : 'No reported items'} />
                  ) : (
                    <ul className="divide-y divide-[var(--border-hairline)] text-sm">
                      {snapshot.mostReportedTargets.map((rep) => (
                        <li
                          key={rep.targetId}
                          className="flex items-center justify-between gap-3 py-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => jumpToTargetReports(rep.targetId)}
                            className="truncate text-left text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                          >
                            {rep.title}
                          </button>
                          <span className="font-mono-num font-semibold text-[var(--status-danger)] shrink-0">
                            {rep.count}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* 2. ADMIN AI */}
          {activeSection === 'adminAi' && (
            <section className="space-y-4">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border-hairline)] pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-primary)]">
                      <Bot className="h-4 w-4" aria-hidden="true" />
                      <span>admin-ai</span>
                      <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">DB + Web судалгаа</span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-semibold text-[var(--text-primary)]">
                      {t.adminHub.adminAiTitle}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {t.adminHub.adminAiSubtitle}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] self-start sm:self-auto whitespace-nowrap">
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>AI зөвхөн унших горимтой · Тоглоомын каталогийг эрхтэй админ засна</span>
                  </span>
                </div>

                {/* Quick Admin Questions */}
                <div className="flex flex-wrap gap-2">
                  {adminAiPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={adminAiSending}
                      onClick={() => void handleSendAdminAi(prompt)}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)] disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                {/* Admin AI content actions: prepare a prompt in the chat input */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={adminAiSending}
                    onClick={() => {
                      setAdminAiInput('Шинэ тоглоомын мэдээлэл оруулахад тусал. Эхлээд тоглоомын нэрийг асуугаад, дараа нь шаардлагатай мэдээллийг нэг нэгээр нь авч, хадгалахад бэлэн бүтэцтэй мэдээлэл бэлд.');
                      document.getElementById('admin-ai-input')?.focus();
                    }}
                    className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
                  >
                    + Шинэ мэдээлэл оруулах
                  </button>
                  <button
                    type="button"
                    disabled={adminAiSending}
                    onClick={() => {
                      setAdminAiInput('Тоглоомын каталогийн бүх мэдээллийг шалгаж, дутуу болон хуучирсан мэдээллийг илрүүлэн, шинэчлэх шаардлагатай зүйлсийг жагсааж өг.');
                      document.getElementById('admin-ai-input')?.focus();
                    }}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)] disabled:opacity-50"
                  >
                    <RefreshCw className="mr-1 inline h-3 w-3" aria-hidden="true" />
                    Бүх мэдээлэл шинэчлэх
                  </button>
                  <button
                    type="button"
                    disabled={adminAiSending}
                    onClick={() => {
                      setAdminAiInput('Тоглоомын Guide болон Build мэдээллийг шалгаж, хуучирсан эсвэл дутуу хэсгийг илрүүлэн, шинэчлэх санал болон шаардлагатай мэдээллийг бэлд.');
                      document.getElementById('admin-ai-input')?.focus();
                    }}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)] disabled:opacity-50"
                  >
                    <BookOpen className="mr-1 inline h-3 w-3" aria-hidden="true" />
                    Guide / Build мэдээлэл шинэчлэх
                  </button>
                </div>


                {/* Conversation Thread */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">Яриа · {adminAiMessages.length} мессеж</span>
                  <button type="button" disabled={adminAiSending || adminAiMessages.length === 0} onClick={() => { setAdminAiMessages([]); setAdminAiError(null); }} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:border-[var(--accent-border)] disabled:opacity-40">Яриаг цэвэрлэх</button>
                </div>
                <div ref={adminAiThreadRef} aria-live="polite" aria-label="Admin AI conversation" className="min-h-[260px] max-h-[420px] space-y-3 overflow-y-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                  {adminAiMessages.length === 0 ? (
                    <div className="flex min-h-[220px] flex-col items-center justify-center text-center text-xs text-[var(--text-muted)]">
                      <Bot className="mb-2 h-6 w-6 text-[var(--accent-primary)]" aria-hidden="true" />
                      <p className="max-w-md">{t.adminHub.adminAiSubtitle}</p>
                      <p className="mt-2 max-w-lg">Бодит өгөгдөл, системийн анхааруулга болон шаардлагатай үед веб эх сурвалжид тулгуурлан хариулна. Өөрчлөлт, баталгаажуулалт, нийтлэл хийх үйлдлийг AI өөрөө гүйцэтгэхгүй.</p>
                    </div>
                  ) : (
                    adminAiMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[90%] rounded-xl px-4 py-3 text-sm ${
                            msg.role === 'user'
                              ? 'bg-[var(--accent-primary)] text-white'
                              : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                          }`}
                        >
                          {msg.role === 'assistant' && (
                            <p className="mb-1 text-[11px] font-semibold text-[var(--accent-primary)]">
                              Admin AI · {msg.mode === 'live-edge' ? 'admin-ai Edge Function' : snapshot.dataSource}
                            </p>
                          )}
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                          {msg.role === 'assistant' && msg.citations && msg.citations.length > 0 && (
                            <div className="mt-3 border-t border-[var(--border-hairline)] pt-2">
                              <p className="mb-1 text-[11px] font-semibold text-[var(--text-secondary)]">Эх сурвалж</p>
                              <ul className="space-y-1">
                                {msg.citations.map((source) => (
                                  <li key={source.url}>
                                    <a href={source.url} target="_blank" rel="noreferrer"
                                      className="break-all text-xs text-[var(--accent-primary)] underline">
                                      {source.title}
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {adminAiSending && (
                  <div className="flex justify-start" role="status" aria-live="polite">
                    <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-2"><RefreshCw className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" /> Өгөгдөл шалгаж, хариу боловсруулж байна…</span>
                    </div>
                  </div>
                )}

                {adminAiError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--status-danger)]"
                  >
                    {adminAiError}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSendAdminAi(adminAiInput);
                  }}
                  className="flex flex-col gap-2 sm:flex-row sm:items-center"
                >
                  <input
                    id="admin-ai-input"
                    type="text"
                    value={adminAiInput}
                    onChange={(e) => setAdminAiInput(e.target.value)}
                    placeholder={t.adminHub.adminAiPlaceholder}
                    disabled={adminAiSending}
                    className="h-11 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)]"
                  />
                  <button
                    type="submit"
                    disabled={adminAiSending || !adminAiInput.trim()}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{adminAiSending ? t.mongolAi.sending : t.adminHub.adminAiAskBtn}</span>
                  </button>
                </form>
              </div>
            </section>
          )}

          {/* 3. USERS & STAFF & RESTRICTIONS */}
          {activeSection === 'users' && (
            <div className="space-y-6">
              {/* Staff / Role Appointment (Owner/Admin only) */}
              {rolePermissions.canManageRolesAndSettings ? (
                <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                    <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                      {t.admin.moderatorMgmt}
                    </h2>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.admin.adminOnlyBadge}
                    </span>
                  </div>

                  <form onSubmit={handleAppoint} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <input
                      type="text"
                      required
                      value={modUsername}
                      onChange={(e) => setModUsername(e.target.value)}
                      placeholder={t.admin.modUsernamePlaceholder}
                      className="h-11 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] sm:col-span-3"
                    />
                    <input
                      type="email"
                      required
                      value={modEmail}
                      onChange={(e) => setModEmail(e.target.value)}
                      placeholder={t.admin.modEmailPlaceholder}
                      className="h-11 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] sm:col-span-4"
                    />
                    <select
                      value={modRole}
                      onChange={(e) =>
                        setModRole(e.target.value as 'moderator' | 'editor' | 'admin')
                      }
                      aria-label="Staff Role"
                      className="h-11 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] sm:col-span-2"
                    >
                      <option value="moderator">{t.controls.roleModerator}</option>
                      <option value="editor">{t.controls.roleEditor}</option>
                      <option value="admin">{t.controls.roleAdmin}</option>
                    </select>
                    <button
                      type="submit"
                      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] sm:col-span-3 whitespace-nowrap"
                    >
                      <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.admin.appointMod}</span>
                    </button>
                  </form>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                          <th className="py-2.5 pr-4 font-medium">Member</th>
                          <th className="py-2.5 pr-4 font-medium">Role</th>
                          <th className="py-2.5 pr-4 font-medium">Appointed By</th>
                          <th className="py-2.5 pr-4 font-medium text-right">Reviews</th>
                          <th className="py-2.5 font-medium text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {moderators.map((m) => (
                          <tr key={m.id}>
                            <td className="py-3 pr-4">
                              <p className="font-medium text-[var(--text-primary)]">{m.username}</p>
                              <p className="text-xs text-[var(--text-muted)]">{m.email}</p>
                            </td>
                            <td className="py-3 pr-4 text-xs font-semibold text-[var(--accent-primary)]">
                              {m.role.toUpperCase()}
                            </td>
                            <td className="py-3 pr-4 text-xs text-[var(--text-secondary)]">
                              {m.appointedBy} · <span className="font-mono-num">{m.appointedAt}</span>
                            </td>
                            <td className="font-mono-num py-3 pr-4 text-right text-[var(--text-primary)]">
                              {m.reviewsCompleted}
                            </td>
                            <td className="py-3 text-right">
                              {m.role !== 'owner' && m.role !== 'admin' ? (
                                <button
                                  type="button"
                                  onClick={() => removeModerator(m.id)}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2.5 py-1 text-xs font-medium text-[var(--status-danger)] hover:bg-[var(--accent-soft)]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{t.admin.removeMod}</span>
                                </button>
                              ) : (
                                <span className="text-xs text-[var(--text-muted)]">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ) : (
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-4 text-xs text-[var(--text-secondary)]">
                  {t.admin.moderatorMgmt}: {t.admin.adminOnlyBadge}
                </div>
              )}

              {/* Registered Accounts Directory */}
              <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    {t.adminHub.sections.users}
                  </h2>
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder={t.leaderboard.searchPlaceholder}
                    className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] sm:w-72"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                        <th className="py-2.5 pr-4 font-medium">{t.leaderboard.colPlayer}</th>
                        <th className="py-2.5 pr-4 font-medium">Role</th>
                        <th className="py-2.5 pr-4 font-medium">Region</th>
                        <th className="py-2.5 pr-4 font-medium">Joined</th>
                        <th className="py-2.5 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {filteredUsers.map((acc) => {
                        const restricted = marketplaceRestrictions.some(
                          (r) => r.userId === acc.id && r.active,
                        );
                        return (
                          <tr key={acc.id}>
                            <td className="py-3 pr-4">
                              <p className="font-medium text-[var(--text-primary)]">
                                {acc.username}
                              </p>
                              <p className="text-xs text-[var(--text-muted)]">
                                {acc.handle} · <span className="font-mono-num">{acc.id}</span>
                              </p>
                            </td>
                            <td className="py-3 pr-4 text-xs font-semibold text-[var(--text-secondary)]">
                              {acc.role.toUpperCase()}
                            </td>
                            <td className="py-3 pr-4 text-xs text-[var(--text-secondary)]">
                              {acc.region}
                            </td>
                            <td className="font-mono-num py-3 pr-4 text-xs text-[var(--text-muted)]">
                              {acc.joinedDate}
                            </td>
                            <td className="py-3 text-right">
                              {rolePermissions.canManageUsersAndRestrictions ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleMarketplaceUserRestriction(
                                      acc.id,
                                      acc.username,
                                      'Admin moderation action',
                                    )
                                  }
                                  className={`min-h-[34px] rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                                    restricted
                                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                                  }`}
                                >
                                  {restricted
                                    ? t.marketSystem.unrestrictUserBtn
                                    : t.marketSystem.restrictUserBtn}
                                </button>
                              ) : (
                                <span className="text-xs text-[var(--text-muted)]">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Marketplace User Restrictions */}
              {rolePermissions.canManageUsersAndRestrictions && (
                <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
                  <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                    {t.marketSystem.adminTabRestrictions}
                  </h2>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!restrictUserId.trim() || !restrictUsername.trim()) return;
                      toggleMarketplaceUserRestriction(
                        restrictUserId.trim(),
                        restrictUsername.trim(),
                        restrictReason.trim(),
                      );
                      setRestrictUserId('');
                      setRestrictUsername('');
                      setRestrictReason('');
                    }}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-12"
                  >
                    <input
                      type="text"
                      required
                      value={restrictUserId}
                      onChange={(e) => setRestrictUserId(e.target.value)}
                      placeholder={t.marketSystem.restrictUserIdPlaceholder}
                      className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] sm:col-span-3"
                    />
                    <input
                      type="text"
                      required
                      value={restrictUsername}
                      onChange={(e) => setRestrictUsername(e.target.value)}
                      placeholder={t.marketSystem.restrictUsernamePlaceholder}
                      className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] sm:col-span-3"
                    />
                    <input
                      type="text"
                      value={restrictReason}
                      onChange={(e) => setRestrictReason(e.target.value)}
                      placeholder={t.marketSystem.restrictReasonPlaceholder}
                      className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] sm:col-span-4"
                    />
                    <button
                      type="submit"
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] sm:col-span-2 whitespace-nowrap"
                    >
                      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.marketSystem.restrictUserBtn}</span>
                    </button>
                  </form>

                  {marketplaceRestrictions.length === 0 ? (
                    <EmptyState />
                  ) : (
                    <div className="divide-y divide-[var(--border-hairline)]">
                      {marketplaceRestrictions.map((r) => (
                        <div
                          key={r.userId}
                          className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="text-xs">
                            <p className="font-semibold text-[var(--text-primary)]">
                              {r.username} ({r.userId}){' '}
                              <span
                                className={
                                  r.active
                                    ? 'text-[var(--accent-primary)]'
                                    : 'text-[var(--text-muted)]'
                                }
                              >
                                · {r.active ? 'RESTRICTED' : 'CLEARED'}
                              </span>
                            </p>
                            <p className="text-[var(--text-secondary)]">{r.reason}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              toggleMarketplaceUserRestriction(r.userId, r.username, r.reason)
                            }
                            className="min-h-[34px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap shrink-0"
                          >
                            {r.active
                              ? t.marketSystem.unrestrictUserBtn
                              : t.marketSystem.restrictUserBtn}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}

          {activeSection === 'gameKnowledge' && <GameKnowledgeAdminPanel />}

          {/* 4. GAME MANAGEMENT & BUILD QUEUE */}
          {activeSection === 'gameMgmt' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    {t.adminHub.sections.gameMgmt}
                  </h2>
                  <input
                    type="text"
                    value={gameSearch}
                    onChange={(e) => setGameSearch(e.target.value)}
                    placeholder={t.controls.quickSearch}
                    className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] sm:w-64"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                        <th className="py-2.5 pr-4 font-medium">{t.adminHub.colGame}</th>
                        <th className="py-2.5 pr-4 font-medium">{t.gameDetails.developer}</th>
                        <th className="py-2.5 pr-4 font-medium">{t.gameDetails.patch}</th>
                        <th className="py-2.5 pr-4 font-medium">{t.gameDetails.rating}</th>
                        <th className="py-2.5 font-medium text-right">{t.adminHub.colActions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {filteredGames.map((g) => (
                        <tr key={g.id}>
                          <td className="py-3 pr-4 font-medium text-[var(--text-primary)]">
                            {g.title}
                          </td>
                          <td className="py-3 pr-4 text-xs text-[var(--text-secondary)]">
                            {g.developer}
                          </td>
                          <td className="font-mono-num py-3 pr-4 text-xs text-[var(--text-muted)]">
                            {g.patchVersion}
                          </td>
                          <td className="font-mono-num py-3 pr-4 text-xs font-semibold text-[var(--accent-primary)]">
                            {g.rating.toFixed(1)}
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => openGameDetails(g.id)}
                              className="min-h-[32px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)]"
                            >
                              {t.games.openDetails}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* 7-State Build Review Queue */}
              <section className="space-y-4">
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {t.admin.reviewQueue}
                </h2>
                <Tabs
                  activeId={statusFilter}
                  onChange={setStatusFilter}
                  items={[
                    { id: 'all', label: t.notifications.all, count: builds.length },
                    ...ALL_REVIEW_STATUSES.map((st) => ({
                      id: st,
                      label: t.statuses[st],
                      count: builds.filter((b) => b.status === st).length,
                    })),
                  ]}
                />

                {filteredQueue.length === 0 ? (
                  <EmptyState actionLabel={t.controls.resetFilters} onAction={() => setStatusFilter('all')} />
                ) : (
                  <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                            <th className="px-4 py-3 font-medium">Character / Build</th>
                            <th className="px-4 py-3 font-medium">Contributor</th>
                            <th className="px-4 py-3 font-medium">Patch</th>
                            <th className="px-4 py-3 font-medium">Status</th>
                            <th className="px-4 py-3 font-medium text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-hairline)]">
                          {filteredQueue.map((b) => (
                            <tr key={b.id} className="hover:bg-[var(--bg-elevated)] transition-colors">
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => openBuildDetails(b.id)}
                                  className="text-left font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                                >
                                  {b.characterName} · {b.title[language]}
                                </button>
                              </td>
                              <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                                {b.contributor}
                              </td>
                              <td className="font-mono-num px-4 py-3 text-xs text-[var(--text-secondary)]">
                                {b.patchVersion}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <StatusIndicator status={b.status} />
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReviewingBuild(b);
                                    setReviewNote('');
                                  }}
                                  className="min-h-[34px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap"
                                >
                                  Moderate
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* 5. MARKETPLACE LISTINGS MANAGEMENT */}
          {activeSection === 'marketplaceListings' && (
            <section className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    {t.adminHub.sections.marketplaceListings}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {t.marketSystem.adminMarketSubtitle}
                  </p>
                </div>
                <input
                  type="text"
                  value={listingSearch}
                  onChange={(e) => setListingSearch(e.target.value)}
                  placeholder={t.marketSystem.searchPlaceholder}
                  className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] sm:w-72"
                />
              </div>

              <Tabs
                activeId={listingTab}
                onChange={(id) =>
                  setListingTab(id as 'all' | 'new_today' | 'pending' | 'reported')
                }
                items={[
                  {
                    id: 'all',
                    label: t.adminHub.filterAll,
                    count: marketplaceListings.length,
                  },
                  {
                    id: 'new_today',
                    label: t.adminHub.filterNewToday,
                    count: marketplaceListings.filter((l) => l.createdAt.startsWith(todayKey)).length,
                  },
                  {
                    id: 'pending',
                    label: t.adminHub.filterPending,
                    count: marketplaceListings.filter((l) => l.moderationStatus === 'pending').length,
                  },
                  {
                    id: 'reported',
                    label: t.adminHub.filterReported,
                    count: marketplaceListings.filter((l) => reportedTargetIds.has(l.id)).length,
                  },
                ]}
              />

              {filteredListings.length === 0 ? (
                <EmptyState title={t.marketSystem.noListingsTitle} />
              ) : (
                <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                          <th className="px-4 py-3 font-medium">{t.adminHub.colImage}</th>
                          <th className="px-4 py-3 font-medium">{t.adminHub.colTitle}</th>
                          <th className="px-4 py-3 font-medium">{t.adminHub.colGame}</th>
                          <th className="px-4 py-3 font-medium">{t.adminHub.colSeller}</th>
                          <th className="px-4 py-3 font-medium">{t.marketSystem.priceLabel}</th>
                          <th className="px-4 py-3 font-medium">{t.adminHub.colStatus}</th>
                          <th className="px-4 py-3 font-medium text-right">{t.adminHub.colActions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {filteredListings.map((item) => {
                          const repCount = reportCountByTarget.get(item.id) ?? 0;
                          const thumb = item.images[0]?.url;
                          return (
                            <tr key={item.id} className="hover:bg-[var(--bg-elevated)] transition-colors">
                              <td className="px-4 py-3">
                                {thumb ? (
                                  <button
                                    type="button"
                                    onClick={() => setZoomedImageUrl(thumb)}
                                    className="group relative block h-11 w-16 overflow-hidden rounded-md border border-[var(--border-hairline)]"
                                  >
                                    <img
                                      src={thumb}
                                      alt={item.title}
                                      referrerPolicy="no-referrer"
                                      className="h-full w-full object-cover"
                                    />
                                  </button>
                                ) : (
                                  <span className="text-xs text-[var(--text-muted)]">—</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => setInspectingListing(item)}
                                  className="text-left font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                                >
                                  {item.title}
                                </button>
                                <p className="text-xs text-[var(--text-muted)]">
                                  {t.marketSystem.categories[item.category]}
                                  {item.isFeatured ? ` · ★ ${t.marketSystem.featuredBadge}` : ''}
                                  {!item.isActive ? ` · (${t.marketSystem.inactiveBadge})` : ''}
                                  {repCount > 0 ? ` · ${repCount} report(s)` : ''}
                                </p>
                              </td>
                              <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                                {item.gameName}
                              </td>
                              <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                                {item.sellerName}
                              </td>
                              <td className="font-mono-num px-4 py-3 text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap">
                                {formatMarketplacePrice(item.price, item.currency)}
                              </td>
                              <td className="px-4 py-3 text-xs whitespace-nowrap">
                                <span
                                  className={`font-semibold ${
                                    item.moderationStatus === 'approved'
                                      ? 'text-[var(--status-success)]'
                                      : item.moderationStatus === 'pending'
                                        ? 'text-[var(--status-warning)]'
                                        : 'text-[var(--status-danger)]'
                                  }`}
                                >
                                  {t.marketSystem.moderationStatuses[item.moderationStatus]}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex flex-wrap justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setInspectingListing(item)}
                                    className="min-h-[32px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
                                  >
                                    {t.marketSystem.inspectBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      moderateMarketplaceListing(item.id, {
                                        moderationStatus: 'approved',
                                        isActive: true,
                                      })
                                    }
                                    className="min-h-[32px] rounded-md bg-[var(--accent-primary)] px-2.5 py-1 text-xs font-semibold text-white whitespace-nowrap"
                                  >
                                    {t.marketSystem.approveBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      moderateMarketplaceListing(item.id, {
                                        moderationStatus: 'rejected',
                                        isActive: false,
                                      })
                                    }
                                    className="min-h-[32px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
                                  >
                                    {t.marketSystem.rejectBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      moderateMarketplaceListing(item.id, {
                                        isActive: !item.isActive,
                                      })
                                    }
                                    className="min-h-[32px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap"
                                  >
                                    {item.isActive ? t.marketSystem.hideBtn : t.marketSystem.showBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      moderateMarketplaceListing(item.id, {
                                        isFeatured: !item.isFeatured,
                                      })
                                    }
                                    className="min-h-[32px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap"
                                  >
                                    {item.isFeatured
                                      ? t.marketSystem.unfeatureBtn
                                      : t.marketSystem.featureBtn}
                                  </button>
                                  {repCount > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => jumpToTargetReports(item.id)}
                                      className="min-h-[32px] rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)] whitespace-nowrap"
                                    >
                                      {t.marketSystem.adminTabReports} ({repCount})
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => void deleteMarketplaceListing(item.id)}
                                    className="min-h-[32px] rounded-md border border-[var(--border-hairline)] px-2.5 py-1 text-xs font-medium text-[var(--status-danger)] whitespace-nowrap"
                                  >
                                    {t.marketSystem.deleteBtn}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 6. REQUESTS MANAGEMENT */}
          {activeSection === 'requestsMgmt' && (
            <section className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {t.adminHub.sections.requestsMgmt}
                </h2>
                <input
                  type="text"
                  value={requestSearch}
                  onChange={(e) => setRequestSearch(e.target.value)}
                  placeholder={t.marketSystem.searchPlaceholder}
                  className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] sm:w-72"
                />
              </div>

              <Tabs
                activeId={requestFilter}
                onChange={(id) =>
                  setRequestFilter(id as 'all' | 'new_today' | 'pending' | 'reported')
                }
                items={[
                  { id: 'all', label: t.adminHub.filterAll, count: marketplaceRequests.length },
                  {
                    id: 'new_today',
                    label: t.adminHub.filterNewToday,
                    count: marketplaceRequests.filter((r) => r.createdAt.startsWith(todayKey)).length,
                  },
                  {
                    id: 'pending',
                    label: t.adminHub.filterPending,
                    count: marketplaceRequests.filter((r) => r.moderationStatus === 'pending').length,
                  },
                  {
                    id: 'reported',
                    label: t.adminHub.filterReported,
                    count: marketplaceRequests.filter((r) => reportedTargetIds.has(r.id)).length,
                  },
                ]}
              />

              {filteredRequests.length === 0 ? (
                <EmptyState title={t.marketSystem.noRequestsTitle} />
              ) : (
                <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                          <th className="px-3 py-3 font-medium">{t.adminHub.colRequestId}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colRequester}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colGame}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colType}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colTitle}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colDescription}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colBudget}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colImage}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colContact}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colCreatedAt}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colStatus}</th>
                          <th className="px-3 py-3 font-medium text-right">{t.adminHub.colActions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {filteredRequests.map((req) => {
                          const repCount = reportCountByTarget.get(req.id) ?? 0;
                          return (
                            <tr key={req.id} className="hover:bg-[var(--bg-elevated)] transition-colors align-top">
                              <td className="font-mono-num px-3 py-3 text-xs text-[var(--text-muted)] whitespace-nowrap">
                                {req.id}
                              </td>
                              <td className="px-3 py-3 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap">
                                {req.requesterName}
                              </td>
                              <td className="px-3 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                                {req.gameName}
                              </td>
                              <td className="px-3 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                                {t.marketSystem.requestCategories[req.category]}
                              </td>
                              <td className="px-3 py-3 text-xs font-semibold text-[var(--text-primary)] min-w-[160px]">
                                <button
                                  type="button"
                                  onClick={() => setInspectingRequest(req)}
                                  className="text-left hover:text-[var(--accent-primary)]"
                                >
                                  {req.title}
                                </button>
                              </td>
                              <td className="px-3 py-3 text-xs text-[var(--text-secondary)] max-w-[220px]">
                                <p className="line-clamp-2">{req.description}</p>
                              </td>
                              <td className="font-mono-num px-3 py-3 text-xs text-[var(--accent-primary)] whitespace-nowrap">
                                {formatMarketplacePrice(req.budgetMin, req.currency)}–
                                {formatMarketplacePrice(req.budgetMax, req.currency)}
                              </td>
                              <td className="px-3 py-3">
                                {req.imageUrl ? (
                                  <button
                                    type="button"
                                    onClick={() => setZoomedImageUrl(req.imageUrl!)}
                                    className="block h-10 w-14 overflow-hidden rounded border border-[var(--border-hairline)]"
                                  >
                                    <img
                                      src={req.imageUrl}
                                      alt={req.title}
                                      referrerPolicy="no-referrer"
                                      className="h-full w-full object-cover"
                                    />
                                  </button>
                                ) : (
                                  <span className="text-xs text-[var(--text-muted)]">—</span>
                                )}
                              </td>
                              <td className="px-3 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                                {rolePermissions.canViewPrivateContactInfo
                                  ? req.contactMethod
                                  : 'Restricted'}
                              </td>
                              <td className="font-mono-num px-3 py-3 text-xs text-[var(--text-muted)] whitespace-nowrap">
                                {req.createdAt.slice(0, 10)}
                              </td>
                              <td className="px-3 py-3 text-xs whitespace-nowrap">
                                <span
                                  className={`font-semibold ${
                                    req.moderationStatus === 'approved'
                                      ? 'text-[var(--status-success)]'
                                      : req.moderationStatus === 'pending'
                                        ? 'text-[var(--status-warning)]'
                                        : 'text-[var(--status-danger)]'
                                  }`}
                                >
                                  {t.marketSystem.moderationStatuses[req.moderationStatus]}
                                </span>
                                {!req.isActive && (
                                  <span className="block text-[11px] text-[var(--text-muted)]">
                                    ({t.adminHub.closeRequestBtn})
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-3 text-right">
                                <div className="inline-flex flex-wrap justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setInspectingRequest(req)}
                                    className="min-h-[30px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
                                  >
                                    {t.marketSystem.inspectBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      moderateMarketplaceRequest(req.id, {
                                        moderationStatus: 'approved',
                                        isActive: true,
                                      })
                                    }
                                    className="min-h-[30px] rounded-md bg-[var(--accent-primary)] px-2 py-1 text-xs font-semibold text-white whitespace-nowrap"
                                  >
                                    {t.marketSystem.approveBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      moderateMarketplaceRequest(req.id, {
                                        moderationStatus: 'rejected',
                                        isActive: false,
                                      })
                                    }
                                    className="min-h-[30px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
                                  >
                                    {t.marketSystem.rejectBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      moderateMarketplaceRequest(req.id, { isActive: !req.isActive })
                                    }
                                    className="min-h-[30px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap"
                                  >
                                    {req.isActive
                                      ? t.adminHub.closeRequestBtn
                                      : t.marketSystem.showBtn}
                                  </button>
                                  {repCount > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => jumpToTargetReports(req.id)}
                                      className="min-h-[30px] rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-1 text-xs font-semibold text-[var(--accent-primary)] whitespace-nowrap"
                                    >
                                      {repCount}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => void deleteMarketplaceRequest(req.id)}
                                    className="min-h-[30px] rounded-md border border-[var(--border-hairline)] px-2 py-1 text-xs font-medium text-[var(--status-danger)] whitespace-nowrap"
                                  >
                                    {t.marketSystem.deleteBtn}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 7. GAME ACCOUNT SALES */}
          {activeSection === 'accountSales' && (
            <section className="space-y-4">
              <AccountSafetyBanner />

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-xs font-medium text-[var(--text-secondary)]">
                {t.adminHub.noCredentialsNotice}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {t.adminHub.sections.accountSales}
                </h2>
                <input
                  type="text"
                  value={accountSearch}
                  onChange={(e) => setAccountSearch(e.target.value)}
                  placeholder={t.marketSystem.searchPlaceholder}
                  className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] sm:w-72"
                />
              </div>

              <Tabs
                activeId={accountSaleFilter}
                onChange={(id) =>
                  setAccountSaleFilter(id as 'all' | AccountSaleStatus | 'pending')
                }
                items={[
                  { id: 'all', label: t.adminHub.filterAll, count: accountListings.length },
                  {
                    id: 'pending',
                    label: t.adminHub.filterPending,
                    count: accountListings.filter((a) => a.moderationStatus === 'pending').length,
                  },
                  {
                    id: 'available',
                    label: t.marketSystem.saleStatuses.available,
                    count: accountListings.filter((a) => (a.saleStatus ?? 'available') === 'available').length,
                  },
                  {
                    id: 'reserved',
                    label: t.marketSystem.saleStatuses.reserved,
                    count: accountListings.filter((a) => a.saleStatus === 'reserved').length,
                  },
                  {
                    id: 'sold',
                    label: t.marketSystem.saleStatuses.sold,
                    count: accountListings.filter((a) => a.saleStatus === 'sold').length,
                  },
                ]}
              />

              {filteredAccounts.length === 0 ? (
                <EmptyState title={t.marketSystem.noListingsTitle} />
              ) : (
                <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                          <th className="px-3 py-3 font-medium">{t.adminHub.colGame}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colTitle}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colServer}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colLevel}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colRank}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colCharSkinItem}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colDescription}</th>
                          <th className="px-3 py-3 font-medium">{t.marketSystem.priceLabel}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colImage}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colSeller}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colCreatedAt}</th>
                          <th className="px-3 py-3 font-medium">{t.adminHub.colSaleStatus}</th>
                          <th className="px-3 py-3 font-medium text-right">{t.adminHub.colActions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {filteredAccounts.map((acc) => {
                          const repCount = reportCountByTarget.get(acc.id) ?? 0;
                          return (
                            <tr key={acc.id} className="hover:bg-[var(--bg-elevated)] transition-colors align-top">
                              <td className="px-3 py-3 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap">
                                {acc.gameName}
                              </td>
                              <td className="px-3 py-3 text-xs font-semibold text-[var(--text-primary)] min-w-[160px]">
                                <button
                                  type="button"
                                  onClick={() => setInspectingListing(acc)}
                                  className="text-left hover:text-[var(--accent-primary)]"
                                >
                                  {acc.title}
                                </button>
                                <p className="mt-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                                  {t.marketSystem.moderationStatuses[acc.moderationStatus]}
                                  {!acc.isActive ? ` · (${t.marketSystem.inactiveBadge})` : ''}
                                </p>
                              </td>
                              <td className="px-3 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                                {acc.serverRegion || '—'}
                              </td>
                              <td className="font-mono-num px-3 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                                {acc.accountLevel || '—'}
                              </td>
                              <td className="px-3 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                                {acc.accountRank || '—'}
                              </td>
                              <td className="px-3 py-3 text-xs text-[var(--text-secondary)] max-w-[190px]">
                                <p className="line-clamp-2">{acc.characterSkinDetails || '—'}</p>
                              </td>
                              <td className="px-3 py-3 text-xs text-[var(--text-secondary)] max-w-[200px]">
                                <p className="line-clamp-2">{acc.description}</p>
                              </td>
                              <td className="font-mono-num px-3 py-3 text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap">
                                {formatMarketplacePrice(acc.price, acc.currency)}
                              </td>
                              <td className="px-3 py-3">
                                <div className="flex gap-1">
                                  {acc.images.slice(0, 2).map((img) => (
                                    <button
                                      key={img.id}
                                      type="button"
                                      onClick={() => setZoomedImageUrl(img.url)}
                                      className="relative h-10 w-12 overflow-hidden rounded border border-[var(--border-hairline)]"
                                      title={t.adminHub.zoomImageBtn}
                                    >
                                      <img
                                        src={img.url}
                                        alt={acc.title}
                                        referrerPolicy="no-referrer"
                                        className="h-full w-full object-cover"
                                      />
                                    </button>
                                  ))}
                                  {acc.images.length === 0 && (
                                    <span className="text-xs text-[var(--text-muted)]">—</span>
                                  )}
                                </div>
                              </td>
                              <td className="px-3 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                                {acc.sellerName}
                              </td>
                              <td className="font-mono-num px-3 py-3 text-xs text-[var(--text-muted)] whitespace-nowrap">
                                {acc.createdAt.slice(0, 10)}
                              </td>
                              <td className="px-3 py-3">
                                <select
                                  aria-label={t.adminHub.colSaleStatus}
                                  value={acc.saleStatus ?? 'available'}
                                  onChange={(e) =>
                                    moderateMarketplaceListing(acc.id, {
                                      saleStatus: e.target.value as AccountSaleStatus,
                                    })
                                  }
                                  className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 text-xs font-medium text-[var(--text-primary)]"
                                >
                                  <option value="available">
                                    {t.marketSystem.saleStatuses.available}
                                  </option>
                                  <option value="reserved">
                                    {t.marketSystem.saleStatuses.reserved}
                                  </option>
                                  <option value="sold">{t.marketSystem.saleStatuses.sold}</option>
                                </select>
                              </td>
                              <td className="px-3 py-3 text-right">
                                <div className="inline-flex flex-wrap justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setInspectingListing(acc)}
                                    className="min-h-[30px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
                                  >
                                    {t.marketSystem.inspectBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      moderateMarketplaceListing(acc.id, {
                                        moderationStatus: 'approved',
                                        isActive: true,
                                      })
                                    }
                                    className="min-h-[30px] rounded-md bg-[var(--accent-primary)] px-2 py-1 text-xs font-semibold text-white whitespace-nowrap"
                                  >
                                    {t.marketSystem.approveBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      moderateMarketplaceListing(acc.id, {
                                        moderationStatus: 'rejected',
                                        isActive: false,
                                      })
                                    }
                                    className="min-h-[30px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
                                  >
                                    {t.marketSystem.rejectBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      moderateMarketplaceListing(acc.id, { isActive: !acc.isActive })
                                    }
                                    className="min-h-[30px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap"
                                  >
                                    {acc.isActive ? t.marketSystem.hideBtn : t.marketSystem.showBtn}
                                  </button>
                                  {repCount > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => jumpToTargetReports(acc.id)}
                                      className="min-h-[30px] rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-1 text-xs font-semibold text-[var(--accent-primary)] whitespace-nowrap"
                                    >
                                      {repCount}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 8. REPORTS & MODERATION AUDIT */}
          {activeSection === 'reportsModeration' && (
            <div className="space-y-6">
              <AdminModerationContentManager
                canManageRules={rolePermissions.canManageRolesAndSettings}
                canManageAnnouncements={rolePermissions.canManageRolesAndSettings}
                canManageRecords={rolePermissions.canModerateRequestsAndReports}
              />
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    {t.adminHub.sections.reportsModeration}
                  </h2>
                  {reportTargetFilter && (
                    <button
                      type="button"
                      onClick={() => setReportTargetFilter(null)}
                      className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                    >
                      {t.controls.resetFilters} ({reportTargetFilter})
                    </button>
                  )}
                </div>

                {visibleReports.length === 0 ? (
                  <EmptyState />
                ) : (
                  <div className="space-y-3">
                    {visibleReports.map((rep) => (
                      <article
                        key={rep.id}
                        className="flex flex-col gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-[var(--text-primary)]">
                              {rep.targetTitle}
                            </span>
                            <span className="text-[var(--text-muted)]">
                              ({rep.targetType}) · {rep.reporterName} ·{' '}
                              <span className="font-mono-num">{rep.createdAt.slice(0, 10)}</span>
                            </span>
                            <span
                              className={`font-semibold ${
                                rep.status === 'open'
                                  ? 'text-[var(--accent-primary)]'
                                  : 'text-[var(--text-muted)]'
                              }`}
                            >
                              {rep.status.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-[var(--status-warning)]">
                            {rep.reason}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">{rep.details}</p>
                        </div>

                        {rep.status === 'open' && rolePermissions.canModerateRequestsAndReports && (
                          <div className="flex flex-wrap gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => resolveMarketplaceReport(rep.id, 'reviewed', true)}
                              className="min-h-[36px] rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap"
                            >
                              {t.marketSystem.resolveFlagBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() => resolveMarketplaceReport(rep.id, 'dismissed', false)}
                              className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap"
                            >
                              {t.marketSystem.dismissReportBtn}
                            </button>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {/* Audit History */}
              <section className="space-y-3">
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {t.admin.auditHistory}
                </h2>
                <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                          <th className="px-4 py-3 font-medium">{t.admin.timestamp}</th>
                          <th className="px-4 py-3 font-medium">{t.admin.actor}</th>
                          <th className="px-4 py-3 font-medium">{t.admin.action}</th>
                          <th className="px-4 py-3 font-medium">{t.admin.target}</th>
                          <th className="px-4 py-3 font-medium">{t.admin.note}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {auditLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="font-mono-num px-4 py-3 text-xs text-[var(--text-muted)] whitespace-nowrap">
                              {log.timestamp}
                            </td>
                            <td className="px-4 py-3 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap">
                              {log.actor} ({log.actorRole})
                            </td>
                            <td className="px-4 py-3 text-xs font-medium text-[var(--accent-primary)]">
                              {log.action[language]}
                            </td>
                            <td className="px-4 py-3 text-xs text-[var(--text-primary)]">
                              {log.target}
                            </td>
                            <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                              {log.note[language]}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* 9. AI STATISTICS & SYSTEM ALERTS */}
          {activeSection === 'aiStats' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: t.adminHub.kpiAiCalls,
                    value: String(snapshot.aiTotalCalls),
                  },
                  {
                    label: 'lore-ai',
                    value: String(aiUsageLogs.filter((l) => l.endpoint === 'lore-ai').length),
                  },
                  {
                    label: 'admin-ai',
                    value: String(aiUsageLogs.filter((l) => l.endpoint === 'admin-ai').length),
                  },
                  {
                    label: 'Guest Quota Hits / Errors',
                    value: `${snapshot.aiQuotaHits} / ${snapshot.aiErrors}`,
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                  >
                    <p className="text-xs text-[var(--text-muted)]">{stat.label}</p>
                    <p className="font-mono-num mt-2 text-2xl font-bold text-[var(--text-primary)]">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                    {t.adminHub.aiStatsTitle}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {t.adminHub.aiStatsSubtitle}
                  </p>
                </div>

                {aiUsageLogs.length === 0 ? (
                  <EmptyState
                    title={
                      language === 'mn'
                        ? 'AI дуудалтын бүртгэл хараахан алга'
                        : 'No AI usage logs recorded yet'
                    }
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                          <th className="py-2.5 pr-4 font-medium">Endpoint</th>
                          <th className="py-2.5 pr-4 font-medium">Role</th>
                          <th className="py-2.5 pr-4 font-medium">Status</th>
                          <th className="py-2.5 pr-4 font-medium text-right">Tokens</th>
                          <th className="py-2.5 font-medium text-right">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {aiUsageLogs.slice(0, 30).map((log) => (
                          <tr key={log.id}>
                            <td className="font-mono-num py-2.5 pr-4 text-xs font-semibold text-[var(--text-primary)]">
                              {log.endpoint}
                            </td>
                            <td className="py-2.5 pr-4 text-xs text-[var(--text-secondary)]">
                              {log.actorRole}
                            </td>
                            <td className="py-2.5 pr-4 text-xs font-semibold">
                              <span
                                className={
                                  log.status === 'success'
                                    ? 'text-[var(--status-success)]'
                                    : log.status === 'quota_exceeded'
                                      ? 'text-[var(--status-warning)]'
                                      : 'text-[var(--status-danger)]'
                                }
                              >
                                {log.status}
                              </span>
                            </td>
                            <td className="font-mono-num py-2.5 pr-4 text-right text-xs text-[var(--text-secondary)]">
                              {log.tokensUsed}
                            </td>
                            <td className="font-mono-num py-2.5 text-right text-xs text-[var(--text-muted)]">
                              {log.createdAt.slice(0, 19).replace('T', ' ')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3">
                <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  {t.adminHub.systemAlertsTitle}
                </h2>
                {systemAlerts.length === 0 ? (
                  <EmptyState
                    title={
                      language === 'mn'
                        ? 'Системийн алдаа эсвэл анхааруулга бүртгэгдээгүй'
                        : 'No system errors or warnings recorded'
                    }
                  />
                ) : (
                  <div className="divide-y divide-[var(--border-hairline)]">
                    {systemAlerts.map((al) => (
                      <div
                        key={al.id}
                        className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="space-y-0.5 text-xs">
                          <div className="flex items-center gap-2">
                            <FileWarning
                              className={`h-3.5 w-3.5 ${
                                al.severity === 'error'
                                  ? 'text-[var(--status-danger)]'
                                  : 'text-[var(--status-warning)]'
                              }`}
                              aria-hidden="true"
                            />
                            <span className="font-semibold text-[var(--text-primary)]">
                              [{al.severity.toUpperCase()}] {al.source}
                            </span>
                            <span className="font-mono-num text-[var(--text-muted)]">
                              {al.createdAt.slice(0, 19).replace('T', ' ')}
                            </span>
                          </div>
                          <p className="text-[var(--text-secondary)]">{al.message}</p>
                        </div>
                        {al.resolved ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--status-success)] shrink-0">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Resolved
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void resolveSystemAlertEntry(al.id)}
                            className="min-h-[34px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap shrink-0"
                          >
                            {t.adminHub.resolveAlertBtn}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* 10. SETTINGS & RBAC MATRIX */}
          {activeSection === 'settings' && (
            <div className="space-y-6">
              <SeasonalAdminPanel />

              <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    {t.adminHub.rbacMatrixTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {t.adminHub.rbacMatrixSubtitle}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                        <th className="py-2.5 pr-4 font-medium">Role</th>
                        <th className="py-2.5 pr-4 font-medium">Admin Dashboard</th>
                        <th className="py-2.5 pr-4 font-medium">Admin AI</th>
                        <th className="py-2.5 pr-4 font-medium">Role / Settings</th>
                        <th className="py-2.5 pr-4 font-medium">Users / Ban</th>
                        <th className="py-2.5 pr-4 font-medium">Builds / Content</th>
                        <th className="py-2.5 pr-4 font-medium">Listings / Accounts</th>
                        <th className="py-2.5 pr-4 font-medium">Requests / Reports</th>
                        <th className="py-2.5 font-medium">Private Contact</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {RBAC_ROLES_ORDER.map((r) => {
                        const perms = getRolePermissions(r);
                        const cells = [
                          perms.canAccessAdminDashboard,
                          perms.canUseAdminAi,
                          perms.canManageRolesAndSettings,
                          perms.canManageUsersAndRestrictions,
                          perms.canReviewContentAndBuilds,
                          perms.canModerateListingsAndAccounts,
                          perms.canModerateRequestsAndReports,
                          perms.canViewPrivateContactInfo,
                        ];
                        return (
                          <tr key={r}>
                            <td className="py-3 pr-4 font-semibold text-[var(--text-primary)]">
                              {r.toUpperCase()}
                            </td>
                            {cells.map((allowed, idx) => (
                              <td key={idx} className="py-3 pr-4">
                                {allowed ? (
                                  <Check
                                    className="h-4 w-4 text-[var(--status-success)]"
                                    aria-label="Allowed"
                                  />
                                ) : (
                                  <X
                                    className="h-4 w-4 text-[var(--text-muted)]"
                                    aria-label="Denied"
                                  />
                                )}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-2 text-xs text-[var(--text-secondary)]">
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  Supabase & Edge Function Diagnostics
                </h3>
                <p>
                  Supabase Client:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {isSupabaseConfigured ? 'Configured (Public Anon Key only)' : 'Local Preview Mode'}
                  </strong>
                </p>
                <p>
                  User AI Endpoint: <code className="font-mono-num">supabase.functions.invoke('lore-ai')</code>
                </p>
                <p>
                  Admin AI Endpoint: <code className="font-mono-num">supabase.functions.invoke('admin-ai')</code>
                </p>
                <p className="text-[var(--text-muted)]">
                  API keys (`OPENAI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) are read strictly inside Supabase Edge Functions (`Deno.env.get`) and never shipped to client code.
                </p>
              </section>
            </div>
          )}
        </div>
      </div>

      {/* Inspect Marketplace Listing / Account Modal */}
      <Modal
        open={Boolean(inspectingListing)}
        onClose={() => setInspectingListing(null)}
        title={inspectingListing ? inspectingListing.title : ''}
      >
        {inspectingListing && (
          <div className="space-y-4 text-sm">
            {inspectingListing.images.length > 0 && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {inspectingListing.images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setZoomedImageUrl(img.url)}
                    className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-[var(--border-hairline)]"
                  >
                    <img
                      src={img.url}
                      alt={inspectingListing.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded bg-black/65 text-white">
                      <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-xs sm:grid-cols-2">
              <p>
                <span className="text-[var(--text-muted)]">{t.adminHub.colGame}: </span>
                <strong className="text-[var(--text-primary)]">{inspectingListing.gameName}</strong>
              </p>
              <p>
                <span className="text-[var(--text-muted)]">{t.marketSystem.priceLabel}: </span>
                <strong className="font-mono-num text-[var(--accent-primary)]">
                  {formatMarketplacePrice(inspectingListing.price, inspectingListing.currency)}
                </strong>
              </p>
              <p>
                <span className="text-[var(--text-muted)]">{t.adminHub.colSeller}: </span>
                <strong className="text-[var(--text-primary)]">
                  {inspectingListing.sellerName} ({inspectingListing.sellerHandle})
                </strong>
              </p>
              <p>
                <span className="text-[var(--text-muted)]">{t.adminHub.colContact}: </span>
                <strong className="text-[var(--text-primary)]">
                  {rolePermissions.canViewPrivateContactInfo
                    ? inspectingListing.contactMethod
                    : 'Restricted to Moderator/Admin/Owner'}
                </strong>
              </p>
              {inspectingListing.serverRegion && (
                <p>
                  <span className="text-[var(--text-muted)]">{t.adminHub.colServer}: </span>
                  <strong className="text-[var(--text-primary)]">
                    {inspectingListing.serverRegion}
                  </strong>
                </p>
              )}
              {inspectingListing.accountLevel && (
                <p>
                  <span className="text-[var(--text-muted)]">{t.adminHub.colLevel}: </span>
                  <strong className="font-mono-num text-[var(--text-primary)]">
                    {inspectingListing.accountLevel}
                  </strong>
                </p>
              )}
              {inspectingListing.accountRank && (
                <p>
                  <span className="text-[var(--text-muted)]">{t.adminHub.colRank}: </span>
                  <strong className="text-[var(--text-primary)]">
                    {inspectingListing.accountRank}
                  </strong>
                </p>
              )}
              {inspectingListing.characterSkinDetails && (
                <p className="sm:col-span-2">
                  <span className="text-[var(--text-muted)]">{t.adminHub.colCharSkinItem}: </span>
                  <strong className="text-[var(--text-primary)]">
                    {inspectingListing.characterSkinDetails}
                  </strong>
                </p>
              )}
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
              {inspectingListing.description}
            </p>

            <div className="flex flex-wrap justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    moderateMarketplaceListing(inspectingListing.id, {
                      moderationStatus: 'approved',
                      isActive: true,
                    });
                    setInspectingListing(null);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.marketSystem.approveBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    moderateMarketplaceListing(inspectingListing.id, {
                      moderationStatus: 'rejected',
                      isActive: false,
                    });
                    setInspectingListing(null);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.marketSystem.rejectBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    moderateMarketplaceListing(inspectingListing.id, {
                      isActive: !inspectingListing.isActive,
                    });
                    setInspectingListing(null);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
                >
                  {inspectingListing.isActive ? (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {inspectingListing.isActive ? t.marketSystem.hideBtn : t.marketSystem.showBtn}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    moderateMarketplaceListing(inspectingListing.id, {
                      isFeatured: !inspectingListing.isFeatured,
                    });
                    setInspectingListing(null);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
                >
                  <Star className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {inspectingListing.isFeatured
                      ? t.marketSystem.unfeatureBtn
                      : t.marketSystem.featureBtn}
                  </span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => jumpToTargetReports(inspectingListing.id)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)]"
              >
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {t.marketSystem.adminTabReports} (
                  {reportCountByTarget.get(inspectingListing.id) ?? 0})
                </span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Inspect Request Modal */}
      <Modal
        open={Boolean(inspectingRequest)}
        onClose={() => setInspectingRequest(null)}
        title={inspectingRequest ? inspectingRequest.title : ''}
      >
        {inspectingRequest && (
          <div className="space-y-4 text-sm">
            {inspectingRequest.imageUrl && (
              <button
                type="button"
                onClick={() => setZoomedImageUrl(inspectingRequest.imageUrl!)}
                className="relative block max-h-56 w-full overflow-hidden rounded-lg border border-[var(--border-hairline)]"
              >
                <img
                  src={inspectingRequest.imageUrl}
                  alt={inspectingRequest.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </button>
            )}
            <div className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-xs sm:grid-cols-2">
              <p>
                <span className="text-[var(--text-muted)]">{t.adminHub.colRequestId}: </span>
                <strong className="font-mono-num text-[var(--text-primary)]">
                  {inspectingRequest.id}
                </strong>
              </p>
              <p>
                <span className="text-[var(--text-muted)]">{t.adminHub.colRequester}: </span>
                <strong className="text-[var(--text-primary)]">
                  {inspectingRequest.requesterName} ({inspectingRequest.requesterHandle})
                </strong>
              </p>
              <p>
                <span className="text-[var(--text-muted)]">{t.adminHub.colGame}: </span>
                <strong className="text-[var(--text-primary)]">{inspectingRequest.gameName}</strong>
              </p>
              <p>
                <span className="text-[var(--text-muted)]">{t.adminHub.colBudget}: </span>
                <strong className="font-mono-num text-[var(--accent-primary)]">
                  {formatMarketplacePrice(inspectingRequest.budgetMin, inspectingRequest.currency)}–
                  {formatMarketplacePrice(inspectingRequest.budgetMax, inspectingRequest.currency)}
                </strong>
              </p>
              <p className="sm:col-span-2">
                <span className="text-[var(--text-muted)]">{t.adminHub.colContact}: </span>
                <strong className="text-[var(--text-primary)]">
                  {rolePermissions.canViewPrivateContactInfo
                    ? inspectingRequest.contactMethod
                    : 'Restricted to Moderator/Admin/Owner'}
                </strong>
              </p>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
              {inspectingRequest.description}
            </p>
            <div className="flex flex-wrap justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    moderateMarketplaceRequest(inspectingRequest.id, {
                      moderationStatus: 'approved',
                      isActive: true,
                    });
                    setInspectingRequest(null);
                  }}
                  className="min-h-[36px] rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  {t.marketSystem.approveBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    moderateMarketplaceRequest(inspectingRequest.id, {
                      moderationStatus: 'rejected',
                      isActive: false,
                    });
                    setInspectingRequest(null);
                  }}
                  className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                >
                  {t.marketSystem.rejectBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    moderateMarketplaceRequest(inspectingRequest.id, {
                      isActive: !inspectingRequest.isActive,
                    });
                    setInspectingRequest(null);
                  }}
                  className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
                >
                  {inspectingRequest.isActive ? t.adminHub.closeRequestBtn : t.marketSystem.showBtn}
                </button>
              </div>
              <button
                type="button"
                onClick={() => jumpToTargetReports(inspectingRequest.id)}
                className="min-h-[36px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)]"
              >
                {t.marketSystem.adminTabReports} (
                {reportCountByTarget.get(inspectingRequest.id) ?? 0})
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Image Zoom Lightbox Modal */}
      <Modal
        open={Boolean(zoomedImageUrl)}
        onClose={() => setZoomedImageUrl(null)}
        title={t.adminHub.zoomImageBtn}
      >
        {zoomedImageUrl && (
          <div className="space-y-3">
            <img
              src={zoomedImageUrl}
              alt="Zoomed marketplace preview"
              referrerPolicy="no-referrer"
              className="max-h-[70vh] w-full rounded-xl border border-[var(--border-hairline)] object-contain bg-black/40"
            />
          </div>
        )}
      </Modal>

      {/* Build Review Modal */}
      <Modal
        open={Boolean(reviewingBuild)}
        onClose={() => setReviewingBuild(null)}
        title={
          reviewingBuild
            ? `${reviewingBuild.characterName} — ${reviewingBuild.title[language]}`
            : ''
        }
      >
        {reviewingBuild && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                {t.genshin.contributor}: {reviewingBuild.contributor}
              </span>
              <StatusIndicator status={reviewingBuild.status} />
            </div>

            <textarea
              rows={3}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder={t.admin.note}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)]"
            />

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ALL_REVIEW_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => applyReviewDecision(st)}
                  className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    st === 'Published'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-hover)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-border)]'
                  }`}
                >
                  {t.statuses[st]}
                </button>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
