import type { Product } from '@akknerds/shared';
import { QrCodeImage } from '@akknerds/qr';
import { Button, Skeleton, Spinner, cn } from '@akknerds/ui';
import { ExternalLink, Instagram, Radio } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { DocumentMeta } from '../components/common/document-meta';
import { PriceTag } from '../components/product/price-tag';
import { ProductArt } from '../components/product/product-art';
import {
  SWISH_N_RIP,
  selectSwishNRipBoardProducts,
  swishNRipProductCode,
  swishNRipQrValue,
  withSwishNRipBoardPrice,
} from '../config/swish-n-rip';
import { SITE } from '../config/site';
import { useProducts } from '../hooks/use-products';

function BoardCard({ product }: { product: Product }) {
  const soldOut = product.stock <= 0;
  const code = swishNRipProductCode(product);
  const priced = withSwishNRipBoardPrice(product);

  return (
    <article
      className={cn(
        'border-border bg-card/80 flex flex-col overflow-hidden rounded-2xl border',
        soldOut && 'opacity-55',
      )}
    >
      <div className="bg-muted/20 relative aspect-[5/7] overflow-hidden">
        <ProductArt product={product} variant="card" />
        {soldOut ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <span className="rounded-full bg-destructive px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
              Sold out
            </span>
          </div>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="text-muted-foreground text-[11px] font-semibold uppercase tracking-wide">
          {product.set}
        </p>
        <h2 className="text-foreground line-clamp-2 text-sm font-bold leading-snug">{product.name}</h2>
        <div className="mt-auto flex flex-col gap-2 pt-1">
          <PriceTag product={priced} />
          <p className="text-primary leading-tight">
            <span className="text-muted-foreground block text-[11px] font-semibold uppercase tracking-wide">
              Swish product number
            </span>
            <span className="font-mono text-base font-black tracking-wide sm:text-lg">{code}</span>
          </p>
        </div>
      </div>
    </article>
  );
}

function BoardSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" data-testid="swish-n-rip-loading">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="border-border overflow-hidden rounded-2xl border">
          <Skeleton className="aspect-[5/7] w-full rounded-none" />
          <div className="flex flex-col gap-2 p-3">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-3 w-1/4" />
            <Skeleton className="h-5 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SwishNRipPage() {
  const packsQuery = useProducts(
    {
      category: 'booster-pack',
      inStock: true,
      sort: 'featured',
      limit: 48,
    },
    { enabled: SWISH_N_RIP.enabled },
  );
  const boxesQuery = useProducts(
    {
      category: 'booster-box',
      inStock: true,
      sort: 'featured',
      limit: 48,
    },
    { enabled: SWISH_N_RIP.enabled },
  );
  const bundlesQuery = useProducts(
    {
      category: 'bundle',
      inStock: true,
      sort: 'featured',
      limit: 48,
    },
    { enabled: SWISH_N_RIP.enabled },
  );

  if (!SWISH_N_RIP.enabled) {
    return <Navigate to="/" replace />;
  }

  const products = selectSwishNRipBoardProducts(
    packsQuery.data?.products ?? [],
    boxesQuery.data?.products ?? [],
    bundlesQuery.data?.products ?? [],
  );

  const isLoading =
    packsQuery.isLoading || boxesQuery.isLoading || bundlesQuery.isLoading;
  const isFetching =
    (packsQuery.isFetching || boxesQuery.isFetching || bundlesQuery.isFetching) &&
    !isLoading;
  const isError =
    (packsQuery.isError || boxesQuery.isError || bundlesQuery.isError) &&
    products.length === 0;
  const swishUrl = swishNRipQrValue();

  return (
    <div className="relative overflow-hidden">
      <DocumentMeta
        title={SWISH_N_RIP.title}
        description={SWISH_N_RIP.blurb}
        path={SWISH_N_RIP.path}
      />

      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] opacity-80"
        aria-hidden
        style={{
          background:
            'radial-gradient(50% 60% at 70% 0%, hsl(48 95% 55% / 0.16), transparent 70%), radial-gradient(40% 50% at 10% 20%, hsl(0 0% 100% / 0.06), transparent 70%)',
        }}
      />

      <div className="container relative py-10 sm:py-14">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
          <section className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-foreground text-background inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em]">
                <span className="size-1.5 animate-pulse rounded-full bg-red-500" aria-hidden />
                Live tonight
              </span>
              <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide">
                <Radio className="size-3.5" aria-hidden />
                Instagram Rip & Ship
              </span>
            </div>

            <div>
              <p className="text-muted-foreground mb-2 text-sm font-semibold uppercase tracking-[0.28em]">
                One More Rip
              </p>
              <h1 className="text-foreground text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                {SWISH_N_RIP.title}
              </h1>
              <p className="text-foreground mt-3 text-xl font-semibold sm:text-2xl">
                {SWISH_N_RIP.headline}
              </p>
              <p className="text-muted-foreground mt-4 max-w-xl text-base leading-relaxed sm:text-lg">
                {SWISH_N_RIP.blurb}
              </p>
            </div>

            <ol className="border-border bg-card/50 grid gap-3 rounded-2xl border p-5 sm:grid-cols-2">
              {SWISH_N_RIP.howItWorks.map((step, index) => (
                <li key={step} className="flex gap-3 text-sm leading-snug sm:text-base">
                  <span className="bg-foreground text-background flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                    {index + 1}
                  </span>
                  <span className="text-foreground/90 pt-0.5">{step}</span>
                </li>
              ))}
            </ol>

            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-xl">
                <a href={SITE.social.instagram} target="_blank" rel="noreferrer">
                  <Instagram className="mr-2 size-4" aria-hidden />
                  Open Instagram
                  <ExternalLink className="ml-2 size-3.5 opacity-70" aria-hidden />
                </a>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-xl">
                <a href={swishUrl}>
                  Open Swish
                  <ExternalLink className="ml-2 size-3.5 opacity-70" aria-hidden />
                </a>
              </Button>
            </div>
          </section>

          <aside className="border-border bg-card relative overflow-hidden rounded-3xl border p-6 sm:p-8">
            <div className="from-foreground/[0.06] pointer-events-none absolute inset-0 bg-gradient-to-br via-transparent to-transparent" />
            <div className="relative flex flex-col items-center gap-4 text-center">
              <p className="text-muted-foreground text-xs font-bold uppercase tracking-[0.22em]">
                Scan to Swish
              </p>
              <div className="rounded-2xl bg-white p-3 shadow-lg">
                <QrCodeImage
                  value={swishUrl}
                  size={220}
                  alt="Swish QR code for Swish n Rip"
                  className="rounded-xl"
                />
              </div>
              <div className="border-violet-400/40 bg-violet-500/15 w-full rounded-2xl border-2 px-4 py-4 text-center shadow-[0_0_24px_hsla(270,90%,65%,0.18)]">
                <p className="text-violet-200 text-[11px] font-bold uppercase tracking-[0.2em]">
                  {SWISH_N_RIP.qrTitle}
                </p>
                <p className="text-foreground mt-2 text-base font-bold leading-snug sm:text-lg">
                  {SWISH_N_RIP.qrHint}
                </p>
                <p className="text-primary mt-3 font-mono text-xl font-black tracking-wide sm:text-2xl">
                  {SWISH_N_RIP.qrExample}
                </p>
              </div>
            </div>
          </aside>
        </div>

        <section className="mx-auto mt-14 max-w-6xl">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-foreground text-2xl font-extrabold tracking-tight sm:text-3xl">
                Tonight’s board
              </h2>
              <p className="text-muted-foreground mt-1 text-sm sm:text-base">
                Packs, boxes, and tonight’s extras. Swish the price and put the product number in the
                message.
              </p>
            </div>
            {isFetching ? <Spinner className="size-5" label="Refreshing board" /> : null}
          </div>

          {isLoading ? <BoardSkeleton /> : null}

          {isError ? (
            <div className="border-border flex flex-col items-center gap-4 rounded-2xl border px-6 py-16 text-center">
              <p className="text-lg font-semibold">Couldn’t load products</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void packsQuery.refetch();
                  void boxesQuery.refetch();
                  void bundlesQuery.refetch();
                }}
              >
                Try again
              </Button>
            </div>
          ) : null}

          {!isLoading && !isError && products.length === 0 ? (
            <div className="border-border rounded-2xl border px-6 py-16 text-center">
              <p className="text-lg font-semibold">Nothing in stock for tonight yet</p>
              <p className="text-muted-foreground mt-2 text-sm">Check back before the live starts.</p>
            </div>
          ) : null}

          {products.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {products.map((product) => (
                <BoardCard key={product.id} product={product} />
              ))}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
