import {
  Button,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  cn,
} from '@akknerds/ui';
import { ChevronDown, Menu } from 'lucide-react';
import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { MAIN_NAV, type NavLink as SiteNavLink } from '../../config/site';
import { usePrefetchShopHref } from '../../hooks/use-products';
import { Brand } from '../common/brand';

function pathItemActive(to: string, pathname: string): boolean {
  return pathname === to || pathname.startsWith(`${to}/`);
}

function menuActive(items: SiteNavLink[], pathname: string): boolean {
  return items.some((link) => pathItemActive(link.to, pathname));
}

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
  const location = useLocation();
  const prefetchShopHref = usePrefetchShopHref();

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setOpenMenus({});
  };

  const toggleMenu = (id: string) => {
    setOpenMenus((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="flex w-72 flex-col gap-0 overflow-hidden p-0">
        <SheetHeader className="shrink-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Brand />
        </SheetHeader>
        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain p-3">
          {MAIN_NAV.map((entry, index) => {
            // Shop + seasonal links first; divider before Services / Socials / Contact.
            const divider = index === 3 ? <div className="border-border my-2 border-t" /> : null;

            if (entry.kind === 'link') {
              return (
                <div key={entry.to} className="flex flex-col gap-1">
                  {divider}
                  <NavLink
                    to={entry.to}
                    onClick={() => setOpen(false)}
                    onPointerEnter={
                      entry.to === '/shop' ? () => prefetchShopHref('/shop') : undefined
                    }
                    onFocus={entry.to === '/shop' ? () => prefetchShopHref('/shop') : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex w-full items-center rounded-lg px-3 py-3 text-left text-base font-medium transition-colors',
                        entry.highlight === 'festive'
                          ? cn(
                              'font-semibold text-red-300 hover:bg-red-500/10 hover:text-amber-200',
                              '[text-shadow:0_0_10px_hsla(0,80%,55%,0.35)]',
                              isActive &&
                                'bg-red-500/15 text-amber-200 [text-shadow:0_0_14px_hsla(40,90%,55%,0.5)]',
                            )
                          : entry.highlight
                            ? cn(
                                'font-semibold text-violet-300 hover:bg-violet-500/10 hover:text-fuchsia-300',
                                '[text-shadow:0_0_10px_hsla(270,90%,70%,0.4)]',
                                isActive &&
                                  'bg-violet-500/15 text-fuchsia-300 [text-shadow:0_0_14px_hsla(290,90%,70%,0.55)]',
                              )
                            : isActive
                              ? 'bg-primary/15 text-primary'
                              : 'text-foreground hover:bg-secondary',
                      )
                    }
                  >
                    {entry.label}
                  </NavLink>
                </div>
              );
            }

            const expanded = Boolean(openMenus[entry.id]);
            const active = menuActive(entry.items, location.pathname);
            const panelId = `mobile-${entry.id}-nav`;

            return (
              <div key={entry.id} className="flex flex-col gap-1">
                {divider}
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => toggleMenu(entry.id)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-base font-medium transition-colors',
                    active || expanded
                      ? 'bg-primary/15 text-primary'
                      : 'text-foreground hover:bg-secondary',
                  )}
                >
                  {entry.label}
                  <ChevronDown
                    className={cn(
                      'size-4 shrink-0 opacity-70 transition-transform',
                      expanded && 'rotate-180',
                    )}
                    aria-hidden
                  />
                </button>
                {expanded && (
                  <div id={panelId} className="flex flex-col gap-1 pb-1 pl-2">
                    {entry.items.map((link) => {
                      const itemActive = pathItemActive(link.to, location.pathname);
                      return (
                        <NavLink
                          key={link.to}
                          to={link.to}
                          onClick={() => setOpen(false)}
                          className={cn(
                            'flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors',
                            itemActive
                              ? 'bg-primary/15 text-primary'
                              : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                          )}
                        >
                          {link.label}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
