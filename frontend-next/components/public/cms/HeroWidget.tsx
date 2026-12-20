import { ChevronRight } from 'lucide-react';
import { mediaUrl } from '@/lib/media';
import { configString, fetchList, fetchPublic, SafeLink } from './cms-section-helpers';
import { pickHeroMatches, type HeroMatch } from '@/lib/hero-match';
import { HeroMatchDock } from './HeroMatchDock';

/** Vite HeroWidget / HeroBackground / HeroMobileCrest, rendered on the server. */
export async function HeroWidget({ config }: { config: Record<string, unknown> }) {
  const [settings, matches] = await Promise.all([
    fetchPublic<Record<string, string>>('settings/public'),
    fetchList<HeroMatch>('matches'),
  ]);
  const { next, last } = pickHeroMatches(matches);
  const showMatches = config.showMatches !== false;
  const showLast = config.showLastResult !== false;
  const dockLast = showLast ? last : undefined;
  const dockVisible = showMatches && !!(next || dockLast);
  const bgUrl = mediaUrl(configString(config, 'backgroundImage'), 'original');
  const crest = mediaUrl(settings?.['club.crestUrl'], 'original');
  const display = configString(config, 'backgroundDisplay', 'all');
  const showMobile = display === 'all' || display === 'mobile';
  const showDesktop = display === 'all' || display === 'desktop';
  const imageClass = display === 'desktop' ? 'hidden lg:block' : display === 'mobile' ? 'lg:hidden' : '';
  const buttons = Array.isArray(config.buttons) ? config.buttons : [];
  const year = configString(config, 'foundedYear');
  const subtitle = configString(config, 'subtitle');
  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at top, var(--hero-radial-accent) 0%, transparent 70%)' }} />
      <div>
        <section className="relative -mt-16 flex min-h-[calc(100dvh-2rem)] flex-col overflow-hidden pt-16 text-white sm:min-h-[100dvh]">
          <div className="absolute inset-0">
            <div className="absolute inset-0 bg-gradient-hero" />
            {bgUrl && (showMobile || showDesktop) && <div className={`absolute inset-0 ${imageClass}`}>
              {/* Vite uses the original image and object positioning, without Next image transformation. */}
              <img src={bgUrl} alt="" className="h-full w-full object-cover object-[70%_center] lg:object-center" aria-hidden="true" />
            </div>}
            {bgUrl && showDesktop && <div className="absolute inset-0 hidden lg:block" style={{ background: 'var(--hero-image-overlay)' }} />}
            {bgUrl && showMobile && <>
              <div className="absolute inset-0 lg:hidden" style={{ background: 'var(--hero-image-overlay)' }} />
              <div className="absolute inset-0 lg:hidden" style={{ background: 'linear-gradient(to right, rgba(5,10,20,0.92) 0%, rgba(5,10,20,0.55) 42%, transparent 62%), linear-gradient(to top, rgba(5,10,20,0.95) 0%, rgba(5,10,20,0.5) 38%, transparent 58%)' }} />
            </>}
            <div className="absolute -right-1/4 top-0 h-full w-1/2 -skew-x-12 bg-white/[0.03]" />
            <div className="absolute -right-1/3 top-0 h-full w-1/3 -skew-x-12 border-l border-white/10" />
          </div>
          <div className="relative z-10 grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto_auto] lg:flex lg:flex-col">
            {crest && <div className="relative flex min-h-0 h-full flex-col p-6 lg:hidden"><div className="relative flex min-h-0 flex-1 items-center justify-center">
              <div className="pointer-events-none absolute bottom-[18%] left-1/2 h-10 w-32 -translate-x-1/2 rounded-full bg-brand/50 blur-2xl sm:h-12 sm:w-40" aria-hidden="true" />
              <div className="pointer-events-none absolute bottom-[20%] left-1/2 h-6 w-24 -translate-x-1/2 rounded-full bg-primary-light/35 blur-xl" aria-hidden="true" />
              <img src={crest} alt={settings?.['club.name'] ?? 'FK Gračanica'} className={`relative z-10 object-contain ${dockVisible ? 'max-h-[55%] max-w-[55%]' : 'max-h-[70%] max-w-[70%]'}`} />
            </div></div>}
            <div className="mx-auto w-full max-w-6xl shrink-0 px-4 pb-4 sm:px-6 sm:pb-6 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:justify-center lg:py-10">
              {year && <div className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 sm:mb-4"><span className="h-2 w-2 animate-pulse rounded-full bg-primary-light" /><span className="text-xs font-semibold uppercase tracking-wider text-white/80">Osnovan {year}. godine</span></div>}
              <h1 className="font-display max-w-[11.5rem] text-4xl font-bold uppercase leading-[0.95] tracking-tight sm:max-w-sm sm:text-4xl md:max-w-2xl md:text-5xl lg:max-w-4xl lg:text-6xl xl:text-7xl"><span className="text-gradient-club">{configString(config, 'title', 'FK Gračanica')}</span></h1>
              {subtitle && <p className="mt-3 max-w-[11.5rem] font-display text-sm uppercase tracking-[0.12em] text-white/80 sm:mt-4 sm:max-w-sm sm:text-base md:max-w-xl md:text-lg">{subtitle}</p>}
              {buttons.length > 0 && <div className="mt-5 flex flex-wrap gap-3 sm:mt-6">{buttons.map((raw, i) => {
                if (!raw || typeof raw !== 'object') return null;
                const btn = raw as { url?: unknown; label?: unknown; variant?: unknown };
                if (typeof btn.url !== 'string' || typeof btn.label !== 'string') return null;
                const outline = btn.variant === 'outline';
                return <div key={`${btn.url}:${i}`}><SafeLink href={btn.url} className={outline ? 'btn-hero-outline !px-5 !py-2.5 text-sm sm:!px-6 sm:!py-3' : 'btn-hero-primary group !px-5 !py-2.5 text-sm sm:!px-6 sm:!py-3'}>{btn.label}{!outline && <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}</SafeLink></div>;
              })}</div>}
            </div>
            {showMatches && <HeroMatchDock next={next} last={dockLast} />}
          </div>
        </section>
      </div>
    </div>
  );
}
