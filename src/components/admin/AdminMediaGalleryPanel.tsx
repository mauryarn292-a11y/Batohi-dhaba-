import { useRef, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Film,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRoyalApp } from '../../context/RoyalAppContext';
import { REAL_DHABA_GALLERY, ROYAL_IMAGES } from '../../data/royalSeed';
import { deleteOwnerMediaFile, uploadOwnerMediaFile } from '../../lib/mediaUploadClient';
import type { SiteMediaItem, SiteMediaTag, SiteMediaType } from '../../types/royal';

const MEDIA_TAGS: SiteMediaTag[] = [
  'Exterior',
  'Dining Hall',
  'Live Kitchen',
  'Food & Sweets',
  'Video Ads',
];

const PRESET_PHOTOS = [
  { label: 'Night Exterior', url: ROYAL_IMAGES.realExteriorNight },
  { label: 'Glass Facade Night', url: ROYAL_IMAGES.realGlassFacadeNight },
  { label: 'Modern Dining Hall', url: ROYAL_IMAGES.realDiningModern },
  { label: 'Classic Dining Hall', url: ROYAL_IMAGES.realDiningClassic },
  { label: 'Snacks Counter', url: ROYAL_IMAGES.realSnacksCounter },
  { label: 'Sweets Display', url: ROYAL_IMAGES.realSweetsCounter },
  { label: 'Batohi Thali', url: ROYAL_IMAGES.realThali },
  { label: 'Butter Masala Dosa', url: ROYAL_IMAGES.southIndianDosa },
];

