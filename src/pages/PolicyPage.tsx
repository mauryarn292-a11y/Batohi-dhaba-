import { useState, type ReactNode } from 'react';
import { Calendar, FileText, Printer, ShieldCheck } from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';
import { POLICY_SLUGS, type PolicySlug } from '../data/policyDefaults';

function renderInline(text: string): ReactNode[] {
  // Safely render **bold**, *italic*, and `code` without dangerouslySetInnerHTML
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#FAF3E6]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className="italic text-[#F5B700]/95">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="px-1.5 py-0.5 rounded bg-[#160508] border border-[#F5B700]/25 font-mono text-[11px] text-[#F5B700]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function PolicyMarkdownBody({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/);
  return (
    <div className="space-y-5">
      {blocks.map((block, bIdx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        if (trimmed.startsWith('## ')) {
          return (
            <h2
              key={bIdx}
              className="font-poster text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#F5B700] pt-3 border-t border-[#FAF3E6]/10"
            >
              {trimmed.slice(3)}
            </h2>
          );
        }

        const lines = trimmed.split('\n');
        const isBulletList = lines.every((l) => l.trim().startsWith('- '));
        const isOrderedList = lines.every((l) => /^\d+\.\s/.test(l.trim()));

        if (isBulletList) {
          return (
            <ul key={bIdx} className="list-disc pl-5 space-y-2 text-sm text-[#FAF3E6]/82 leading-relaxed">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInline(line.trim().slice(2))}</li>
              ))}
            </ul>
          );
        }

        if (isOrderedList) {
          return (
            <ol key={bIdx} className="list-decimal pl-5 space-y-2 text-sm text-[#FAF3E6]/82 leading-relaxed">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInline(line.trim().replace(/^\d+\.\s/, ''))}</li>
              ))}
            </ol>
          );
        }

        return (
          <div key={bIdx} className="space-y-1.5 text-sm text-[#FAF3E6]/82 leading-relaxed">
            {lines.map((line, lIdx) => {
              const clean = line.trim();
              if (clean.startsWith('## ')) {
                return (
                  <h2
                    key={lIdx}
                    className="font-poster text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#F5B700] pt-3 border-t border-[#FAF3E6]/10"
                  >
                    {clean.slice(3)}
                  </h2>
                );
              }
              if (clean.startsWith('- ')) {
                return (
                  <p key={lIdx} className="pl-4 relative before:content-['•'] before:absolute before:left-1 before:text-[#F5B700]">
                    {renderInline(clean.slice(2))}
                  </p>
                );
              }
              return <p key={lIdx}>{renderInline(clean)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

export function PolicyPage({ slug }: { slug: PolicySlug }) {
  const { policyPages, navigate, settings } = useRoyalApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const policy = policyPages[slug];

  return (
    <section className="max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Mobile toggle + Policy Navigation Sidebar */}
        <aside className="lg:col-span-3 space-y-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="lg:hidden w-full h-11 px-4 rounded-xl border border-[#F5B700]/35 bg-[#2C0B12] text-xs font-bold uppercase tracking-wider text-[#F5B700] flex items-center justify-between cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <FileText className="w-4 h-4" /> All Legal &amp; Policies (12)
            </span>
            <span>{sidebarOpen ? 'Hide' : 'Show'}</span>
          </button>

          <nav
            aria-label="Legal & Policies"
            className={`${sidebarOpen ? 'block' : 'hidden'} lg:block rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-4 space-y-1`}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F5B700] px-2.5 pb-2">
              Legal &amp; Policies
            </p>
            {POLICY_SLUGS.map((s) => {
              const p = policyPages[s];
              const active = s === slug;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    navigate(s);
                    setSidebarOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F5B700] text-[#1D0F0E] font-bold'
                      : 'text-[#FAF3E6]/82 hover:bg-[#160508] hover:text-[#F5B700]'
                  }`}
                >
                  {p.title}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Policy Document */}
        <article className="lg:col-span-9 rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 sm:p-10 space-y-6">
          <header className="border-b border-[#FAF3E6]/15 pb-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#F5B700]">
                <ShieldCheck className="w-3.5 h-3.5" /> {settings.name} · Legal &amp; Compliance
              </span>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FAF3E6]/25 hover:border-[#F5B700] text-[11px] text-[#FAF3E6]/85 cursor-pointer print:hidden"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
            </div>
            <h1 className="font-poster text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#FAF3E6]">
              {policy.title}
            </h1>
            {policy.summary && (
              <p className="text-sm text-[#FAF3E6]/75 leading-relaxed max-w-2xl">
                {policy.summary}
              </p>
            )}
            <div className="inline-flex items-center gap-2 text-xs text-[#F5B700]">
              <Calendar className="w-3.5 h-3.5" />
              <span>Last Updated: {policy.lastUpdated}</span>
            </div>
          </header>

          <PolicyMarkdownBody content={policy.content} />

          <footer className="pt-6 border-t border-[#FAF3E6]/15 flex flex-wrap items-center justify-between gap-3 text-xs">
            <p className="text-[#FAF3E6]/68">
              Bracketed placeholders are editable by Batohi Dhaba management in the Admin Dashboard → Privacy &amp; Policies.
            </p>
            <div className="flex flex-wrap gap-2 print:hidden">
              <button
                type="button"
                onClick={() => navigate('contact')}
                className="px-4 h-9 rounded-lg bg-[#F5B700] text-[#1D0F0E] font-bold cursor-pointer"
              >
                Contact Support
              </button>
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="px-4 h-9 rounded-lg border border-[#FAF3E6]/30 text-[#FAF3E6] font-semibold cursor-pointer"
              >
                My Account &amp; Privacy
              </button>
            </div>
          </footer>
        </article>
      </div>
    </section>
  );
}
