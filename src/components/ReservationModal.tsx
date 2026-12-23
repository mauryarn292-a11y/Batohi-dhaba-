import { FormEvent, useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  MessageCircle,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { ApiReservation, ApiRestaurant } from '../types/platform';

interface ReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  restaurants: ApiRestaurant[];
  defaultRestaurantId?: string;
}

const TIME_SLOTS = [
  '08:00 AM',
  '09:30 AM',
  '11:00 AM',
  '12:30 PM',
  '02:00 PM',
  '04:00 PM',
  '06:30 PM',
  '08:00 PM',
  '09:30 PM',
  '11:00 PM',
];

export function ReservationModal({
  isOpen,
  onClose,
  restaurants,
  defaultRestaurantId,
}: ReservationModalProps) {
  const { user } = useAuth();
  const [restaurantId, setRestaurantId] = useState(
    defaultRestaurantId || restaurants[0]?.id || '',
  );
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [date, setDate] = useState(() =>
    new Date().toISOString().split('T')[0],
  );
  const [timeSlot, setTimeSlot] = useState('08:00 PM');
  const [guests, setGuests] = useState(4);
  const [seatingPreference, setSeatingPreference] = useState('AC Family Hall');
  const [notes, setNotes] = useState('');
  const [restaurantMenuOpen, setRestaurantMenuOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<ApiReservation | null>(null);

  const SEATING_OPTIONS = [
    'AC Family Hall',
    'Main Dining Hall',
    'Group / Bus Section',
    'Wheelchair Accessible Table',
  ];

  const formatIsoDate = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  };
  const todayIso = formatIsoDate(0);
  const tomorrowIso = formatIsoDate(1);

  useEffect(() => {
    if (isOpen) {
      setRestaurantId(defaultRestaurantId || restaurants[0]?.id || '');
      if (user) {
        setCustomerName(user.name);
        setCustomerPhone(user.phone);
      }
      setRestaurantMenuOpen(false);
      setError('');
      setConfirmed(null);
    }
  }, [isOpen, defaultRestaurantId, restaurants, user]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (restaurantMenuOpen) {
          setRestaurantMenuOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, restaurantMenuOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ reservation: ApiReservation }>(
        '/api/reservations',
        {
          method: 'POST',
          body: JSON.stringify({
            restaurantId,
            customerName,
            customerPhone,
            date,
            timeSlot,
            guests,
            seatingPreference,
            notes,
          }),
        },
      );
      setConfirmed(res.reservation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book table.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedRest = restaurants.find((r) => r.id === restaurantId) ?? restaurants[0];
  const waHref = confirmed
    ? `https://wa.me/${(selectedRest?.whatsapp || '919936450077').replace(/[^\d]/g, '')}?text=${encodeURIComponent(
        `Namaste ${confirmed.restaurantName},\nTable Reservation Request *${confirmed.bookingCode}*\nName: ${confirmed.customerName}\nPhone: ${confirmed.customerPhone}\nDate: ${confirmed.date} at ${confirmed.timeSlot}\nGuests: ${confirmed.guests} (${confirmed.seatingPreference})${confirmed.notes ? `\nNote: ${confirmed.notes}` : ''}`,
      )}`
    : '#';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Reserve a Table"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-surface border border-line-gold rounded-2xl p-6 sm:p-7 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink flex items-center gap-2">
              <Calendar className="w-5 h-5 text-gold" aria-hidden="true" />
              Reserve a Table
            </h2>
            <p className="text-xs text-muted mt-1">
              Instant booking stored with the restaurant — confirm faster via WhatsApp.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reservation dialog"
            className="w-9 h-9 rounded-full border border-line-gold text-muted hover:text-gold flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {confirmed ? (
          <div className="space-y-4 py-3 text-center">
            <CheckCircle2 className="w-12 h-12 text-gold mx-auto" aria-hidden="true" />
            <div className="space-y-1">
              <h3 className="font-display text-xl font-semibold text-ink">
                Reservation Submitted
              </h3>
              <p className="text-sm text-gold font-semibold tabular-nums">
                Booking Code: {confirmed.bookingCode}
              </p>
              <p className="text-xs text-muted">
                {confirmed.restaurantName} · {confirmed.date} at {confirmed.timeSlot} ·{' '}
                {confirmed.guests} guests ({confirmed.seatingPreference})
              </p>
            </div>
            <p className="text-xs text-muted max-w-sm mx-auto">
              Status: <strong className="text-ink uppercase">{confirmed.status}</strong>. The restaurant will confirm your seating shortly.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-gold-ink bg-gold hover:bg-gold-hover rounded-full transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                Send on WhatsApp
              </a>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-3 text-sm font-medium text-ink border border-line-gold rounded-full hover:border-gold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5 relative">
              <span className="block text-xs font-medium text-ink">
                Restaurant
              </span>
              {restaurants.length <= 1 ? (
                <div className="w-full h-11 px-3.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink flex items-center justify-between gap-2">
                  <span className="truncate font-medium">
                    {selectedRest ? `${selectedRest.name} — ${selectedRest.locality}` : 'Batohi Dhaba'}
                  </span>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={restaurantMenuOpen}
                    onClick={() => setRestaurantMenuOpen((open) => !open)}
                    className="w-full h-11 px-3.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink flex items-center justify-between gap-2 hover:border-gold focus:border-gold focus:outline-none cursor-pointer"
                  >
                    <span className="truncate">
                      {selectedRest ? `${selectedRest.name} — ${selectedRest.locality}` : 'Select restaurant'}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-muted shrink-0 transition-transform ${
                        restaurantMenuOpen ? 'rotate-180 text-gold' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {restaurantMenuOpen && (
                    <div
                      role="listbox"
                      aria-label="Choose restaurant"
                      className="mt-1.5 rounded-xl border border-line-gold bg-surface shadow-lg overflow-hidden divide-y divide-line"
                    >
                      {restaurants.map((r) => {
                        const active = r.id === restaurantId;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => {
                              setRestaurantId(r.id);
                              setRestaurantMenuOpen(false);
                            }}
                            className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              active
                                ? 'bg-gold-soft text-gold font-semibold'
                                : 'text-ink hover:bg-canvas'
                            }`}
                          >
                            <span className="truncate">
                              {r.name} — {r.locality}
                            </span>
                            {active && (
                              <Check className="w-4 h-4 shrink-0 text-gold" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="res-name" className="block text-xs font-medium text-ink">
                  Guest Name
                </label>
                <input
                  id="res-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full h-11 px-4 rounded-xl border border-line-gold bg-canvas text-sm text-ink focus:border-gold focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="res-phone" className="block text-xs font-medium text-ink">
                  Phone Number
                </label>
                <input
                  id="res-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full h-11 px-4 rounded-xl border border-line-gold bg-canvas text-sm text-ink focus:border-gold focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="res-date" className="block text-xs font-medium text-ink">
                  Date
                </label>
                <div className="flex gap-1.5 mb-1.5">
                  <button
                    type="button"
                    onClick={() => setDate(todayIso)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      date === todayIso
                        ? 'bg-gold text-gold-ink border-gold'
                        : 'bg-canvas text-ink border-line hover:border-gold'
                    }`}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setDate(tomorrowIso)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      date === tomorrowIso
                        ? 'bg-gold text-gold-ink border-gold'
                        : 'bg-canvas text-ink border-line hover:border-gold'
                    }`}
                  >
                    Tomorrow
                  </button>
                </div>
                <input
                  id="res-date"
                  type="date"
                  required
                  value={date}
                  min={todayIso}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-line-gold bg-canvas text-sm text-ink focus:border-gold focus:outline-none tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="res-guests" className="block text-xs font-medium text-ink">
                  Guests
                </label>
                <div className="h-[74px] flex items-center justify-between gap-2 px-2 rounded-xl border border-line-gold bg-canvas">
                  <button
                    type="button"
                    aria-label="Decrease guests"
                    onClick={() => setGuests((g) => Math.max(1, g - 1))}
                    className="w-10 h-10 rounded-lg bg-surface border border-line text-ink hover:border-gold hover:text-gold flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <div className="text-center min-w-0">
                    <input
                      id="res-guests"
                      type="number"
                      min={1}
                      max={80}
                      required
                      value={guests}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isNaN(val)) {
                          setGuests(Math.max(1, Math.min(80, val)));
                        }
                      }}
                      className="w-14 text-center bg-transparent text-lg font-bold text-ink focus:outline-none tabular-nums"
                    />
                    <span className="block text-[11px] text-muted -mt-0.5">
                      {guests === 1 ? 'person' : 'people'}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label="Increase guests"
                    onClick={() => setGuests((g) => Math.min(80, g + 1))}
                    className="w-10 h-10 rounded-lg bg-surface border border-line text-ink hover:border-gold hover:text-gold flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                  <Clock className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                  Time Slot
                </span>
                <span className="text-xs font-semibold text-gold tabular-nums">
                  {timeSlot}
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Choose reservation time slot"
                className="grid grid-cols-2 sm:grid-cols-5 gap-2"
              >
                {TIME_SLOTS.map((slot) => {
                  const selected = timeSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setTimeSlot(slot)}
                      className={`h-11 px-2 rounded-xl border text-xs font-semibold tabular-nums transition-all cursor-pointer ${
                        selected
                          ? 'bg-gold text-gold-ink border-gold shadow-sm'
                          : 'bg-canvas text-ink border-line hover:border-gold hover:bg-gold-soft'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-ink">
                Seating Preference
              </span>
              <div
                role="radiogroup"
                aria-label="Choose seating preference"
                className="grid grid-cols-2 gap-2"
              >
                {SEATING_OPTIONS.map((option) => {
                  const selected = seatingPreference === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setSeatingPreference(option)}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-semibold text-center leading-tight transition-all cursor-pointer ${
                        selected
                          ? 'bg-gold-soft text-gold border-gold'
                          : 'bg-canvas text-ink border-line hover:border-line-gold'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="res-notes" className="block text-xs font-medium text-ink">
                Special Notes (optional)
              </label>
              <textarea
                id="res-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="High chair for kids, birthday, less spicy food, etc."
                className="w-full px-4 py-2.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink focus:border-gold focus:outline-none resize-none"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 text-sm font-semibold text-gold-ink bg-gold hover:bg-gold-hover disabled:opacity-60 rounded-full transition-colors cursor-pointer"
            >
              {submitting ? 'Booking...' : 'Confirm Table Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
