import { useState, type FormEvent } from 'react';
import {
  FileText,
  FolderKanban,
  Image as ImageIcon,
  Pencil,
  Plus,
  Save,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { ROYAL_IMAGES } from '../../data/royalSeed';
import type { AppRoute, CmsBanner, ContentBlock, ContentBlockKey } from '../../types/royal';

interface AdminContentPanelProps {
  banners: CmsBanner[];
  contentBlocks: ContentBlock[];
  canMutate: boolean;
  onSaveBanner: (
    banner: Omit<CmsBanner, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDeleteBanner: (bannerId: string) => Promise<void>;
  onSaveContentBlock: (block: Omit<ContentBlock, 'id' | 'updatedAt'>) => Promise<void>;
  onJumpToTab: (tab: 'foods' | 'categories') => void;
}

const PRESET_IMAGES = Object.entries(ROYAL_IMAGES)
  .filter(([key]) => key !== 'hero')
  .map(([label, url]) => ({ label, url }));

const ROUTE_OPTIONS: AppRoute[] = ['menu', 'offers', 'categories', 'about', 'contact', 'orders'];

const BLOCK_DEFS: {
  key: ContentBlockKey;
  label: string;
  placement: string;
  defaultTitle: string;
  defaultBody: string;
  defaultCtaLabel: string;
  defaultCtaRoute: AppRoute;
}[] = [
  {
    key: 'announcement_bar',
    label: 'Top Announcement Bar',
    placement: 'Displayed live across the top utility strip on every page.',
    defaultTitle: 'Fresh Pure Veg Feasts — Open 24 Hours on NH-30',
    defaultBody: 'Use code BATOHI10 for festive discounts on eligible orders.',
    defaultCtaLabel: 'Order Now',
    defaultCtaRoute: 'menu',
  },
  {
    key: 'home_promo_strip',
    label: 'Home Promo Highlight Strip',
    placement: 'Displayed live right below the Hero section on Home.',
    defaultTitle: 'Highway Special Combo Offer',
    defaultBody: '5% GST applicable on all items · Freshly prepared in 15–20 mins · Live Jalebi counter.',
    defaultCtaLabel: 'Explore Offers',
    defaultCtaRoute: 'offers',
  },
  {
    key: 'about_story',
    label: 'About Us Heritage Story',
    placement: 'Replaces the main intro paragraph on the About Us page.',
    defaultTitle: 'One Kitchen. Pure Craft.',
    defaultBody:
      'Batohi Dhaba at Sawaiya Hasan serves 100% pure vegetarian North Indian classics, crispy dosas, snacks, Chinese favorites, and warm highway hospitality 24 hours a day.',
    defaultCtaLabel: 'Explore Menu',
    defaultCtaRoute: 'menu',
  },
  {
    key: 'offers_headline',
    label: 'Offers Page Headline Banner',
    placement: 'Displayed live at the top of the Offers & Coupons page.',
    defaultTitle: 'Exclusive Privileges & Highway Deals',
    defaultBody: 'Apply active promo codes inside your cart to enjoy instant savings on pure veg favorites.',
    defaultCtaLabel: 'View Cart',
    defaultCtaRoute: 'cart',
  },
  {
    key: 'footer_notice',
    label: 'Footer Live Notice',
    placement: 'Displayed live at the bottom footer across all pages.',
    defaultTitle: '24/7 Kitchen & Catering Open',
    defaultBody: 'For bulk highway bus stops, family functions, or MRP enquiries call +91 99364 50077.',
    defaultCtaLabel: 'Contact Us',
    defaultCtaRoute: 'contact',
  },
];

export function AdminContentPanel({
  banners,
  contentBlocks,
  canMutate,
  onSaveBanner,
  onDeleteBanner,
  onSaveContentBlock,
  onJumpToTab,
}: AdminContentPanelProps) {
  const [section, setSection] = useState<'banners' | 'blocks'>('banners');
  const [editingBanner, setEditingBanner] = useState<CmsBanner | null>(null);
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bannerForm, setBannerForm] = useState({
    title: '',
    subtitle: '',
    badge: 'Live Offer',
    imageUrl: ROYAL_IMAGES.realExteriorNight,
    ctaLabel: 'Order Now',
    ctaRoute: 'menu' as AppRoute,
    sortOrder: 1,
    isActive: true,
  });

  const blockMap = new Map<ContentBlockKey, ContentBlock>();
  for (const b of contentBlocks) blockMap.set(b.key, b);

  const [drafts, setDrafts] = useState<
    Record<
      ContentBlockKey,
      { title: string; body: string; ctaLabel: string; ctaRoute: AppRoute; isActive: boolean }
    >
  >(() => {
    const init = {} as Record<
      ContentBlockKey,
      { title: string; body: string; ctaLabel: string; ctaRoute: AppRoute; isActive: boolean }
    >;
    for (const def of BLOCK_DEFS) {
      const existing = blockMap.get(def.key);
      init[def.key] = {
        title: existing?.title ?? def.defaultTitle,
        body: existing?.body ?? def.defaultBody,
        ctaLabel: existing?.ctaLabel ?? def.defaultCtaLabel,
        ctaRoute: existing?.ctaRoute ?? def.defaultCtaRoute,
        isActive: existing?.isActive ?? false,
      };
    }
    return init;
  });

  const openNewBanner = () => {
    setEditingBanner(null);
    setBannerForm({
      title: '',
      subtitle: '',
      badge: 'Featured',
      imageUrl: ROYAL_IMAGES.realExteriorNight,
      ctaLabel: 'Explore Menu',
      ctaRoute: 'menu',
      sortOrder: banners.length + 1,
      isActive: true,
    });
    setBannerModalOpen(true);
  };

  const openEditBanner = (b: CmsBanner) => {
    setEditingBanner(b);
    setBannerForm({
      title: b.title,
      subtitle: b.subtitle || '',
      badge: b.badge || '',
      imageUrl: b.imageUrl,
      ctaLabel: b.ctaLabel || '',
      ctaRoute: b.ctaRoute || 'menu',
      sortOrder: b.sortOrder ?? 0,
      isActive: b.isActive,
    });
    setBannerModalOpen(true);
  };

  const handleSaveBanner = async (e: FormEvent) => {
    e.preventDefault();
    if (!canMutate) return;
    setSaving(true);
    try {
      await onSaveBanner(bannerForm, editingBanner?.id);
      setBannerModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBlock = async (key: ContentBlockKey) => {
    if (!canMutate) return;
    setSaving(true);
    try {
      const draft = drafts[key];
      await onSaveContentBlock({
        key,
        title: draft.title,
        body: draft.body,
        ctaLabel: draft.ctaLabel,
        ctaRoute: draft.ctaRoute,
        isActive: draft.isActive,
      });
    } finally {
      setSaving(false);
    }
  };

  const syncDraftFromProps = (key: ContentBlockKey) => {
    const existing = blockMap.get(key);
    const def = BLOCK_DEFS.find((d) => d.key === key)!;
    setDrafts((prev) => ({
      ...prev,
      [key]: {
        title: existing?.title ?? def.defaultTitle,
        body: existing?.body ?? def.defaultBody,
        ctaLabel: existing?.ctaLabel ?? def.defaultCtaLabel,
        ctaRoute: existing?.ctaRoute ?? def.defaultCtaRoute,
        isActive: existing?.isActive ?? false,
      },
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D6AD60]/20 pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-[0.1em] text-[#D6AD60]">
            Content Management
          </h1>
          <p className="text-xs text-[#A89F91]">
            Manage live banners, homepage &amp; policy copy, plus quick access to categories and dish listings without redeploying.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onJumpToTab('categories')}
            className="px-3.5 h-9 border border-[#D6AD60]/40 text-xs text-[#F5EFE4] hover:border-[#D6AD60] hover:text-[#D6AD60] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FolderKanban className="w-3.5 h-3.5 text-[#D6AD60]" /> Manage Categories
          </button>
          <button
            type="button"
            onClick={() => onJumpToTab('foods')}
            className="px-3.5 h-9 border border-[#D6AD60]/40 text-xs text-[#F5EFE4] hover:border-[#D6AD60] hover:text-[#D6AD60] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UtensilsCrossed className="w-3.5 h-3.5 text-[#D6AD60]" /> Manage Listings
          </button>
        </div>
      </div>

      {/* Section Switcher */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex border border-[#D6AD60]/30 bg-[#120F0C]">
          <button
            type="button"
            onClick={() => setSection('banners')}
            className={`px-4 h-10 text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer ${
              section === 'banners' ? 'bg-[#D6AD60] text-[#080706]' : 'text-[#F5EFE4]/80'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" /> Banners ({banners.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('blocks')}
            className={`px-4 h-10 text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer ${
              section === 'blocks' ? 'bg-[#D6AD60] text-[#080706]' : 'text-[#F5EFE4]/80'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Dynamic Text Blocks (5)
          </button>
        </div>

        {section === 'banners' && canMutate && (
          <button
            type="button"
            onClick={openNewBanner}
            className="px-4 h-10 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Banner
          </button>
        )}
      </div>

      {section === 'banners' ? (
        banners.length === 0 ? (
          <div className="gold-frame p-10 text-center space-y-3">
            <ImageIcon className="w-8 h-8 mx-auto text-[#D6AD60]" />
            <p className="font-display text-xl text-[#F5EFE4]">No Custom Banners Yet</p>
            <p className="text-xs text-[#A89F91] max-w-md mx-auto">
              Publish promotional banners for festive thalis, weekend combos, or highway offers. Active banners appear immediately on the Home page.
            </p>
            {canMutate && (
              <button
                type="button"
                onClick={openNewBanner}
                className="px-5 h-10 bg-[#D6AD60] text-[#080706] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Create First Banner
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[...banners]
              .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
              .map((b) => (
                <div key={b.id} className="gold-frame overflow-hidden flex flex-col">
                  <div className="relative aspect-[16/7] bg-[#080706]">
                    <img src={b.imageUrl} alt={b.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#080706]/90 via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      {b.badge && (
                        <span className="px-2.5 py-0.5 bg-[#D6AD60] text-[#080706] text-[10px] font-bold uppercase">
                          {b.badge}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 text-[10px] border ${
                          b.isActive
                            ? 'bg-[#103828]/80 border-[#2AA362] text-[#6EE7B7]'
                            : 'bg-[#2A1414]/80 border-[#C94A4A] text-[#F2B5B5]'
                        }`}
                      >
                        {b.isActive ? 'Live' : 'Hidden'}
                      </span>
                    </div>
                    <span className="absolute top-3 right-3 px-2 py-0.5 bg-[#080706]/80 border border-[#D6AD60]/30 font-mono text-[10px] text-[#D6AD60]">
                      Order #{b.sortOrder}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg uppercase tracking-wider text-[#F5EFE4]">
                        {b.title}
                      </h3>
                      {b.subtitle && <p className="text-xs text-[#A89F91] mt-1">{b.subtitle}</p>}
                      <p className="text-[11px] text-[#D6AD60] mt-2">
                        CTA: {b.ctaLabel || 'None'} → #{b.ctaRoute || 'menu'}
                      </p>
                    </div>
                    {canMutate && (
                      <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#D6AD60]/15">
                        <button
                          type="button"
                          onClick={() => openEditBanner(b)}
                          className="px-3 h-8 border border-[#D6AD60]/35 text-xs text-[#F5EFE4] inline-flex items-center gap-1 cursor-pointer hover:border-[#D6AD60]"
                        >
                          <Pencil className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void onSaveBanner(
                              {
                                title: b.title,
                                subtitle: b.subtitle,
                                badge: b.badge,
                                imageUrl: b.imageUrl,
                                ctaLabel: b.ctaLabel,
                                ctaRoute: b.ctaRoute,
                                sortOrder: b.sortOrder,
                                isActive: !b.isActive,
                              },
                              b.id,
                            )
                          }
                          className="px-3 h-8 border border-[#D6AD60]/35 text-xs text-[#D6AD60] cursor-pointer hover:bg-[#D6AD60] hover:text-[#080706]"
                        >
                          {b.isActive ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteBanner(b.id)}
                          className="px-2.5 h-8 border border-[#C94A4A]/45 text-[#F2B5B5] hover:bg-[#3D1515]/60 cursor-pointer"
                          aria-label={`Delete banner ${b.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {BLOCK_DEFS.map((def) => {
            const draft = drafts[def.key];
            const saved = blockMap.get(def.key);
            return (
              <div key={def.key} className="gold-frame p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#D6AD60]/18 pb-3">
                  <div>
                    <h3 className="font-display text-base uppercase tracking-[0.1em] text-[#D6AD60]">
                      {def.label}
                    </h3>
                    <p className="text-[11px] text-[#A89F91]">{def.placement}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {saved && (
                      <button
                        type="button"
                        onClick={() => syncDraftFromProps(def.key)}
                        className="text-[11px] text-[#A89F91] hover:text-[#D6AD60] cursor-pointer"
                      >
                        Reload Saved
                      </button>
                    )}
                    <label className="inline-flex items-center gap-2 text-xs text-[#F5EFE4] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.isActive}
                        disabled={!canMutate}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [def.key]: { ...prev[def.key], isActive: e.target.checked },
                          }))
                        }
                        className="accent-[#D6AD60]"
                      />
                      <span>{draft.isActive ? 'Live on Site' : 'Hidden'}</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Headline / Title</label>
                    <input
                      value={draft.title}
                      disabled={!canMutate}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [def.key]: { ...prev[def.key], title: e.target.value },
                        }))
                      }
                      className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">CTA Button Text</label>
                      <input
                        value={draft.ctaLabel}
                        disabled={!canMutate}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [def.key]: { ...prev[def.key], ctaLabel: e.target.value },
                          }))
                        }
                        className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Target Page</label>
                      <select
                        value={draft.ctaRoute}
                        disabled={!canMutate}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [def.key]: { ...prev[def.key], ctaRoute: e.target.value as AppRoute },
                          }))
                        }
                        className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
                      >
                        {ROUTE_OPTIONS.map((r) => (
                          <option key={r} value={r}>
                            /{r}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Body Text</label>
                  <textarea
                    rows={2}
                    value={draft.body}
                    disabled={!canMutate}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [def.key]: { ...prev[def.key], body: e.target.value },
                      }))
                    }
                    className="mt-1 w-full p-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
                  />
                </div>

                {canMutate && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSaveBlock(def.key)}
                      className="px-4 h-9 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" /> Save Block Live
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Banner Modal */}
      {bannerModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setBannerModalOpen(false)}
        >
          <form
            onSubmit={handleSaveBanner}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg gold-frame bg-[#0D0B09] p-6 space-y-4 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#D6AD60]/20 pb-3">
              <h2 className="font-display text-lg uppercase tracking-[0.1em] text-[#D6AD60]">
                {editingBanner ? 'Edit Banner' : 'New Promotional Banner'}
              </h2>
              <button
                type="button"
                onClick={() => setBannerModalOpen(false)}
                className="text-[#A89F91] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Banner Title"
                value={bannerForm.title}
                onChange={(e) => setBannerForm((f) => ({ ...f, title: e.target.value }))}
                className="h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
              />
              <input
                placeholder="Badge (e.g. Weekend Special)"
                value={bannerForm.badge}
                onChange={(e) => setBannerForm((f) => ({ ...f, badge: e.target.value }))}
                className="h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
              />
            </div>

            <textarea
              rows={2}
              placeholder="Subtitle / Offer details"
              value={bannerForm.subtitle}
              onChange={(e) => setBannerForm((f) => ({ ...f, subtitle: e.target.value }))}
              className="w-full p-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
            />

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">
                Image URL or Choose Real Dhaba Photo
              </label>
              <input
                required
                value={bannerForm.imageUrl}
                onChange={(e) => setBannerForm((f) => ({ ...f, imageUrl: e.target.value }))}
                className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
              />
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {PRESET_IMAGES.slice(0, 12).map((img) => (
                  <button
                    key={img.label}
                    type="button"
                    onClick={() => setBannerForm((f) => ({ ...f, imageUrl: img.url }))}
                    className={`w-12 h-10 shrink-0 overflow-hidden border cursor-pointer ${
                      bannerForm.imageUrl === img.url ? 'border-[#D6AD60]' : 'border-[#D6AD60]/20'
                    }`}
                  >
                    <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <input
                placeholder="CTA Label"
                value={bannerForm.ctaLabel}
                onChange={(e) => setBannerForm((f) => ({ ...f, ctaLabel: e.target.value }))}
                className="h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
              />
              <select
                value={bannerForm.ctaRoute}
                onChange={(e) => setBannerForm((f) => ({ ...f, ctaRoute: e.target.value as AppRoute }))}
                className="h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
              >
                {ROUTE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    /{r}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                max={1000}
                placeholder="Order"
                value={bannerForm.sortOrder}
                onChange={(e) => setBannerForm((f) => ({ ...f, sortOrder: Number(e.target.value) || 0 }))}
                className="h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#F5EFE4] cursor-pointer">
              <input
                type="checkbox"
                checked={bannerForm.isActive}
                onChange={(e) => setBannerForm((f) => ({ ...f, isActive: e.target.checked }))}
                className="accent-[#D6AD60]"
              />
              <span>Publish Live Immediately</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBannerModalOpen(false)}
                className="px-4 h-9 border border-[#D6AD60]/30 text-xs text-[#A89F91] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 h-9 bg-[#D6AD60] text-[#080706] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Banner'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
