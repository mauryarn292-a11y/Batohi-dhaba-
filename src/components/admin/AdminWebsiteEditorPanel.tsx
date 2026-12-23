import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  Globe,
  History,
  Image as ImageIcon,
  Layers,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Send,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRoyalApp } from '../../context/RoyalAppContext';
import { ROYAL_IMAGES } from '../../data/royalSeed';
import { toDateLabel } from '../../lib/firebase';
import { uploadOwnerMediaFile } from '../../lib/mediaUploadClient';
import type {
  AppRoute,
  ContentVersionDoc,
  RestaurantSettings,
  SiteConfigDoc,
  SiteCustomSection,
} from '../../types/royal';

type EditorSubTab = 'homepage' | 'sections' | 'info' | 'history';

const ROUTE_OPTIONS: { value: AppRoute; label: string }[] = [
  { value: 'home', label: 'Home' },
  { value: 'menu', label: 'Full Menu' },
  { value: 'categories', label: 'Categories' },
  { value: 'offers', label: 'Offers & Coupons' },
  { value: 'about', label: 'About Us' },
  { value: 'contact', label: 'Contact & Reserve' },
  { value: 'faq', label: 'FAQ' },
  { value: 'orders', label: 'My Orders' },
];

const PRESET_BANNERS = [
  { label: 'Night Exterior', url: ROYAL_IMAGES.realExteriorNight },
  { label: 'Glass Facade', url: ROYAL_IMAGES.realGlassFacadeNight },
  { label: 'AC Entrance', url: ROYAL_IMAGES.realAcEntrance },
  { label: 'Modern Dining Hall', url: ROYAL_IMAGES.realDiningModern },
  { label: 'Classic Family Hall', url: ROYAL_IMAGES.realDiningClassic },
  { label: 'Batohi Special Thali', url: ROYAL_IMAGES.realThali },
  { label: 'Paneer Dosa', url: ROYAL_IMAGES.southIndianDosa },
  { label: 'Snacks Counter', url: ROYAL_IMAGES.realSnacksCounter },
  { label: 'Sweets Display', url: ROYAL_IMAGES.realSweetsCounter },
  { label: 'Hero Platter', url: ROYAL_IMAGES.hero },
];

function cloneConfig(cfg: SiteConfigDoc): SiteConfigDoc {
  return {
    ...cfg,
    marqueeItems: [...(cfg.marqueeItems || [])],
    customSections: (cfg.customSections || []).map((s) => ({ ...s })),
  };
}

