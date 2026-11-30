import { notFound } from 'next/navigation';

/**
 * A /dashboard address no page matches: the dashboard's own 404
 * (`../not-found.tsx`), inside its sidebar and header, instead of Next's
 * bare page (studio issue #764).
 */
export default function DashboardCatchAll() {
  notFound();
}