export function AdminMediaGalleryPanel() {
  const {
    mediaLibrary,
    isAdmin,
    isSuperAdmin,
    adminSaveMediaItem,
    adminDeleteMediaItem,
    adminReorderMediaItems,
    notify,
  } = useRoyalApp();

  const [typeFilter, setTypeFilter] = useState<'ALL' | SiteMediaType>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SiteMediaItem | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SiteMediaItem | null>(null);

  const [form, setForm] = useState({
    type: 'photo' as SiteMediaType,
    title: '',
    caption: '',
    tag: 'Dining Hall' as SiteMediaTag,
    url: ROYAL_IMAGES.realDiningModern,
    posterUrl: '',
    sortOrder: 1,
    isActive: true,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isFallbackGallery =
    mediaLibrary.length > 0 && mediaLibrary.every((m) => m.id.startsWith('seed-photo-'));

  const filtered = mediaLibrary.filter((item) => {
    const matchType = typeFilter === 'ALL' || item.type === typeFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.caption.toLowerCase().includes(q) ||
      item.tag.toLowerCase().includes(q);
    return matchType && matchSearch;
  });

  const openNew = (defaultType: SiteMediaType = 'photo') => {
    setEditingItem(null);
    setForm({
      type: defaultType,
      title: '',
      caption: '',
      tag: defaultType === 'video' ? 'Video Ads' : 'Dining Hall',
      url: defaultType === 'video' ? '' : ROYAL_IMAGES.realDiningModern,
      posterUrl: defaultType === 'video' ? ROYAL_IMAGES.realExteriorNight : '',
      sortOrder: mediaLibrary.length + 1,
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (item: SiteMediaItem) => {
    setEditingItem(item);
    setForm({
      type: item.type,
      title: item.title,
      caption: item.caption,
      tag: item.tag,
      url: item.url,
      posterUrl: item.posterUrl || '',
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    });
    setModalOpen(true);
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!isSuperAdmin) {
      notify('Direct file upload is reserved for the owner account. Paste an HTTPS URL instead.', 'info');
      return;
    }
    setUploading(true);
    try {
      const result = await uploadOwnerMediaFile(file);
      setForm((prev) => ({
        ...prev,
        type: result.type,
        tag: result.type === 'video' ? 'Video Ads' : prev.tag === 'Video Ads' ? 'Dining Hall' : prev.tag,
        url: result.url,
      }));
      notify(`${result.type === 'video' ? 'Video' : 'Photo'} uploaded safely.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.url.trim()) {
      notify('Title and media URL (or uploaded file) are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const isSeedId = editingItem?.id.startsWith('seed-photo-');
      await adminSaveMediaItem(
        {
          type: form.type,
          title: form.title.trim(),
          caption: form.caption.trim(),
          tag: form.tag,
          url: form.url.trim(),
          posterUrl: form.posterUrl.trim() || undefined,
          sortOrder: Number(form.sortOrder) || 0,
          isActive: form.isActive,
        },
        editingItem && !isSeedId ? editingItem.id : undefined,
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.url.startsWith('/uploads/')) {
      await deleteOwnerMediaFile(deleteTarget.url);
    }
    await adminDeleteMediaItem(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleMove = async (itemId: string, delta: -1 | 1) => {
    if (isFallbackGallery) {
      notify('Click "Import Default 13 Photos" first to customize ordering.', 'info');
      return;
    }
    const ordered = mediaLibrary.map((m) => m.id);
    const idx = ordered.indexOf(itemId);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= ordered.length) return;
    const [moved] = ordered.splice(idx, 1);
    ordered.splice(target, 0, moved);
    await adminReorderMediaItems(ordered);
  };

  const handleToggleActive = async (item: SiteMediaItem) => {
    if (item.id.startsWith('seed-photo-')) {
      notify('Import default photos first to hide or reorder individual photos.', 'info');
      return;
    }
    await adminSaveMediaItem(
      {
        type: item.type,
        title: item.title,
        caption: item.caption,
        tag: item.tag,
        url: item.url,
        posterUrl: item.posterUrl,
        sortOrder: item.sortOrder,
        isActive: !item.isActive,
      },
      item.id,
    );
  };

  const handleImportDefaults = async () => {
    setImporting(true);
    try {
      for (let i = 0; i < REAL_DHABA_GALLERY.length; i++) {
        const photo = REAL_DHABA_GALLERY[i];
        await adminSaveMediaItem({
          type: 'photo',
          title: `${photo.tag} ${i + 1}`,
          caption: photo.caption,
          tag: (MEDIA_TAGS.includes(photo.tag as SiteMediaTag) ? photo.tag : 'Dining Hall') as SiteMediaTag,
          url: photo.imageUrl,
          sortOrder: i + 1,
          isActive: true,
        });
      }
      notify('All 13 Batohi Dhaba photos imported to your editable gallery.', 'success');
    } finally {
      setImporting(false);
    }
  };

  const photoCount = mediaLibrary.filter((m) => m.type === 'photo').length;
  const videoCount = mediaLibrary.filter((m) => m.type === 'video').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D6AD60]/20 pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D6AD60] inline-flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5" /> Gallery &amp; Video Ads
          </p>
          <h2 className="font-display text-2xl text-[#F5EFE4] mt-1">
            Photos &amp; Kitchen Videos ({mediaLibrary.length})
          </h2>
          <p className="text-xs text-[#A89F91] mt-1">
            Upload JPG/PNG/WebP photos (max 10 MB) or MP4/WebM videos (max 30 MB). Active items appear immediately on the storefront.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!isAdmin}
            onClick={() => openNew('photo')}
            className="h-9 px-4 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Photo</span>
          </button>
          <button
            type="button"
            disabled={!isAdmin}
            onClick={() => openNew('video')}
            className="h-9 px-4 border border-[#D6AD60]/50 text-[#D6AD60] hover:bg-[#D6AD60]/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Film className="w-3.5 h-3.5" />
            <span>Add Video Ad</span>
          </button>
        </div>
      </div>

      {isFallbackGallery && (
        <div className="p-4 border border-amber-400/40 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5 text-amber-200">
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              Currently showing the 13 built-in Batohi Dhaba photos. Import them once to reorder, hide, edit captions, or replace them freely.
            </p>
          </div>
          <button
            type="button"
            disabled={!isAdmin || importing}
            onClick={() => void handleImportDefaults()}
            className="h-9 px-4 bg-amber-400 text-[#080706] font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {importing ? 'Importing...' : 'Import Default 13 Photos'}
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'ALL', label: `All (${mediaLibrary.length})` },
              { id: 'photo', label: `Photos (${photoCount})` },
              { id: 'video', label: `Videos (${videoCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTypeFilter(f.id)}
              className={`h-9 px-3.5 text-xs font-semibold border cursor-pointer ${
                typeFilter === f.id
                  ? 'bg-[#D6AD60] text-[#080706] border-[#D6AD60]'
                  : 'bg-[#120F0C] text-[#F5EFE4]/85 border-[#D6AD60]/25 hover:border-[#D6AD60]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#A89F91] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search gallery..."
            className="w-full h-9 pl-9 pr-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
          />
        </div>
      </div>

      {/* Media Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 border border-[#D6AD60]/20 bg-[#120F0C] text-center text-xs text-[#A89F91]">
          No media items match this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item, idx) => (
            <div
              key={item.id}
              className="border border-[#D6AD60]/25 bg-[#120F0C] flex flex-col overflow-hidden"
            >
              <div className="relative aspect-[16/10] bg-[#080706]">
                {item.type === 'video' ? (
                  <video
                    src={item.url}
                    poster={item.posterUrl}
                    controls
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img src={item.url} alt={item.title} className="w-full h-full object-cover" />
                )}
                <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-bold uppercase bg-black/75 text-[#D6AD60] border border-[#D6AD60]/40 inline-flex items-center gap-1">
                  {item.type === 'video' ? <Film className="w-3 h-3" /> : <ImageIcon className="w-3 h-3" />}
                  {item.tag}
                </span>
                <span
                  className={`absolute top-2 right-2 px-2 py-0.5 text-[10px] font-bold uppercase ${
                    item.isActive ? 'bg-emerald-600/90 text-white' : 'bg-stone-700 text-stone-200'
                  }`}
                >
                  {item.isActive ? 'Live' : 'Hidden'}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <p className="font-semibold text-[#F5EFE4] truncate">{item.title}</p>
                  <p className="text-[#A89F91] line-clamp-2">{item.caption || 'No caption'}</p>
                </div>

                <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-[#D6AD60]/15">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0 || isFallbackGallery}
                      onClick={() => void handleMove(item.id, -1)}
                      className="p-1.5 border border-[#D6AD60]/25 text-[#F5EFE4] hover:border-[#D6AD60] disabled:opacity-30 cursor-pointer"
                      aria-label="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === filtered.length - 1 || isFallbackGallery}
                      onClick={() => void handleMove(item.id, 1)}
                      className="p-1.5 border border-[#D6AD60]/25 text-[#F5EFE4] hover:border-[#D6AD60] disabled:opacity-30 cursor-pointer"
                      aria-label="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={!isAdmin || item.id.startsWith('seed-photo-')}
                      onClick={() => void handleToggleActive(item)}
                      className="px-2 h-7 border border-[#D6AD60]/25 text-[10px] text-[#F5EFE4] hover:border-[#D6AD60] disabled:opacity-40 cursor-pointer"
                    >
                      {item.isActive ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={!isAdmin}
                      onClick={() => openEdit(item)}
                      className="p-1.5 border border-[#D6AD60]/25 text-[#D6AD60] hover:bg-[#D6AD60]/10 cursor-pointer disabled:opacity-40"
                      aria-label={`Edit ${item.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={!isAdmin || item.id.startsWith('seed-photo-')}
                      onClick={() => setDeleteTarget(item)}
                      className="p-1.5 border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer disabled:opacity-30"
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#120F0C] border border-[#D6AD60]/40 p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#D6AD60]/20 pb-3">
              <h3 className="font-display text-lg text-[#F5EFE4]">
                {editingItem ? 'Edit Media Item' : form.type === 'video' ? 'Add Video Ad' : 'Add Gallery Photo'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#A89F91] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as SiteMediaType })}
                className="h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
              >
                <option value="photo">Photo (JPG/PNG/WebP)</option>
                <option value="video">Video (MP4/WebM)</option>
              </select>
              <select
                value={form.tag}
                onChange={(e) => setForm({ ...form, tag: e.target.value as SiteMediaTag })}
                className="h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
              >
                {MEDIA_TAGS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <input
              required
              placeholder="Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
            />
            <textarea
              rows={2}
              placeholder="Short caption"
              value={form.caption}
              onChange={(e) => setForm({ ...form, caption: e.target.value })}
              className="w-full p-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
            />

            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  required
                  placeholder={form.type === 'video' ? 'Video URL (/uploads/... or https://...)' : 'Image URL'}
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  className="flex-1 h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={form.type === 'video' ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp'}
                  className="hidden"
                  onChange={(e) => {
                    void handleFileUpload(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-10 px-3.5 border border-[#D6AD60]/45 text-[#D6AD60] hover:bg-[#D6AD60]/10 font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>Upload</span>
                </button>
              </div>
              {form.type === 'photo' && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {PRESET_PHOTOS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setForm({ ...form, url: p.url })}
                      className={`shrink-0 border-2 cursor-pointer ${
                        form.url === p.url ? 'border-[#D6AD60]' : 'border-transparent'
                      }`}
                      title={p.label}
                    >
                      <img src={p.url} alt={p.label} className="w-14 h-9 object-cover" />
                    </button>
                  ))}
                </div>
              )}
              {!isSuperAdmin && (
                <p className="text-[11px] text-amber-300/90">
                  Direct file upload is locked to the owner account. Delegated editors can paste direct HTTPS URLs or pick presets.
                </p>
              )}
            </div>

            {form.type === 'video' && (
              <input
                placeholder="Optional Poster Thumbnail URL"
                value={form.posterUrl}
                onChange={(e) => setForm({ ...form, posterUrl: e.target.value })}
                className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
              />
            )}

            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 text-[#F5EFE4]">
                <span>Order:</span>
                <input
                  type="number"
                  min={0}
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                  className="w-20 h-9 px-2 bg-[#080706] border border-[#D6AD60]/25 text-[#F5EFE4]"
                />
              </label>
              <label className="inline-flex items-center gap-2 text-[#F5EFE4]">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                Visible on storefront
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#D6AD60]/20">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 h-9 border border-white/20 text-[#A89F91] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 h-9 bg-[#D6AD60] text-[#080706] font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingItem ? 'Update Item' : 'Save to Gallery'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#120F0C] border border-red-500/40 p-6 space-y-4 text-xs">
            <h3 className="font-display text-lg text-[#F5EFE4]">Delete Media Item?</h3>
            <p className="text-[#A89F91]">
              Remove <strong className="text-[#F5EFE4]">{deleteTarget.title}</strong> from your gallery? Uploaded files will also be removed from the server.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 h-9 border border-white/20 text-[#A89F91] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="px-4 h-9 bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
