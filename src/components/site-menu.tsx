'use client';

import { useRef, useState } from 'react';
import { buttonClass } from '@/components/ui/button-classes';

/**
 * The header's menu below `lg` (studio issue #215): a native popover, so
 * the browser opens it, closes it on Escape or a press outside, and puts
 * its links next in the tab order. The only script is the click handler
 * that closes it when a link inside is followed: the header stays mounted
 * across client-side navigation, so the menu would otherwise stay open.
 * The button says whether the menu is open (`aria-expanded`, kept in step
 * with the popover's `toggle` event, however it opened or closed) and
 * which element it opens (`aria-controls`; studio #284). Escape closes it
 * and the browser returns focus to the button. It scrolls on its own when
 * it is taller than the screen below the header, as on a landscape phone
 * (studio issue #732). On open, focus moves to its first link; the panel
 * itself has no name (a plain element can't carry one), its <nav> does
 * (studio issue #751).
 * `icon` and `children` come from the server.
 */
export function SiteMenu({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        popoverTarget="site-menu"
        aria-label={label}
        aria-expanded={open}
        aria-controls="site-menu"
        className={`${buttonClass('ghost', 'icon')} lg:hidden`}
      >
        {icon}
      </button>
      <div
        id="site-menu"
        ref={panel}
        popover="auto"
        className="bg-background text-foreground top-(--header-h) right-0 bottom-auto left-0 m-0 h-auto max-h-[calc(100dvh-var(--header-h))] w-full max-w-none overflow-y-auto overscroll-contain border-0 border-b p-0 shadow-sm lg:hidden"
        onToggle={(event) => {
          const opened = event.newState === 'open';
          setOpen(opened);
          if (opened)
            panel.current
              ?.querySelector<HTMLElement>('a[href], button')
              ?.focus();
        }}
        onClick={(event) => {
          if ((event.target as Element).closest('a'))
            panel.current?.hidePopover();
        }}
      >
        {children}
      </div>
    </>
  );
}
