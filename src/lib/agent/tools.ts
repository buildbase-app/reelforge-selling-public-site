import 'server-only';
import { defineMcpResource } from '@buildbase/sdk/mcp';
import { buildLlmsFullTxt } from './content';

/**
 * The store's MCP surface. An agent signed in as a customer can read their
 * account (orders and profile) through the built-in BuildBase tools, which
 * `createAgentStack` adds in read-only mode. This file adds a guide resource;
 * there are no write tools and no prompts. The old workspace summary prompt
 * (plan, seats, subscription) is gone: a RenderWeld buyer has orders and
 * licences, not a plan (studio issue #699).
 */

export const SCOPES = [
  {
    name: 'account:read',
    description: 'Read your RenderWeld orders and profile',
  },
] as const;

export const storeTools = [] as const;

export const storeResources = [
  defineMcpResource({
    uri: 'renderweld://guide',
    name: 'renderweld-guide',
    title: 'RenderWeld store - what this site is and how to use it',
    description: 'The same content served at /llms-full.txt.',
    mimeType: 'text/markdown',
    read: () => buildLlmsFullTxt(),
  }),
];

export const storePrompts = [] as const;