export function AdminWebsiteEditorPanel() {
  const {
    draftSiteConfig,
    publishedSiteConfig,
    hasDraftChanges,
    contentVersions,
    settings,
    isAdmin,
    isSuperAdmin,
    adminSaveDraftSiteConfig,
    adminPublishSiteConfig,
    adminCancelDraftChanges,
    adminRestoreContentVersion,
    setCmsPreviewMode,
    navigate,
    adminSaveSettings,
    notify,
  } = useRoyalApp();

  const [subTab, setSubTab] = useState<EditorSubTab>('homepage');
  const [form, setForm] = useState<SiteConfigDoc>(() => cloneConfig(draftSiteConfig));
  const [infoForm, setInfoForm] = useState<RestaurantSettings>(settings);
  const [marqueeText, setMarqueeText] = useState((draftSiteConfig.marqueeItems || []).join('\n'));
  const [dirtyLocal, setDirtyLocal] = useState(false);

  const [savingDraft, setSavingDraft] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [savingInfo, setSavingInfo] = useState(false);
  const [uploadingField, setUploadingField] = useState<'hero' | 'banner' | 'section' | null>(null);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [publishLabel, setPublishLabel] = useState('');
  const [restoringId, setRestoringId] = useState<string | null>(null);

  // Section editor modal
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [sectionDraft, setSectionDraft] = useState<SiteCustomSection>({
    id: '',
    eyebrow: '',
    heading: '',
    body: '',
    imageUrl: '',
    ctaLabel: 'Explore Menu',
    ctaRoute: 'menu',
    ctaHref: '',
    style: 'cream',
    isActive: true,
  });

  const heroFileRef = useRef<HTMLInputElement>(null);
  const bannerFileRef = useRef<HTMLInputElement>(null);
  const sectionFileRef = useRef<HTMLInputElement>(null);

  // Sync from context only when no unsaved local edits
  useEffect(() => {
    if (!dirtyLocal) {
      setForm(cloneConfig(draftSiteConfig));
      setMarqueeText((draftSiteConfig.marqueeItems || []).join('\n'));
    }
  }, [draftSiteConfig, dirtyLocal]);

  useEffect(() => {
    setInfoForm(settings);
  }, [settings]);

  const updateField = <K extends keyof SiteConfigDoc>(key: K, value: SiteConfigDoc[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirtyLocal(true);
  };

  const buildCurrentConfig = (): SiteConfigDoc => ({
    ...form,
    marqueeItems: marqueeText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 12),
    customSections: form.customSections.map((s) => ({ ...s })),
  });

  const handleImageUpload = async (
    file: File | undefined,
    target: 'hero' | 'banner' | 'section',
  ) => {
    if (!file) return;
    if (!isSuperAdmin) {
      notify('Direct file upload is locked to the owner account. Paste an HTTPS URL or pick a preset below.', 'info');
      return;
    }
    setUploadingField(target);
    try {
      const result = await uploadOwnerMediaFile(file);
      if (result.type !== 'photo') {
        notify('Please upload a JPG, PNG, or WebP image for this section.', 'error');
        return;
      }
      if (target === 'hero') updateField('heroBgImageUrl', result.url);
      if (target === 'banner') updateField('bannerImageUrl', result.url);
      if (target === 'section') setSectionDraft((prev) => ({ ...prev, imageUrl: result.url }));
      notify('Image uploaded successfully.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    try {
      await adminSaveDraftSiteConfig(buildCurrentConfig());
      setDirtyLocal(false);
    } finally {
      setSavingDraft(false);
    }
  };

  const handlePreviewWebsite = async () => {
    if (dirtyLocal) {
      setSavingDraft(true);
      try {
        await adminSaveDraftSiteConfig(buildCurrentConfig());
        setDirtyLocal(false);
      } finally {
        setSavingDraft(false);
      }
    }
    setCmsPreviewMode(true);
    navigate('home');
  };

  const handleConfirmPublish = async (e: FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    try {
      await adminPublishSiteConfig(buildCurrentConfig(), publishLabel.trim() || undefined);
      setDirtyLocal(false);
      setPublishConfirmOpen(false);
      setPublishLabel('');
    } finally {
      setPublishing(false);
    }
  };

  const handleCancelChanges = async () => {
    setCancelling(true);
    try {
      await adminCancelDraftChanges();
      setForm(cloneConfig(publishedSiteConfig));
      setMarqueeText((publishedSiteConfig.marqueeItems || []).join('\n'));
      setDirtyLocal(false);
    } finally {
      setCancelling(false);
    }
  };

  const handleRestoreVersion = async (ver: ContentVersionDoc, publishNow: boolean) => {
    setRestoringId(ver.id);
    try {
      await adminRestoreContentVersion(ver, publishNow);
      setDirtyLocal(false);
    } finally {
      setRestoringId(null);
    }
  };

  const handleSaveInfo = async (e: FormEvent) => {
    e.preventDefault();
    setSavingInfo(true);
    try {
      await adminSaveSettings(infoForm);
    } finally {
      setSavingInfo(false);
    }
  };

  // Custom section CRUD
  const openAddSection = () => {
    setEditingSectionId(null);
    setSectionDraft({
      id: `sec-${Date.now()}`,
      eyebrow: 'Special Highlight',
      heading: '',
      body: '',
      imageUrl: ROYAL_IMAGES.realDiningModern,
      ctaLabel: 'Order Now',
      ctaRoute: 'menu',
      ctaHref: '',
      style: 'cream',
      isActive: true,
    });
    setSectionModalOpen(true);
  };

  const openEditSection = (sec: SiteCustomSection) => {
    setEditingSectionId(sec.id);
    setSectionDraft({ ...sec });
    setSectionModalOpen(true);
  };

  const handleSaveSectionModal = (e: FormEvent) => {
    e.preventDefault();
    if (!sectionDraft.heading.trim() || !sectionDraft.body.trim()) {
      notify('Section heading and description are required.', 'error');
      return;
    }
    const clean: SiteCustomSection = {
      ...sectionDraft,
      heading: sectionDraft.heading.trim(),
      eyebrow: sectionDraft.eyebrow?.trim() || '',
      body: sectionDraft.body.trim(),
      imageUrl: sectionDraft.imageUrl?.trim() || '',
      ctaLabel: sectionDraft.ctaLabel?.trim() || '',
      ctaHref: sectionDraft.ctaHref?.trim() || '',
    };
    setForm((prev) => {
      const exists = prev.customSections.some((s) => s.id === editingSectionId);
      const nextSections = exists
        ? prev.customSections.map((s) => (s.id === editingSectionId ? clean : s))
        : [...prev.customSections, clean];
      return { ...prev, customSections: nextSections };
    });
    setDirtyLocal(true);
    setSectionModalOpen(false);
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= form.customSections.length) return;
    setForm((prev) => {
      const copy = [...prev.customSections];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return { ...prev, customSections: copy };
    });
    setDirtyLocal(true);
  };

  const toggleSectionActive = (id: string) => {
    setForm((prev) => ({
      ...prev,
      customSections: prev.customSections.map((s) =>
        s.id === id ? { ...s, isActive: !s.isActive } : s,
      ),
    }));
    setDirtyLocal(true);
  };

  const deleteSection = (id: string) => {
    setForm((prev) => ({
      ...prev,
      customSections: prev.customSections.filter((s) => s.id !== id),
    }));
    setDirtyLocal(true);
  };

  const showDraftBadge = hasDraftChanges || dirtyLocal;

  return (
    <div className="space-y-6">
      {/* Sticky Draft / Live Control Bar */}
      <div className="sticky top-0 z-20 -mx-5 sm:-mx-7 -mt-5 sm:-mt-7 px-5 sm:px-7 py-4 bg-[#120F0C]/95 backdrop-blur border-b border-[#D6AD60]/30 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D6AD60] inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" /> No-Code Website Editor
            </p>
            <span
              className={`px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                showDraftBadge
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
              }`}
            >
              {dirtyLocal
                ? 'Unsaved Local Edits'
                : hasDraftChanges
                  ? 'Draft Mode · Unpublished Changes'
                  : 'All Changes Live'}
            </span>
          </div>
          <p className="text-xs text-[#A89F91]">
            Edit safely in Draft Mode, preview live on the storefront, then Publish Changes. Previous versions are auto-saved.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!isAdmin || savingDraft}
            onClick={() => void handleSaveDraft()}
            className="h-9 px-3.5 border border-[#D6AD60]/45 text-[#F5EFE4] hover:border-[#D6AD60] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {savingDraft ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            onClick={() => void handlePreviewWebsite()}
            className="h-9 px-3.5 border border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Website</span>
          </button>

          {showDraftBadge && (
            <button
              type="button"
              disabled={!isAdmin || cancelling}
              onClick={() => void handleCancelChanges()}
              className="h-9 px-3 border border-white/20 text-[#A89F91] hover:text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Cancel Changes</span>
            </button>
          )}

          <button
            type="button"
            disabled={!isAdmin || publishing}
            onClick={() => setPublishConfirmOpen(true)}
            className="h-9 px-4 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Publish Changes</span>
          </button>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'homepage', label: 'Homepage Editor', icon: Globe },
            { id: 'sections', label: `Custom Sections (${form.customSections.length})`, icon: Layers },
            { id: 'info', label: 'Restaurant Info & Socials', icon: Store },
            { id: 'history', label: `Version History (${contentVersions.length})`, icon: History },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`h-10 px-4 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                active
                  ? 'bg-[#D6AD60] text-[#080706] border-[#D6AD60]'
                  : 'bg-[#15120E] text-[#F5EFE4]/85 border-[#D6AD60]/25 hover:border-[#D6AD60]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* HOMEPAGE EDITOR */}
      {subTab === 'homepage' && (
        <div className="space-y-6">
          {/* Announcement Strip */}
          <div className="p-5 border border-[#D6AD60]/25 bg-[#120F0C] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg text-[#F5EFE4]">Top Announcement Bar</h3>
              <label className="inline-flex items-center gap-2 text-xs text-[#F5EFE4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.announcementActive}
                  onChange={(e) => updateField('announcementActive', e.target.checked)}
                />
                Show on Homepage
              </label>
            </div>
            <input
              value={form.announcementText}
              onChange={(e) => updateField('announcementText', e.target.value)}
              placeholder="e.g., 100% Pure Veg · Open 24 Hours on NH-30 · Flat 10% off with BATOHI10"
              className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
            />
          </div>

          {/* Hero Section */}
          <div className="p-5 border border-[#D6AD60]/25 bg-[#120F0C] space-y-4">
            <div className="border-b border-[#D6AD60]/15 pb-3">
              <h3 className="font-display text-lg text-[#F5EFE4]">Hero Section</h3>
              <p className="text-[11px] text-[#A89F91]">
                Leave Main Heading or Description blank to display each rotating signature dish&apos;s own name &amp; story automatically.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="text-[11px] text-[#A89F91]">Hero Eyebrow</span>
                <input
                  value={form.heroEyebrow}
                  onChange={(e) => updateField('heroEyebrow', e.target.value)}
                  className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#A89F91]">Main Heading Override (optional)</span>
                <input
                  value={form.heroHeading}
                  onChange={(e) => updateField('heroHeading', e.target.value)}
                  placeholder="Leave empty for live dish name"
                  className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-[#A89F91]">Hero Description Override (optional)</span>
              <textarea
                rows={2}
                value={form.heroDescription}
                onChange={(e) => updateField('heroDescription', e.target.value)}
                placeholder="Leave empty for live dish description"
                className="w-full p-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] text-[#A89F91]">Primary Button Text</span>
                <input
                  value={form.heroPrimaryCtaLabel}
                  onChange={(e) => updateField('heroPrimaryCtaLabel', e.target.value)}
                  className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#A89F91]">Primary Button Link</span>
                <select
                  value={form.heroPrimaryCtaRoute}
                  onChange={(e) => updateField('heroPrimaryCtaRoute', e.target.value as AppRoute)}
                  className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                >
                  {ROUTE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#A89F91]">Secondary Button Text</span>
                <input
                  value={form.heroSecondaryCtaLabel}
                  onChange={(e) => updateField('heroSecondaryCtaLabel', e.target.value)}
                  className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#A89F91]">Secondary Button Link</span>
                <select
                  value={form.heroSecondaryCtaRoute}
                  onChange={(e) => updateField('heroSecondaryCtaRoute', e.target.value as AppRoute)}
                  className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                >
                  {ROUTE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] text-[#A89F91] block">Hero Background Image (optional overlay)</span>
              <div className="flex flex-wrap gap-2">
                <input
                  value={form.heroBgImageUrl}
                  onChange={(e) => updateField('heroBgImageUrl', e.target.value)}
                  placeholder="Optional background image URL or upload"
                  className="flex-1 min-w-[220px] h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                />
                <input
                  ref={heroFileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    void handleImageUpload(e.target.files?.[0], 'hero');
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingField === 'hero'}
                  onClick={() => heroFileRef.current?.click()}
                  className="h-10 px-3.5 border border-[#D6AD60]/45 text-xs font-semibold text-[#D6AD60] hover:bg-[#D6AD60]/10 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {uploadingField === 'hero' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Upload Image</span>
                </button>
                {form.heroBgImageUrl && (
                  <button
                    type="button"
                    onClick={() => updateField('heroBgImageUrl', '')}
                    className="h-10 px-3 border border-white/20 text-xs text-[#A89F91] hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {PRESET_BANNERS.slice(0, 6).map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => updateField('heroBgImageUrl', p.url)}
                    className={`shrink-0 border cursor-pointer ${
                      form.heroBgImageUrl === p.url ? 'border-[#D6AD60]' : 'border-white/10'
                    }`}
                    title={p.label}
                  >
                    <img src={p.url} alt={p.label} className="w-16 h-10 object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 24-Hour Dark Feature Banner */}
          <div className="p-5 border border-[#D6AD60]/25 bg-[#120F0C] space-y-4">
            <h3 className="font-display text-lg text-[#F5EFE4] border-b border-[#D6AD60]/15 pb-3">
              Homepage Feature Banner
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="text-[11px] text-[#A89F91]">Banner Eyebrow</span>
                <input
                  value={form.bannerEyebrow}
                  onChange={(e) => updateField('bannerEyebrow', e.target.value)}
                  className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#A89F91]">Banner Heading</span>
                <input
                  value={form.bannerHeading}
                  onChange={(e) => updateField('bannerHeading', e.target.value)}
                  className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] text-[#A89F91]">Banner Description</span>
              <textarea
                rows={2}
                value={form.bannerBody}
                onChange={(e) => updateField('bannerBody', e.target.value)}
                className="w-full p-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
              />
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="text-[11px] text-[#A89F91]">CTA Button Text</span>
                <input
                  value={form.bannerCtaLabel}
                  onChange={(e) => updateField('bannerCtaLabel', e.target.value)}
                  className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#A89F91]">CTA Link (https://... or #menu)</span>
                <input
                  value={form.bannerCtaHref}
                  onChange={(e) => updateField('bannerCtaHref', e.target.value)}
                  className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                />
              </label>
            </div>
            <div className="space-y-2">
              <span className="text-[11px] text-[#A89F91] block">Banner Photo</span>
              <div className="flex flex-wrap gap-2">
                <input
                  value={form.bannerImageUrl}
                  onChange={(e) => updateField('bannerImageUrl', e.target.value)}
                  className="flex-1 min-w-[220px] h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                />
                <input
                  ref={bannerFileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    void handleImageUpload(e.target.files?.[0], 'banner');
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingField === 'banner'}
                  onClick={() => bannerFileRef.current?.click()}
                  className="h-10 px-3.5 border border-[#D6AD60]/45 text-xs font-semibold text-[#D6AD60] hover:bg-[#D6AD60]/10 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {uploadingField === 'banner' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Upload Banner</span>
                </button>
              </div>
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {PRESET_BANNERS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => updateField('bannerImageUrl', p.url)}
                    className={`shrink-0 border-2 cursor-pointer ${
                      form.bannerImageUrl === p.url ? 'border-[#D6AD60]' : 'border-transparent'
                    }`}
                    title={p.label}
                  >
                    <img src={p.url} alt={p.label} className="w-16 h-10 object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Marquee Items */}
          <div className="p-5 border border-[#D6AD60]/25 bg-[#120F0C] space-y-3">
            <h3 className="font-display text-lg text-[#F5EFE4]">Scrolling Ticker / Marquee Items</h3>
            <p className="text-[11px] text-[#A89F91]">Enter one short phrase per line (up to 12 items).</p>
            <textarea
              rows={5}
              value={marqueeText}
              onChange={(e) => {
                setMarqueeText(e.target.value);
                setDirtyLocal(true);
              }}
              className="w-full p-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] font-mono leading-relaxed"
            />
          </div>

          {/* About Intro on CMS */}
          <div className="p-5 border border-[#D6AD60]/25 bg-[#120F0C] space-y-3">
            <h3 className="font-display text-lg text-[#F5EFE4]">About Story Block</h3>
            <input
              value={form.aboutHeading}
              onChange={(e) => updateField('aboutHeading', e.target.value)}
              placeholder="About Heading"
              className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
            />
            <textarea
              rows={3}
              value={form.aboutBody}
              onChange={(e) => updateField('aboutBody', e.target.value)}
              placeholder="Tell guests about Batohi Dhaba's highway legacy and 100% pure veg kitchen..."
              className="w-full p-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
            />
          </div>
        </div>
      )}

      {/* CUSTOM SECTIONS */}
      {subTab === 'sections' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 border border-[#D6AD60]/25 bg-[#120F0C]">
            <div>
              <h3 className="font-display text-lg text-[#F5EFE4]">Homepage Custom Sections</h3>
              <p className="text-xs text-[#A89F91]">
                Add promotional bands, festival specials, highway catering callouts, or remove them anytime. Remember to Save Draft &amp; Publish.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddSection}
              className="h-9 px-4 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Section</span>
            </button>
          </div>

          {form.customSections.length === 0 ? (
            <div className="p-10 border border-[#D6AD60]/20 bg-[#120F0C] text-center space-y-2 text-xs text-[#A89F91]">
              <Layers className="w-6 h-6 mx-auto text-[#D6AD60]/60" />
              <p>No custom sections added yet. Click &ldquo;Add New Section&rdquo; to build one without code.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {form.customSections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="p-4 border border-[#D6AD60]/25 bg-[#120F0C] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {sec.imageUrl ? (
                      <img
                        src={sec.imageUrl}
                        alt={sec.heading}
                        className="w-20 h-14 object-cover border border-[#D6AD60]/25 shrink-0"
                      />
                    ) : (
                      <div className="w-20 h-14 bg-[#1E1A14] border border-[#D6AD60]/20 flex items-center justify-center shrink-0">
                        <ImageIcon className="w-4 h-4 text-[#A89F91]" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#F5EFE4] truncate">{sec.heading}</p>
                        <span className="px-2 py-0.5 text-[10px] uppercase border border-[#D6AD60]/30 text-[#D6AD60]">
                          {sec.style || 'cream'}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] uppercase border ${
                            sec.isActive
                              ? 'border-emerald-400/40 text-emerald-300'
                              : 'border-white/20 text-[#A89F91]'
                          }`}
                        >
                          {sec.isActive ? 'Visible' : 'Hidden'}
                        </span>
                      </div>
                      <p className="text-xs text-[#A89F91] line-clamp-2">{sec.body}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      className="p-2 border border-[#D6AD60]/25 text-[#F5EFE4] hover:border-[#D6AD60] disabled:opacity-30 cursor-pointer"
                      aria-label="Move section up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === form.customSections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      className="p-2 border border-[#D6AD60]/25 text-[#F5EFE4] hover:border-[#D6AD60] disabled:opacity-30 cursor-pointer"
                      aria-label="Move section down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSectionActive(sec.id)}
                      className="px-2.5 h-8 border border-[#D6AD60]/25 text-[11px] text-[#F5EFE4] hover:border-[#D6AD60] cursor-pointer"
                    >
                      {sec.isActive ? 'Hide' : 'Show'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditSection(sec)}
                      className="p-2 border border-[#D6AD60]/25 text-[#D6AD60] hover:bg-[#D6AD60]/10 cursor-pointer"
                      aria-label="Edit section"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSection(sec.id)}
                      className="p-2 border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
                      aria-label="Delete section"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* RESTAURANT INFO & SOCIALS */}
      {subTab === 'info' && (
        <form onSubmit={handleSaveInfo} className="p-5 border border-[#D6AD60]/25 bg-[#120F0C] space-y-5">
          <div className="border-b border-[#D6AD60]/15 pb-3">
            <h3 className="font-display text-lg text-[#F5EFE4]">Restaurant Info &amp; Social Media Links</h3>
            <p className="text-xs text-[#A89F91]">
              {isSuperAdmin
                ? 'Changes update live across the header, footer, Contact page, and WhatsApp links.'
                : 'Owner-only edit permission. You can view the current verified restaurant info below.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-[11px] text-[#A89F91]">Restaurant Name</span>
              <input
                disabled={!isSuperAdmin}
                value={infoForm.name}
                onChange={(e) => setInfoForm({ ...infoForm, name: e.target.value })}
                className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] disabled:opacity-60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#A89F91]">Tagline</span>
              <input
                disabled={!isSuperAdmin}
                value={infoForm.tagline}
                onChange={(e) => setInfoForm({ ...infoForm, tagline: e.target.value })}
                className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] disabled:opacity-60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#A89F91]">Phone Number</span>
              <input
                disabled={!isSuperAdmin}
                value={infoForm.phone}
                onChange={(e) => setInfoForm({ ...infoForm, phone: e.target.value })}
                className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] disabled:opacity-60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#A89F91]">WhatsApp Number (digits only)</span>
              <input
                disabled={!isSuperAdmin}
                value={infoForm.whatsappNumber}
                onChange={(e) => setInfoForm({ ...infoForm, whatsappNumber: e.target.value })}
                className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] font-mono disabled:opacity-60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#A89F91]">Opening Hours</span>
              <input
                disabled={!isSuperAdmin}
                value={infoForm.openingHours}
                onChange={(e) => setInfoForm({ ...infoForm, openingHours: e.target.value })}
                className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] disabled:opacity-60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#A89F91]">Support Email</span>
              <input
                type="email"
                disabled={!isSuperAdmin}
                value={infoForm.email || ''}
                onChange={(e) => setInfoForm({ ...infoForm, email: e.target.value })}
                className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] disabled:opacity-60"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] text-[#A89F91]">Full Address</span>
            <input
              disabled={!isSuperAdmin}
              value={infoForm.address}
              onChange={(e) => setInfoForm({ ...infoForm, address: e.target.value })}
              className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] disabled:opacity-60"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] text-[#A89F91]">About Us Story</span>
            <textarea
              rows={3}
              disabled={!isSuperAdmin}
              value={infoForm.aboutStory || ''}
              onChange={(e) => setInfoForm({ ...infoForm, aboutStory: e.target.value })}
              className="w-full p-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] disabled:opacity-60"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#D6AD60]/15">
            <label className="space-y-1">
              <span className="text-[11px] text-[#A89F91]">Instagram URL</span>
              <input
                type="url"
                disabled={!isSuperAdmin}
                placeholder="https://instagram.com/..."
                value={infoForm.socialInstagram || ''}
                onChange={(e) => setInfoForm({ ...infoForm, socialInstagram: e.target.value })}
                className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] disabled:opacity-60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#A89F91]">Facebook URL</span>
              <input
                type="url"
                disabled={!isSuperAdmin}
                placeholder="https://facebook.com/..."
                value={infoForm.socialFacebook || ''}
                onChange={(e) => setInfoForm({ ...infoForm, socialFacebook: e.target.value })}
                className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] disabled:opacity-60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#A89F91]">YouTube URL</span>
              <input
                type="url"
                disabled={!isSuperAdmin}
                placeholder="https://youtube.com/..."
                value={infoForm.socialYoutube || ''}
                onChange={(e) => setInfoForm({ ...infoForm, socialYoutube: e.target.value })}
                className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] disabled:opacity-60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#A89F91]">Google Maps URL</span>
              <input
                type="url"
                disabled={!isSuperAdmin}
                placeholder="https://maps.google.com/..."
                value={infoForm.googleMapsUrl || ''}
                onChange={(e) => setInfoForm({ ...infoForm, googleMapsUrl: e.target.value })}
                className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] disabled:opacity-60"
              />
            </label>
          </div>

          {isSuperAdmin && (
            <button
              type="submit"
              disabled={savingInfo}
              className="h-10 px-6 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingInfo ? 'Saving...' : 'Save Restaurant Info'}</span>
            </button>
          )}
        </form>
      )}

      {/* VERSION HISTORY */}
      {subTab === 'history' && (
        <div className="space-y-3">
          <div className="p-4 border border-[#D6AD60]/25 bg-[#120F0C]">
            <h3 className="font-display text-lg text-[#F5EFE4]">Immutable Content Version History</h3>
            <p className="text-xs text-[#A89F91]">
              Every time you publish website updates, the previous live version is backed up automatically so you can restore it in one click.
            </p>
          </div>

          {contentVersions.length === 0 ? (
            <div className="p-8 border border-[#D6AD60]/20 bg-[#120F0C] text-xs text-[#A89F91]">
              No backups yet. Backups are created automatically each time you click &ldquo;Publish Changes&rdquo;.
            </div>
          ) : (
            contentVersions.map((ver) => (
              <div
                key={ver.id}
                className="p-4 border border-[#D6AD60]/25 bg-[#120F0C] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <p className="font-semibold text-[#F5EFE4]">{ver.label}</p>
                  <p className="text-[#A89F91]">
                    Saved {toDateLabel(ver.createdAt)} · Banner: {ver.snapshot.bannerHeading || 'Default'} ·{' '}
                    {ver.snapshot.customSections?.length || 0} custom sections
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!isAdmin || restoringId === ver.id}
                    onClick={() => void handleRestoreVersion(ver, false)}
                    className="h-8 px-3 border border-[#D6AD60]/40 text-[#F5EFE4] hover:border-[#D6AD60] cursor-pointer disabled:opacity-50"
                  >
                    Restore to Draft
                  </button>
                  <button
                    type="button"
                    disabled={!isAdmin || restoringId === ver.id}
                    onClick={() => void handleRestoreVersion(ver, true)}
                    className="h-8 px-3 bg-[#D6AD60] text-[#080706] font-bold cursor-pointer disabled:opacity-50"
                  >
                    {restoringId === ver.id ? 'Restoring...' : 'Restore & Publish'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Add / Edit Section Modal */}
      {sectionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSectionModal}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#120F0C] border border-[#D6AD60]/40 p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#D6AD60]/20 pb-3">
              <h3 className="font-display text-lg text-[#F5EFE4]">
                {editingSectionId ? 'Edit Custom Section' : 'Add Custom Section'}
              </h3>
              <button
                type="button"
                onClick={() => setSectionModalOpen(false)}
                className="text-[#A89F91] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Eyebrow (e.g., Highway Catering)"
                value={sectionDraft.eyebrow || ''}
                onChange={(e) => setSectionDraft({ ...sectionDraft, eyebrow: e.target.value })}
                className="h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
              />
              <select
                value={sectionDraft.style || 'cream'}
                onChange={(e) =>
                  setSectionDraft({
                    ...sectionDraft,
                    style: e.target.value as 'crimson' | 'dark' | 'cream',
                  })
                }
                className="h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
              >
                <option value="cream">Cream Surface</option>
                <option value="crimson">Royal Crimson</option>
                <option value="dark">Deep Charcoal</option>
              </select>
            </div>

            <input
              required
              placeholder="Section Heading"
              value={sectionDraft.heading}
              onChange={(e) => setSectionDraft({ ...sectionDraft, heading: e.target.value })}
              className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
            />
            <textarea
              required
              rows={3}
              placeholder="Description text"
              value={sectionDraft.body}
              onChange={(e) => setSectionDraft({ ...sectionDraft, body: e.target.value })}
              className="w-full p-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
            />

            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  placeholder="Optional Image URL"
                  value={sectionDraft.imageUrl || ''}
                  onChange={(e) => setSectionDraft({ ...sectionDraft, imageUrl: e.target.value })}
                  className="flex-1 h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
                />
                <input
                  ref={sectionFileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    void handleImageUpload(e.target.files?.[0], 'section');
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingField === 'section'}
                  onClick={() => sectionFileRef.current?.click()}
                  className="h-10 px-3 border border-[#D6AD60]/40 text-[#D6AD60] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                placeholder="Button Label (optional)"
                value={sectionDraft.ctaLabel || ''}
                onChange={(e) => setSectionDraft({ ...sectionDraft, ctaLabel: e.target.value })}
                className="h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
              />
              <select
                value={sectionDraft.ctaRoute || 'menu'}
                onChange={(e) =>
                  setSectionDraft({ ...sectionDraft, ctaRoute: e.target.value as AppRoute })
                }
                className="h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
              >
                {ROUTE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Route: {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <input
              placeholder="OR External Link (https://..., overrides route)"
              value={sectionDraft.ctaHref || ''}
              onChange={(e) => setSectionDraft({ ...sectionDraft, ctaHref: e.target.value })}
              className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
            />

            <label className="inline-flex items-center gap-2 text-[#F5EFE4]">
              <input
                type="checkbox"
                checked={sectionDraft.isActive}
                onChange={(e) => setSectionDraft({ ...sectionDraft, isActive: e.target.checked })}
              />
              Visible when published
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#D6AD60]/20">
              <button
                type="button"
                onClick={() => setSectionModalOpen(false)}
                className="px-4 h-9 border border-white/20 text-[#A89F91] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 h-9 bg-[#D6AD60] text-[#080706] font-bold cursor-pointer"
              >
                Save Section to Draft
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Publish Confirmation Modal */}
      {publishConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmPublish}
            className="w-full max-w-md bg-[#120F0C] border border-[#D6AD60]/50 p-6 space-y-4 text-xs"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#D6AD60] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="font-display text-lg text-[#F5EFE4]">Publish Website Live?</h3>
                <p className="text-[#A89F91] leading-relaxed">
                  All customers visiting BATOHI DHABA will immediately see these updates. The current live version will be backed up in Version History so you can undo anytime.
                </p>
              </div>
            </div>
            <input
              placeholder="Optional version label (e.g., Diwali Special Banner)"
              value={publishLabel}
              onChange={(e) => setPublishLabel(e.target.value)}
              className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPublishConfirmOpen(false)}
                className="px-4 h-9 border border-white/20 text-[#A89F91] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={publishing}
                className="px-5 h-9 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{publishing ? 'Publishing...' : 'Confirm & Publish Live'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
