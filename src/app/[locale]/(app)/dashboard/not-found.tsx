import type { Metadata } from 'next';
import { Link } from '@/i18n/link';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: false },
};

/** A wrong /dashboard address, inside the dashboard's sidebar and header (studio issue #764). */
export default function DashboardNotFound() {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <p className="text-muted-foreground font-mono text-sm tabular-nums">
        404
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        Page not found
      </h1>
      <p className="text-muted-foreground mt-2">
        This page isn&apos;t part of your account. Your licence keys and orders
        are under Licences.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <Button asChild>
          <Link href="/dashboard/licences">Go to Licences</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard/setup">Set up RenderWeld</Link>
        </Button>
      </div>
    </div>
  );
}
