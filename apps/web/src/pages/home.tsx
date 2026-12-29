import {
  FREE_SHIPPING_THRESHOLD,
  primaryProductImage,
  resolveAssetUrl,
  type Product,
  type ProductCategory,
} from '@akknerds/shared';
import { Skeleton, cn } from '@akknerds/ui';
import { ArrowRight, MapPin, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { DocumentMeta } from '../components/common/document-meta';
import { NewsletterSubscribe } from '../components/common/newsletter-subscribe';
import { SectionHeader } from '../components/common/section';
import { StoreClosureNotice } from '../components/common/store-closure-notice';
import { TodaysStoreHours } from '../components/common/store-hours';
// import { HeroClassic } from '../components/home/hero-classic'; // previous header — swap with HeroVideo to restore
import { HeroVideo } from '../components/home/hero-video';
import { StoreExclusiveArrivals } from '../components/home/store-exclusive-arrivals';
import { ProductGrid } from '../components/product/product-grid';
import { isPrelaunchActive } from '../config/launch';
import { CATEGORY_TILES, SITE } from '../config/site';
import { isStoreClosedUntilFurtherNotice } from '../config/store-closure';
import { useFormatMoney } from '../hooks/use-format-money';
import { usePrefetchShopHref, useProducts } from '../hooks/use-products';

function StoreOpenImage({
  webpSrc,
  jpegSrc,
  alt,
}: {
  webpSrc: string;
  jpegSrc?: string;
  alt: string;
}) {
  const [ready, setReady] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setReady(false);
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) setReady(true);
  }, [webpSrc, jpegSrc]);

  return (
    <>
      {!ready ? (
        <Skeleton className="absolute inset-0 h-full w-full rounded-none" aria-hidden />
      ) : null}
      <picture>
        <source srcSet={webpSrc} type="image/webp" />
        <img
          ref={imgRef}
          src={jpegSrc ?? webpSrc}
          alt={alt}
          width={900}
          height={1200}
          sizes="(min-width: 1024px) 50vw, 100vw"
          loading="lazy"
          decoding="async"
          onLoad={() => setReady(true)}
          onError={() => setReady(true)}
          className={cn(
            'absolute inset-0 size-full object-cover transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.03]',
            ready ? 'opacity-100' : 'opacity-0',
          )}
        />
      </picture>
    </>
  );
}

