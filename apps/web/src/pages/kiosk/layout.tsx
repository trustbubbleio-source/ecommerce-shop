import { Outlet } from 'react-router-dom';

/** Full-viewport kiosk shell — no storefront chrome, cart, or auth. */
export function KioskLayout() {
  return (
    <div className="bg-background text-foreground flex h-dvh flex-col overflow-hidden">
      <Outlet />
    </div>
  );
}
