import { Alert } from '@akknerds/ui';
import { HeartCrack } from 'lucide-react';
import { Link } from 'react-router-dom';
import { STORE_CLOSURE, isStoreClosedUntilFurtherNotice } from '../../config/store-closure';

type StoreClosureNoticeProps = {
  /** Compact copy for the home page. Full copy is used on Holiday Hours. */
  compact?: boolean;
};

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
      {compact ? (
        <p className="mt-3">
          <Link to="/christmas" className="text-foreground font-semibold hover:underline">
            See updated holiday hours
          </Link>
        </p>
      ) : (
        <p className="text-muted-foreground mt-2 leading-relaxed">{STORE_CLOSURE.onlineNote}</p>
      )}
    </Alert>
  );
}
