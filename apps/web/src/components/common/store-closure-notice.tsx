import { Alert } from '@akknerds/ui';
import { Facebook, HeartCrack, Instagram } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SITE } from '../../config/site';
import { STORE_CLOSURE, isStoreClosedUntilFurtherNotice } from '../../config/store-closure';

type StoreClosureNoticeProps = {
  /** Compact copy for the home page. Full copy is used on Holiday Hours. */
  compact?: boolean;
};

const SOCIAL_UPDATES = [
  {
    label: 'Instagram',
    href: SITE.social.instagram,
    icon: Instagram,
  },
  {
    label: 'Facebook',
    href: SITE.social.facebook,
    icon: Facebook,
  },
] as const;

/** Customer-facing notice while the physical store is closed after the break-in. */
export function StoreClosureNotice({ compact = false }: StoreClosureNoticeProps) {
  if (!isStoreClosedUntilFurtherNotice()) return null;

  return (
    <Alert
      variant="destructive"
      icon={<HeartCrack aria-hidden />}
      className="items-start"
      role="status"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.16em]">{STORE_CLOSURE.eyebrow}</p>
      <p className="mt-1 text-base font-semibold leading-snug">{STORE_CLOSURE.title}</p>
      <p className="text-muted-foreground mt-2 leading-relaxed">{STORE_CLOSURE.summary}</p>
      <p className="text-muted-foreground mt-2 leading-relaxed">{STORE_CLOSURE.reopenAim}</p>
      {compact ? null : (
        <p className="text-muted-foreground mt-2 leading-relaxed">{STORE_CLOSURE.onlineNote}</p>
      )}
      <p className="text-muted-foreground mt-3 leading-relaxed">{STORE_CLOSURE.socialsPrompt}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {SOCIAL_UPDATES.map(({ label, href, icon: Icon }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="border-border/80 bg-background/40 text-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold hover:underline"
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </a>
        ))}
      </div>
      {compact ? (
        <p className="mt-3">
          <Link to="/christmas" className="text-foreground font-semibold hover:underline">
            See updated holiday hours
          </Link>
        </p>
      ) : null}
    </Alert>
  );
}
