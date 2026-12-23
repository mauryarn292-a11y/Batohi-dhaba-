import { useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, CheckCircle2, Clock, MessageCircle, Users } from 'lucide-react';
import { useRoyalApp } from '../../context/RoyalAppContext';
import { ROYAL_IMAGES } from '../../data/royalSeed';

const GUEST_OPTIONS = ['2', '4', '6', '8+'];
const SEATING_OPTIONS = ['AC Family Hall', 'Highway Outdoor'];
const TIME_SLOTS = [
  '8:30 AM',
  '12:30 PM',
  '2:00 PM',
  '6:00 PM',
  '8:00 PM',
  '9:30 PM',
  '11:30 PM',
  '2:00 AM',
];

function getNextDays(count: number) {
  const days: { value: string; label: string }[] = [];
  const base = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const label =
      i === 0
        ? 'Today'
        : i === 1
          ? 'Tomorrow'
          : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    days.push({ value: label, label });
  }
  return days;
}

export function BookATableSection() {
  const { settings, notify, user, submitReservation } = useRoyalApp();
  const dayOptions = useMemo(() => getNextDays(4), []);

  const [guests, setGuests] = useState('4');
  const [seating, setSeating] = useState(SEATING_OPTIONS[0]);
  const [selectedDay, setSelectedDay] = useState(dayOptions[0].value);
  const [timeSlot, setTimeSlot] = useState('8:00 PM');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const waMessage = useMemo(
    () =>
      `Hello ${settings.name}, I would like to reserve a table:\nName: ${guestName || 'Guest'}\nPhone: ${guestPhone || 'Not shared'}\nGuests: ${guests}\nSeating: ${seating}\nDay: ${selectedDay}\nTime: ${timeSlot}`,
    [settings.name, guestName, guestPhone, guests, seating, selectedDay, timeSlot],
  );

  const waHref = `https://wa.me/${settings.whatsappNumber.replace(/[^\d]/g, '')}?text=${encodeURIComponent(waMessage)}`;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !guestPhone.trim()) {
      notify('Please enter your name and mobile number to reserve a table.', 'error');
      return;
    }
    if (user) {
      void submitReservation({
        guestName,
        guestPhone,
        guests,
        seating,
        dayLabel: selectedDay,
        timeSlot,
      });
    }
    setSubmitted(true);
    notify(
      user
        ? 'Reservation saved to My Reservations! Tap WhatsApp below to confirm.'
        : 'Table request ready! Tap WhatsApp below to confirm with Batohi Dhaba.',
      'success',
    );
  };

  return (
    <section id="book-table" className="bg-[#160508] text-[#FAF3E6] py-14 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="rounded-3xl overflow-hidden bg-[#2C0B12] border border-[#F5B700]/28 grid grid-cols-1 lg:grid-cols-12 shadow-[0_30px_70px_-14px_rgba(0,0,0,0.65)]">
          {/* Left Atmospheric Photo Column */}
          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full">
            <img
              src={ROYAL_IMAGES.realDiningModern}
              alt="Batohi Dhaba AC Family Dining Hall"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#160508]/95 via-[#160508]/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 space-y-2">
              <p className="text-xs font-semibold text-[#F5B700]">Open 24 Hours · No Waiting Rush</p>
              <h2 className="font-poster font-extrabold uppercase text-4xl sm:text-5xl leading-[0.95] text-[#FAF3E6]">
                Book A Table
              </h2>
              <p className="text-xs sm:text-sm text-[#FAF3E6]/82 leading-relaxed">
                Reserve AC family booths or highway-side seating in advance for groups, bus stops, and late-night dinners.
              </p>
            </div>
          </div>

          {/* Right Reservation Form (100% In-App Slot Pills — Zero Native Time Popup) */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10">
            {submitted ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-8 space-y-4">
                <CheckCircle2 className="w-12 h-12 text-[#F5B700]" aria-hidden="true" />
                <h3 className="font-poster text-3xl font-bold uppercase text-[#FAF3E6]">
                  Reservation Ready
                </h3>
                <p className="text-sm text-[#FAF3E6]/80 max-w-md">
                  {guestName} · {guests} Guests · {seating} · {selectedDay} at {timeSlot}. Send this request directly to Batohi Dhaba on WhatsApp for instant confirmation.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-sm font-bold"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Confirm on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="h-12 px-5 rounded-xl border border-[#FAF3E6]/35 hover:border-[#F5B700] text-sm font-semibold cursor-pointer"
                  >
                    Edit Details
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Guest Count & Seating */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5B700]">
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      Number of Guests
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {GUEST_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setGuests(opt)}
                          className={`h-10 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            guests === opt
                              ? 'bg-[#F5B700] text-[#1D0F0E]'
                              : 'bg-[#160508] text-[#FAF3E6]/85 border border-[#FAF3E6]/18 hover:border-[#F5B700]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-[#F5B700] block">
                      Preferred Seating
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {SEATING_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSeating(opt)}
                          className={`h-10 rounded-lg text-xs font-semibold px-2 whitespace-nowrap transition-colors cursor-pointer ${
                            seating === opt
                              ? 'bg-[#8B0D22] text-[#FAF3E6] ring-1 ring-[#F5B700]'
                              : 'bg-[#160508] text-[#FAF3E6]/85 border border-[#FAF3E6]/18 hover:border-[#F5B700]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Day Selector Pills */}
                <div className="space-y-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5B700]">
                    <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                    Choose Day
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {dayOptions.map((d) => (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() => setSelectedDay(d.value)}
                        className={`h-10 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          selectedDay === d.value
                            ? 'bg-[#F5B700] text-[#1D0F0E]'
                            : 'bg-[#160508] text-[#FAF3E6]/85 border border-[#FAF3E6]/18 hover:border-[#F5B700]'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* In-App Time Slot Pills (Zero Browser Time Picker) */}
                <div className="space-y-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5B700]">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    Choose Time Slot (Open 24 Hours)
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {TIME_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setTimeSlot(slot)}
                        className={`h-10 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer ${
                          timeSlot === slot
                            ? 'bg-[#F5B700] text-[#1D0F0E]'
                            : 'bg-[#160508] text-[#FAF3E6]/85 border border-[#FAF3E6]/18 hover:border-[#F5B700]'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Contact Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Your Full Name"
                    className="h-11 px-4 rounded-lg bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6] placeholder:text-[#FAF3E6]/45 focus:outline-none focus:border-[#F5B700]"
                  />
                  <input
                    type="tel"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="Mobile Number (+91)"
                    className="h-11 px-4 rounded-lg bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6] placeholder:text-[#FAF3E6]/45 focus:outline-none focus:border-[#F5B700]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                  <button
                    type="submit"
                    className="h-12 px-7 rounded-xl bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Reserve Table
                  </button>
                  <p className="text-xs text-[#FAF3E6]/70">
                    Walk-ins always welcome · Call {settings.phone}
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
