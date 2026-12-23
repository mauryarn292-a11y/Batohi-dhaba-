import { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { ROYAL_IMAGES } from '../../data/royalSeed';

export function FireFreshnessSlider() {
  const [splitPct, setSplitPct] = useState(50);

  return (
    <section className="bg-[#FAF3E6] text-[#1D0F0E] py-14 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#8B0D22]">
              Slide to Compare · Kitchen to Table
            </p>
            <h2 className="font-poster font-extrabold uppercase tracking-tight text-4xl sm:text-5xl lg:text-[56px] leading-[0.95] text-[#1D0F0E]">
              Fire &amp; Freshness
            </h2>
          </div>
          <p className="text-sm text-[#4A3530] max-w-md leading-relaxed">
            Drag the divider to compare our live desi ghee counter and hot flame preparation against the steaming thali served fresh at your booth.
          </p>
        </div>

        <div className="relative w-full aspect-[16/10] sm:aspect-[21/9] rounded-3xl overflow-hidden border-4 border-[#8B0D22] shadow-[0_28px_60px_-14px_rgba(82,8,20,0.45)] select-none">
          {/* After / Served Fresh Base Image */}
          <img
            src={ROYAL_IMAGES.realThali}
            alt="Freshly served Batohi Dhaba vegetarian thali"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />

          {/* Before / Live Kitchen Clipped Overlay */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
          >
            <img
              src={ROYAL_IMAGES.realJalebiLive}
              alt="Live desi ghee jalebi and hot kitchen counter at Batohi Dhaba"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Contrast badges */}
          <span className="pointer-events-none absolute top-4 left-4 px-3 py-1 rounded-lg bg-[#160508]/85 text-[#F5B700] text-xs font-bold">
            Live Kitchen
          </span>
          <span className="pointer-events-none absolute top-4 right-4 px-3 py-1 rounded-lg bg-[#8B0D22]/90 text-[#FAF3E6] text-xs font-bold">
            Served Fresh
          </span>

          {/* Vertical divider & handle */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1 bg-[#F5B700] shadow-[0_0_14px_rgba(0,0,0,0.5)]"
            style={{ left: `${splitPct}%`, transform: 'translateX(-50%)' }}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#F5B700] text-[#1D0F0E] shadow-xl flex items-center justify-center">
              <MoveHorizontal className="w-5 h-5" />
            </div>
          </div>

          {/* Accessible range input covering the whole frame */}
          <input
            type="range"
            min={5}
            max={95}
            value={splitPct}
            onChange={(e) => setSplitPct(Number(e.target.value))}
            aria-label="Compare live kitchen and served fresh meal"
            className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
          />
        </div>
      </div>
    </section>
  );
}
