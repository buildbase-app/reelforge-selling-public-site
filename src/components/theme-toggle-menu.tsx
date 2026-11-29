'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';

import { ThemeToggleButton, type ThemeToggleLabels } from './theme-toggle';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/**
 * The theme menu (Radix). Loaded by `ThemeToggle` on the first press, so
 * Radix's dropdown stays out of the public pages' first load (studio issue
 * #79); `defaultOpen` opens it on that same press. The words come from
 * the server: the public pages have no intl provider. The choices are a
 * radio group with the current one checked (studio issue #750).
 */
export default function ThemeToggleMenu({
  defaultOpen = false,
  labels,
}: {
  defaultOpen?: boolean;
  labels: ThemeToggleLabels;
}) {
  const { theme = 'system', setTheme } = useTheme();

  return (
    <DropdownMenu defaultOpen={defaultOpen}>
      <DropdownMenuTrigger asChild>
        <ThemeToggleButton label={labels.toggle} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          aria-label={labels.toggle}
          value={theme}
          onValueChange={setTheme}
        >
          <DropdownMenuRadioItem value="light">
            {labels.light}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            {labels.dark}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            {labels.system}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
