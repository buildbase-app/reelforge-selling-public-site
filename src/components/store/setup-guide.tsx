'use client';

import '@/lib/zod-jitless';
import { Loader2, Wrench } from 'lucide-react';
import { useHoldings } from '@buildbase/sdk/react';
import type { HoldingView } from '@buildbase/sdk';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/routing';
import { CopyButton } from '@/components/product/copy-button';
import { SupportContact } from '@/components/support-contact';
import { RENDERWELD_IMAGE } from '@/config/image';

/** The install guide's first page, in BuildBase Docs (as on the order page). */
export const QUICK_START_HREF = '/docs/start/quick-start';

/** Step 2: the install files come from the published image itself. */
export const INSTALL_COMMANDS = [
  'mkdir renderweld && cd renderweld',
  `docker run --rm ${RENDERWELD_IMAGE.name}:${RENDERWELD_IMAGE.tag} renderweld init | tar -x`,
  'cp .env.example .env',
  'echo "RENDERWELD_SECRET_KEY=$(openssl rand -base64 32)" >> .env',
] as const;

/** Shown in the settings line until the person has a key. */
export const KEY_PLACEHOLDER = 'your-licence-key';

/** The first key the person can use now, or null. */
export function firstUsableKey(holdings: HoldingView[]): string | null {
  for (const h of holdings) {
    if (h.kind !== 'license_key' || h.state !== 'available') continue;
    const key = h.content?.keys?.[0]?.key;
    if (key) return key;
  }
  return null;
}

/** The line that goes in RenderWeld's `.env` file. */
export function licenceEnvLine(key: string | null): string {
  return `RENDERWELD_LICENCE_KEY=${key ?? KEY_PLACEHOLDER}`;
}

function Command({ text }: { text: string }) {
  return (
    <div className="bg-muted mt-2 flex items-start justify-between gap-3 rounded-lg border px-3 py-2">
      <code className="min-w-0 font-mono text-xs break-all">{text}</code>
      <CopyButton text={text} ariaLabel={`Copy: ${text}`} />
    </div>
  );
}

/**
 * How to put a licence key to work: the Quick start's steps in short, with
 * the person's own key already in the settings line. The full guide is the
 * Quick start in the docs. English only for now (src/i18n/config.ts).
 */
export function SetupGuide() {
  const { holdings, loading } = useHoldings({ limit: 50 });
  const key = firstUsableKey(holdings);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-medium tracking-tight">
          <Wrench className="h-7 w-7" aria-hidden /> Set up RenderWeld
        </h1>
        <p className="text-muted-foreground">
          RenderWeld runs on your own computer or server with Docker. Your
          licence key turns it on.
        </p>
      </div>

      {loading ? (
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading…
        </p>
      ) : key ? null : (
        <div className="bg-muted/40 rounded-xl border p-6" data-no-key>
          <p className="font-medium">You don&apos;t have a key yet</p>
          <p className="text-muted-foreground mt-1 text-sm">
            The Personal key is free for noncommercial use. Business and client
            work needs a Commercial licence.
          </p>
          <Button className="mt-4" asChild>
            <Link href="/pricing">Get a key</Link>
          </Button>
        </div>
      )}

      <ol className="space-y-6 text-sm">
        <li>
          <h2 className="text-base font-medium">1. Install Docker</h2>
          <p className="text-muted-foreground mt-1">
            On a Mac or Windows, install Docker Desktop and open it once. On
            Linux, install Docker Engine with the Compose plugin. This should
            print a version number:
          </p>
          <Command text="docker compose version" />
        </li>
        <li>
          <h2 className="text-base font-medium">2. Get RenderWeld</h2>
          <p className="text-muted-foreground mt-1">
            RenderWeld is one Docker image. In a new folder, take its setup
            files from the image and make your <code>.env</code> settings file
            with a secret key (keep a copy of it). The{' '}
            <Link href={QUICK_START_HREF} className="underline">
              Quick start
            </Link>{' '}
            explains each step.
          </p>
          {INSTALL_COMMANDS.map((c) => (
            <Command key={c} text={c} />
          ))}
        </li>
        <li>
          <h2 className="text-base font-medium">3. Add your licence key</h2>
          <p className="text-muted-foreground mt-1">
            {key
              ? 'Put this line in your .env file. It holds your key.'
              : 'Put this line in your .env file, with your key in place of the placeholder.'}{' '}
            All your keys are on{' '}
            <Link href="/dashboard/licences" className="underline">
              Licences
            </Link>
            .
          </p>
          <Command text={licenceEnvLine(key)} />
        </li>
        <li>
          <h2 className="text-base font-medium">4. Start RenderWeld</h2>
          <Command text="docker compose up -d" />
        </li>
        <li>
          <h2 className="text-base font-medium">5. Check your licence</h2>
          <p className="text-muted-foreground mt-1">
            It should say <code>valid</code>.
          </p>
          <Command text="docker compose exec renderweld renderweld licence status" />
        </li>
        <li>
          <h2 className="text-base font-medium">
            6. Connect your AI assistant
          </h2>
          <p className="text-muted-foreground mt-1">
            Make a key for your assistant, then connect Claude Code as the{' '}
            <Link href={QUICK_START_HREF} className="underline">
              Quick start
            </Link>{' '}
            shows. Codex, Cursor and other MCP clients use the same key; we have
            not tested them yet.
          </p>
          <Command text="docker compose exec renderweld renderweld keys create --name claude --scopes read,write,render" />
        </li>
      </ol>

      <p className="text-muted-foreground text-sm">
        Replacing this deployment with a new one (a fresh database)? Run{' '}
        <code>
          docker compose exec renderweld renderweld licence deactivate
        </code>{' '}
        on the old one first. Moving the same database to another server keeps
        its activation. Stuck? <SupportContact />
      </p>
    </div>
  );
}
