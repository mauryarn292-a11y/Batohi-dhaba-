import { ArrowLeft, LogOut, Shield, Store, Truck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { ApiOrder } from '../types/platform';
import { AdminDashboard } from './dashboards/AdminDashboard';
import { CustomerDashboard } from './dashboards/CustomerDashboard';
import { DeliveryDashboard } from './dashboards/DeliveryDashboard';
import { OwnerDashboard } from './dashboards/OwnerDashboard';

interface DashboardViewProps {
  onBackHome: () => void;
  onOpenInvoice: (order: ApiOrder) => void;
  onOpenReservation: () => void;
  onRestaurantsUpdated: () => Promise<void>;
}

const ROLE_META = {
  super_admin: { label: 'Super Admin Console', icon: Shield },
  restaurant_owner: { label: 'Restaurant Owner Portal', icon: Store },
  delivery_partner: { label: 'Delivery Partner Console', icon: Truck },
  customer: { label: 'Customer Account', icon: User },
} as const;

export function DashboardView({
  onBackHome,
  onOpenInvoice,
  onOpenReservation,
  onRestaurantsUpdated,
}: DashboardViewProps) {
  const { user, logout } = useAuth();
  if (!user) return null;

  const meta = ROLE_META[user.role];
  const Icon = meta.icon;

  return (
    <section className="flex-1 bg-canvas py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-line">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-gold hover:underline mb-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to Platform Storefront
            </button>
            <div className="flex items-center gap-2.5">
              <Icon className="w-5 h-5 text-gold shrink-0" aria-hidden="true" />
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
                {meta.label}
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-muted">
              Signed in as <strong className="text-ink">{user.name}</strong> ({user.email})
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              logout();
              onBackHome();
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-ink border border-line-gold bg-surface hover:border-gold hover:text-gold rounded-full self-start sm:self-auto cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Sign Out
          </button>
        </div>

        {user.role === 'super_admin' && (
          <AdminDashboard
            onOpenInvoice={onOpenInvoice}
            onRestaurantsUpdated={onRestaurantsUpdated}
          />
        )}
        {user.role === 'restaurant_owner' && (
          <OwnerDashboard
            onOpenInvoice={onOpenInvoice}
            onRestaurantsUpdated={onRestaurantsUpdated}
          />
        )}
        {user.role === 'delivery_partner' && (
          <DeliveryDashboard onOpenInvoice={onOpenInvoice} />
        )}
        {user.role === 'customer' && (
          <CustomerDashboard
            onOpenInvoice={onOpenInvoice}
            onOpenReservation={onOpenReservation}
          />
        )}
      </div>
    </section>
  );
}