function StoreOpenAnnouncement() {
  const cdn = import.meta.env.VITE_ASSET_CDN_URL;
  const storeImage = resolveAssetUrl(SITE.store.image, cdn);
  const storeImageFallback = resolveAssetUrl(SITE.store.imageFallback, cdn);
  const closed = isStoreClosedUntilFurtherNotice();

  return (
    <section className="container py-12">
      <div className="border-border relative overflow-hidden rounded-2xl border">
        <div
          className="from-foreground/8 pointer-events-none absolute inset-0 bg-gradient-to-br via-transparent to-transparent"
          aria-hidden="true"
        />
        <div
          className="bg-grid-faint pointer-events-none absolute inset-0 opacity-10 [background-size:28px_28px]"
          aria-hidden="true"
        />

        <div className="relative grid lg:grid-cols-2">
          <div className="flex flex-col justify-center gap-4 px-6 py-10 sm:px-10 sm:py-14">
            <span className="border-border bg-secondary text-foreground inline-flex w-fit rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]">
              {closed ? 'Temporarily closed' : 'Open to the public'}
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {closed ? 'Closed until further notice' : "We're open in Båstad"}
            </h2>
            <p className="text-muted-foreground max-w-md text-base leading-relaxed sm:text-lg">
              {closed
                ? 'The physical store in Båstad is closed after the break-in. Online orders continue while we recover.'
                : 'The shop is live, online and in store. Walk in, rip packs, browse sealed product, or grab singles in person.'}
            </p>
            <p className="text-muted-foreground inline-flex items-start gap-2 text-sm">
              <MapPin className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{SITE.store.line}</span>
            </p>

            <TodaysStoreHours />
          </div>

          {storeImage && (
            <a
              href={SITE.store.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block min-h-[18rem] overflow-hidden sm:min-h-[22rem] lg:min-h-full"
              aria-label={`Open ${SITE.name} in Google Maps`}
            >
              <StoreOpenImage
                webpSrc={storeImage}
                jpegSrc={storeImageFallback}
                alt={`${SITE.name} storefront in ${SITE.store.city}`}
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent lg:bg-gradient-to-l lg:from-transparent lg:via-black/20 lg:to-black/40"
                aria-hidden="true"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/70">
                  {closed ? 'Temporarily closed' : 'Visit us'}
                </p>
                <p className="text-lg font-bold text-white drop-shadow-sm">
                  {SITE.store.city}, Sweden
                </p>
                <p className="mt-1 text-xs font-medium text-white/75 underline-offset-2 group-hover:underline">
                  Open in Google Maps
                </p>
              </div>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

function pickCategoryImage(
  products: Product[] | undefined,
  category: ProductCategory,
): string | undefined {
  const cdn = import.meta.env.VITE_ASSET_CDN_URL;
  const match = products?.find((p) => p.category === category && primaryProductImage(p));
  return match ? resolveAssetUrl(primaryProductImage(match), cdn) : undefined;
}

function Categories() {
  const catalog = useProducts({ limit: 60 });
  const prefetchShopHref = usePrefetchShopHref();
  const categoryCta = isPrelaunchActive() ? 'Browse' : 'Buy now';

  return (
    <section className="container py-12">
      <SectionHeader title="Buy by category" subtitle="Find exactly what you're hunting for" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {CATEGORY_TILES.map((tile) => {
          const href = `/shop?category=${tile.category}`;
          const imageUrl = pickCategoryImage(catalog.data?.products, tile.category);

          return (
            <Link
              key={tile.category}
              to={href}
              onPointerEnter={() => prefetchShopHref(href)}
              onFocus={() => prefetchShopHref(href)}
              className="border-border bg-card hover:border-foreground/25 hover:shadow-glow group relative overflow-hidden rounded-xl border p-5 transition-all hover:-translate-y-1"
            >
              {imageUrl ? (
                <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
                  <img
                    src={imageUrl}
                    alt=""
                    className="absolute -bottom-10 -right-14 w-[78%] max-w-none rotate-[12deg] object-contain opacity-55 sm:-bottom-8 sm:-right-12"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="from-card via-card/85 to-card/25 absolute inset-0 bg-gradient-to-br" />
                  <div className="absolute inset-0 bg-black/35 mix-blend-multiply" />
                </div>
              ) : null}

              <div className="relative z-10 flex h-full min-h-[7.5rem] flex-col">
                <h3 className="text-foreground font-bold">{tile.label}</h3>
                <p className="text-muted-foreground mt-1 text-sm">{tile.blurb}</p>
                <span className="text-primary mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold">
                  {categoryCta}{' '}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function ValueProps() {
  const formatMoney = useFormatMoney();
  const freeShippingLabel = formatMoney(FREE_SHIPPING_THRESHOLD);
  const props = [
    { icon: ShieldCheck, title: '100% Authentic', text: 'Factory-sealed, never resealed.' },
    {
      icon: Truck,
      title: 'Fast, tracked shipping',
      text: `Free over ${freeShippingLabel}. Ships in 24h.`,
    },
    { icon: Sparkles, title: 'Graded singles', text: 'Hand-checked, Near Mint or better.' },
  ] as const;

  return (
    <section className="border-border bg-card/30 border-y">
      <div className="container grid gap-6 py-8 sm:grid-cols-3">
        {props.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-center gap-3">
            <span className="bg-secondary text-foreground grid size-11 shrink-0 place-items-center rounded-lg">
              <Icon className="size-5" />
            </span>
            <div>
              <p className="text-foreground font-semibold">{title}</p>
              <p className="text-muted-foreground text-sm">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function HomePage() {
  const featured = useProducts({ featured: true, limit: 8 });
  const fresh = useProducts({ isNew: true, sort: 'newest', limit: 4 });

  return (
    <>
      <DocumentMeta
        title={SITE.name}
        description={SITE.description}
        path="/"
      />
      {/* Swap to <HeroClassic /> to restore the previous aurora/series header */}
      <HeroVideo />
      <ValueProps />
      {isStoreClosedUntilFurtherNotice() ? (
        <section className="container pt-10" aria-label="Store closure update">
          <StoreClosureNotice compact />
        </section>
      ) : null}
      <StoreOpenAnnouncement />
      <StoreExclusiveArrivals />
      <Categories />

      <section className="container py-12">
        <SectionHeader
          title="Featured products"
          subtitle="Hand-picked drops our collectors love"
          action={{ label: 'View all', to: '/shop' }}
        />
        <ProductGrid
          products={featured.data?.products}
          isLoading={featured.isLoading}
          isError={featured.isError}
          onRetry={() => void featured.refetch()}
          skeletonCount={8}
        />
      </section>

      <NewsletterSubscribe />

      <section className="container pb-16">
        <SectionHeader
          title="New arrivals"
          subtitle="Fresh on the shelves"
          action={{ label: 'See all new', to: '/shop?sort=newest' }}
        />
        <ProductGrid
          products={fresh.data?.products}
          isLoading={fresh.isLoading}
          isError={fresh.isError}
          onRetry={() => void fresh.refetch()}
          skeletonCount={4}
        />
      </section>
    </>
  );
}
