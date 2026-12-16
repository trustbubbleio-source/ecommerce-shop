import type { Product } from '@akknerds/shared';
import { Skeleton, cn } from '@akknerds/ui';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { KioskProductCard } from './product-card';

/** Slightly snappier than the first pass — still readable on a wall display. */
const AUTO_SCROLL_PX_PER_SEC = 40;
const RESUME_AFTER_MS = 3_000;
const CARD_WIDTH_CLASS = 'w-48';
/** Keep each marquee half wide enough that the loop feels continuous. */
const MIN_CARDS_PER_HALF = 6;

function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)')?.matches);
  } catch {
    return false;
  }
}

function readTranslateX(el: HTMLElement): number {
  const raw = getComputedStyle(el).transform;
  if (!raw || raw === 'none') return 0;
  try {
    return new DOMMatrixReadOnly(raw).m41;
  } catch {
    const match = raw.match(/matrix(?:3d)?\(([^)]+)\)/);
    if (!match?.[1]) return 0;
    const parts = match[1].split(',').map((part) => Number(part.trim()));
    return parts.length === 16 ? (parts[12] ?? 0) : (parts[4] ?? 0);
  }
}

/** Soft smoke fades so cards dissolve into the edges instead of hard-clipping. */
function CarouselEdgeFades() {
  return (
    <>
      <div
        className="from-background via-background/85 pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r to-transparent sm:w-28"
        aria-hidden
      />
      <div
        className="from-background via-background/85 pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l to-transparent sm:w-28"
        aria-hidden
      />
    </>
  );
}

