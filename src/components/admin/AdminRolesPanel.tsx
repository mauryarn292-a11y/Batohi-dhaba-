import { useState, type FormEvent } from 'react';
import { Pencil, Plus, ShieldCheck, Trash2, UserCog, X } from 'lucide-react';
import { ADMIN_BOOTSTRAP_EMAIL } from '../../lib/firebase';
import {
  ALL_ADMIN_PERMISSIONS,
  STAFF_ROLE_PRESETS,
  type AdminPermission,
  type StaffMember,
  type StaffRolePreset,
} from '../../types/royal';

interface AdminRolesPanelProps {
  staffMembers: StaffMember[];
  isSuperAdmin: boolean;
  onSaveStaff: (
    member: Omit<StaffMember, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDeleteStaff: (staffId: string) => Promise<void>;
}

const ROLE_PRESET_KEYS = Object.keys(STAFF_ROLE_PRESETS) as StaffRolePreset[];

export function AdminRolesPanel({
  staffMembers,
  isSuperAdmin,
  onSaveStaff,
  onDeleteStaff,
}: AdminRolesPanelProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    displayName: '',
    email: '',
    rolePreset: 'Manager' as StaffRolePreset,
    permissions: [...STAFF_ROLE_PRESETS.Manager] as AdminPermission[],
    isActive: true,
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      displayName: '',
      email: '',
      rolePreset: 'Manager',
      permissions: [...STAFF_ROLE_PRESETS.Manager],
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (member: StaffMember) => {
    setEditing(member);
    setForm({
      displayName: member.displayName,
      email: member.email,
      rolePreset: member.rolePreset,
      permissions: [...member.permissions],
      isActive: member.isActive,
    });
    setModalOpen(true);
  };

  const applyPreset = (preset: StaffRolePreset) => {
    setForm((f) => ({
      ...f,
      rolePreset: preset,
      permissions: [...STAFF_ROLE_PRESETS[preset]],
    }));
  };

  const togglePermission = (perm: AdminPermission) => {
    setForm((f) => {
      const exists = f.permissions.includes(perm);
      return {
        ...f,
        permissions: exists
          ? f.permissions.filter((p) => p !== perm)
          : [...f.permissions, perm],
      };
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setSaving(true);
    try {
      await onSaveStaff(form, editing?.id);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D6AD60]/20 pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-[0.1em] text-[#D6AD60]">
            Roles &amp; Permissions
          </h1>
          <p className="text-xs text-[#A89F91]">
            Assign team staff roles and control exactly which admin modules each member can access.
          </p>
        </div>
        {isSuperAdmin && (
          <button
            type="button"
            onClick={openNew}
            className="px-4 h-9 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer self-start"
          >
            <Plus className="w-4 h-4" /> Add Team Member
          </button>
        )}
      </div>

      {/* Super Admin Anchor Card */}
      <div className="gold-frame p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full border border-[#D6AD60] bg-[#D6AD60]/15 flex items-center justify-center text-[#D6AD60] shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="font-display text-base uppercase tracking-wider text-[#F5EFE4]">
              Primary Super Admin
            </p>
            <p className="font-mono text-xs text-[#D6AD60]">{ADMIN_BOOTSTRAP_EMAIL}</p>
            <p className="text-[11px] text-[#A89F91]">
              Full read/write authority over Firestore database, security policies, payments, and team role assignments.
            </p>
          </div>
        </div>
        <span className="px-3 py-1 bg-[#D6AD60] text-[#080706] text-[10px] font-bold uppercase tracking-wider self-start">
          All 12 Modules
        </span>
      </div>

      {!isSuperAdmin && (
        <div className="p-4 border border-[#D6AD60]/35 bg-[#1C160D] text-xs text-[#E5C98E]">
          View-only mode: only the Super Admin ({ADMIN_BOOTSTRAP_EMAIL}) can add, modify, or remove staff role assignments.
        </div>
      )}

      {/* Staff List */}
      {staffMembers.length === 0 ? (
        <div className="gold-frame p-10 text-center space-y-3">
          <UserCog className="w-8 h-8 mx-auto text-[#D6AD60]" />
          <p className="font-display text-xl text-[#F5EFE4]">No Delegated Team Members Yet</p>
          <p className="text-xs text-[#A89F91] max-w-md mx-auto">
            Add managers, finance officers, content editors, kitchen staff, or support agents and customize their module permissions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {staffMembers.map((member) => (
            <div key={member.id} className="gold-frame p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base uppercase tracking-wider text-[#F5EFE4]">
                      {member.displayName}
                    </h3>
                    <span
                      className={`px-2 py-0.5 text-[9px] uppercase border ${
                        member.isActive
                          ? 'border-[#2AA362]/50 bg-[#103828]/50 text-[#6EE7B7]'
                          : 'border-[#C94A4A]/50 bg-[#3D1515]/50 text-[#F2B5B5]'
                      }`}
                    >
                      {member.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-[#A89F91]">{member.email}</p>
                  <p className="text-[11px] text-[#D6AD60] font-semibold mt-1">
                    {member.rolePreset} · {member.permissions.length} modules
                  </p>
                </div>

                {isSuperAdmin && (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(member)}
                      className="p-1.5 border border-[#D6AD60]/35 text-[#F5EFE4] hover:border-[#D6AD60] cursor-pointer"
                      aria-label="Edit role"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteStaff(member.id)}
                      className="p-1.5 border border-[#C94A4A]/45 text-[#F2B5B5] hover:bg-[#3D1515]/60 cursor-pointer"
                      aria-label="Delete staff member"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {member.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="px-2 py-0.5 text-[10px] border border-[#D6AD60]/25 bg-[#080706] text-[#F5EFE4]/80"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Role Editor Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl gold-frame bg-[#0D0B09] p-6 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#D6AD60]/20 pb-3">
              <h2 className="font-display text-lg uppercase tracking-[0.1em] text-[#D6AD60]">
                {editing ? `Edit Role: ${editing.displayName}` : 'Add Team Member'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#A89F91] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Staff Name</label>
                <input
                  required
                  value={form.displayName}
                  onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
                  placeholder="e.g. Rahul Verma"
                  className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Verified Google Email</label>
                <input
                  required
                  type="email"
                  disabled={Boolean(editing)}
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="staff@example.com"
                  className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4] disabled:opacity-60"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">
                Quick Role Preset
              </label>
              <div className="flex flex-wrap gap-2">
                {ROLE_PRESET_KEYS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`px-3 py-1.5 text-[11px] font-semibold border cursor-pointer ${
                      form.rolePreset === preset
                        ? 'bg-[#D6AD60] text-[#080706] border-[#D6AD60]'
                        : 'bg-[#080706] text-[#F5EFE4]/80 border-[#D6AD60]/25 hover:border-[#D6AD60]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">
                Module Permissions ({form.permissions.length} selected)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ALL_ADMIN_PERMISSIONS.map((perm) => {
                  const checked = form.permissions.includes(perm.id);
                  return (
                    <label
                      key={perm.id}
                      className={`p-2.5 border text-xs flex items-center gap-2.5 cursor-pointer ${
                        checked
                          ? 'border-[#D6AD60] bg-[#D6AD60]/12 text-[#F5EFE4]'
                          : 'border-[#D6AD60]/20 bg-[#080706] text-[#A89F91]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePermission(perm.id)}
                        className="accent-[#D6AD60]"
                      />
                      <div>
                        <p className="font-medium leading-tight">{perm.label}</p>
                        <p className="text-[10px] text-[#A89F91]">{perm.group}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#F5EFE4] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                className="accent-[#D6AD60]"
              />
              <span>Staff member active (can open permitted Admin tabs)</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 h-9 border border-[#D6AD60]/30 text-xs text-[#A89F91] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 h-9 bg-[#D6AD60] text-[#080706] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : editing ? 'Update Role' : 'Add Staff'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
