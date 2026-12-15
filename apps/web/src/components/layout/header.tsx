import { cn } from '@akknerds/ui';
import { NavLink } from 'react-router-dom';
import { MAIN_NAV } from '../../config/site';
import { usePrefetchShopHref } from '../../hooks/use-products';
import { Brand } from '../common/brand';
import { CartDrawer } from './cart-drawer';
import { MobileNav } from './mobile-nav';
import { NavDropdown } from './nav-dropdown';
import { NotificationBell } from './notification-bell';
import { SearchDialog } from './search-dialog';
import { UserMenu } from './user-menu';

function menuPathActive(items: { to: string }[], pathname: string): boolean {
  return items.some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));
}

function navLinkClass(isActive: boolean, highlight: boolean | 'festive' = false): string {
  if (highlight === 'festive') {
    return cn(
      'rounded-lg px-3 py-2 text-sm font-semibold transition-[color,text-shadow]',
      'text-red-300 hover:text-amber-200',
      '[text-shadow:0_0_10px_hsla(0,80%,55%,0.4)] hover:[text-shadow:0_0_14px_hsla(40,90%,55%,0.5)]',
      isActive && 'text-amber-200 [text-shadow:0_0_16px_hsla(40,90%,55%,0.6)]',
    );
  }
  if (highlight) {
    return cn(
      'rounded-lg px-3 py-2 text-sm font-semibold transition-[color,text-shadow]',
      'text-violet-300 hover:text-fuchsia-300',
      '[text-shadow:0_0_10px_hsla(270,90%,70%,0.45)] hover:[text-shadow:0_0_14px_hsla(290,90%,70%,0.55)]',
      isActive && 'text-fuchsia-300 [text-shadow:0_0_16px_hsla(290,90%,70%,0.65)]',
    );
  }
  return cn(
    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
  );
}

export function Header() {
  const prefetchShopHref = usePrefetchShopHref();

  return (
    <header className="border-border/80 bg-background/80 sticky top-0 z-40 border-b backdrop-blur-lg">
      <div className="container flex h-16 items-center gap-2">
        <MobileNav />
        <Brand className="mr-2" />

        <nav className="hidden items-center gap-1 md:flex">
          {MAIN_NAV.map((entry) => {
            if (entry.kind === 'link') {
              return (
                <NavLink
                  key={entry.to}
                  to={entry.to}
                  onPointerEnter={
                    entry.to === '/shop' ? () => prefetchShopHref('/shop') : undefined
                  }
                  onFocus={entry.to === '/shop' ? () => prefetchShopHref('/shop') : undefined}
                  className={({ isActive }) => navLinkClass(isActive, entry.highlight)}
                >
                  {entry.label}
                </NavLink>
              );
            }

            return (
              <NavDropdown
                key={entry.id}
                label={entry.label}
                items={entry.items}
                isMenuActive={(pathname) => menuPathActive(entry.items, pathname)}
              />
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <NotificationBell />
          <SearchDialog />
          <UserMenu />
          <CartDrawer />
        </div>
      </div>
    </header>
  );
}
