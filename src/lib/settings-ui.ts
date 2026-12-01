import type { SDKUIConfig } from '@buildbase/sdk/react';

/**
 * What the BuildBase settings dialog (opened from the profile button at the
 * bottom of the sidebar) shows. The store sells one-time licences to one
 * buyer: it has no agent connections, metered usage, credits or feature
 * flags, so those screens are hidden. Hiding a section also stops deep links
 * and `openWorkspaceSettings()` from opening it. Platform permissions still
 * apply to every screen that stays.
 */
export const SETTINGS_UI: SDKUIConfig = {
  settings: {
    sections: {
      'connected-agents': false,
      usage: false,
      credits: false,
      features: false,
    },
  },
};