function CarouselSkeleton({ title }: { title: string }) {
  return (
    <section aria-busy="true" aria-label={title} className="flex flex-col gap-3">
      <h2 className="text-2xl font-black tracking-tight sm:text-3xl">{title}</h2>
      <div className="relative">
        <CarouselEdgeFades />
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 4 }, (_, i) => (
            <div
              key={i}
              className={cn(
                CARD_WIDTH_CLASS,
                'bg-card/50 shrink-0 overflow-hidden rounded-lg border border-white/5',
              )}
            >
              <Skeleton className="aspect-[5/7] w-full rounded-none" />
              <div className="flex flex-col gap-1.5 p-2.5">
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function KioskCarousel({
  title,
  products,
  isLoading = false,
  className,
}: {
  title: string;
  products: Product[];
  isLoading?: boolean;
  className?: string;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const reducedMotionRef = useRef(false);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [durationSec, setDurationSec] = useState(40);

  const manual = paused || reducedMotion;
  reducedMotionRef.current = reducedMotion;
  pausedRef.current = paused;

  useEffect(() => {
    setReducedMotion(prefersReducedMotion());
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!mq?.addEventListener) return;
    const onChange = () => setReducedMotion(Boolean(mq.matches));
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const loopItems = useMemo(() => {
    if (products.length === 0) return [];
    // Pad a half-loop so short catalogues still feel infinite, then duplicate for -50% wrap.
    const unit: Product[] = [];
    while (unit.length < MIN_CARDS_PER_HALF) {
      unit.push(...products);
    }
    return [0, 1].flatMap((copy) =>
      unit.map((product, index) => ({
        product,
        key: `${product.id}-${copy}-${index}`,
        priority: copy === 0 && index < 8,
      })),
    );
  }, [products]);

  // Keep speed roughly constant regardless of how many cards are in the row.
  useEffect(() => {
    const el = trackRef.current;
    if (!el || products.length === 0) return;

    const measure = () => {
      const half = el.scrollWidth / 2;
      if (half > 0) setDurationSec(Math.max(10, half / AUTO_SCROLL_PX_PER_SEC));
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [products, loopItems.length]);

  const clearResumeTimer = () => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
  };

  const scheduleResume = () => {
    if (reducedMotionRef.current) return;
    clearResumeTimer();
    resumeTimerRef.current = setTimeout(() => {
      const viewport = viewportRef.current;
      if (viewport) viewport.scrollLeft = 0;
      pausedRef.current = false;
      setPaused(false);
    }, RESUME_AFTER_MS);
  };

  /**
   * Freeze the CSS marquee and hand the offset to native scroll in the same
   * frame as the first touch — otherwise the opening swipe is eaten by React.
   */
  const enterManual = () => {
    const track = trackRef.current;
    const viewport = viewportRef.current;
    let scrollTo = viewport?.scrollLeft ?? 0;
    if (track && viewport && !pausedRef.current) {
      scrollTo = Math.max(0, -readTranslateX(track));
    }
    clearResumeTimer();
    flushSync(() => {
      pausedRef.current = true;
      setPaused(true);
    });
    if (viewport) viewport.scrollLeft = scrollTo;
  };

  // Window-level resume: dangling pointer events when moving between displays.
  useEffect(() => {
    const onUp = () => scheduleResume();
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('blur', onUp);
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onUp);
      clearResumeTimer();
    };
  }, []);

  // Seamless wrap while the user is manually scrubbing the infinite track.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !manual) return;

    const onScroll = () => {
      const half = viewport.scrollWidth / 2;
      if (half <= 0) return;
      if (viewport.scrollLeft >= half) viewport.scrollLeft -= half;
      else if (viewport.scrollLeft <= 0) viewport.scrollLeft += half;
      clearResumeTimer();
      scheduleResume();
    };

    viewport.addEventListener('scroll', onScroll, { passive: true });
    return () => viewport.removeEventListener('scroll', onScroll);
  }, [manual]);

  if (isLoading) return <CarouselSkeleton title={title} />;
  if (products.length === 0) return null;

  return (
    <section
      className={cn('flex flex-col gap-3', className)}
      aria-roledescription="carousel"
      aria-label={title}
    >
      <h2 className="text-2xl font-black tracking-tight sm:text-3xl">{title}</h2>
      <div className="relative">
        <CarouselEdgeFades />
        <div
          ref={viewportRef}
          className={cn(
            'relative touch-pan-x overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
            manual ? 'overflow-x-auto' : 'overflow-hidden',
          )}
          data-testid="kiosk-carousel-track"
          onPointerDown={enterManual}
          onPointerUp={scheduleResume}
          onPointerCancel={scheduleResume}
          onTouchStart={enterManual}
          onTouchEnd={scheduleResume}
          onWheel={() => {
            enterManual();
            scheduleResume();
          }}
        >
          <div
            ref={trackRef}
            className="kiosk-marquee-track"
            data-paused={manual ? 'true' : 'false'}
            style={
              reducedMotion
                ? undefined
                : ({ '--kiosk-marquee-duration': `${durationSec}s` } as CSSProperties)
            }
          >
            {loopItems.map(({ product, key, priority }) => (
              <div key={key} className={cn(CARD_WIDTH_CLASS, 'shrink-0')}>
                <KioskProductCard
                  product={product}
                  priority={priority}
                  className="[content-visibility:visible]"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function KioskHomeRows({
  newProducts,
  exclusiveProducts,
  singlesProducts,
  newLoading,
  exclusiveLoading,
  singlesLoading,
  newError,
  exclusiveError,
  singlesError,
  onRetry,
}: {
  newProducts: Product[];
  exclusiveProducts: Product[];
  singlesProducts: Product[];
  newLoading: boolean;
  exclusiveLoading: boolean;
  singlesLoading: boolean;
  newError: boolean;
  exclusiveError: boolean;
  singlesError: boolean;
  onRetry: () => void;
}) {
  const allLoading = newLoading && exclusiveLoading && singlesLoading;
  const allEmpty =
    !allLoading &&
    newProducts.length === 0 &&
    exclusiveProducts.length === 0 &&
    singlesProducts.length === 0;
  const anyError =
    (newError && newProducts.length === 0) ||
    (exclusiveError && exclusiveProducts.length === 0) ||
    (singlesError && singlesProducts.length === 0);

  if (allEmpty && anyError) {
    return (
      <HomeMessage
        title="Couldn't load products"
        body="Check the connection and try again."
        action={
          <button
            type="button"
            className="bg-primary text-primary-foreground h-16 min-w-[12rem] rounded-2xl px-8 text-xl font-semibold"
            onClick={onRetry}
          >
            Try again
          </button>
        }
      />
    );
  }

  if (allEmpty) {
    return (
      <HomeMessage title="Nothing in stock right now." body="Check back soon for new drops." />
    );
  }

  return (
    <div className="flex flex-col gap-14" data-testid="kiosk-home-rows">
      <KioskCarousel title="New Product" products={newProducts} isLoading={newLoading} />
      <KioskCarousel title="Singles" products={singlesProducts} isLoading={singlesLoading} />
      <KioskCarousel title="Exclusive" products={exclusiveProducts} isLoading={exclusiveLoading} />
    </div>
  );
}

function HomeMessage({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      <h2 className="text-3xl font-bold">{title}</h2>
      <p className="text-muted-foreground text-xl">{body}</p>
      {action}
    </div>
  );
}
