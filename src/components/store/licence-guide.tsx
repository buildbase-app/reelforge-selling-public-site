import { COMMERCIAL_USE, DEPLOYMENT_DEFINITION } from '@/content/legal-facts';
import { Link } from '@/i18n/link';
import { cn } from '@/lib/utils';

/**
 * "Which licence do I need?": the licensing table in plain words, with a link
 * to the licences page. Buyers run the published Docker image. RenderWeld is source-available (PolyForm Noncommercial 1.0.0
 * for noncommercial use, a paid Commercial licence for anything else).
 * English only for now (src/i18n/config.ts); kept together for translation.
 */
const ROWS: { want: string; need: string }[] = [
  {
    want: 'Run it for yourself as a hobby, or for study, research or testing with no commercial use planned',
    need: 'Nothing to pay. A free Personal licence key (PolyForm Noncommercial 1.0.0), claimed with a free RenderWeld account.',
  },
  {
    want: 'Make videos for anything that earns money: a monetised channel, client work, ads, a business, an agency, a product',
    need: 'A paid Commercial licence: one-time, per deployment, in the tier that fits.',
  },
  {
    want: 'Use it at a charity, school or university, public research body, public safety or health body, environmental protection body or government institution, however it is funded',
    need: 'Free under PolyForm Noncommercial (its "Noncommercial Organizations" section).',
  },
  {
    want: 'Resell, rebrand, redistribute, or offer RenderWeld (or a modified copy) as a product or hosted service to others',
    need: 'Not permitted under either licence. Ask us about a partner agreement.',
  },
  {
    want: 'Use the name "RenderWeld" or its logo for your own fork or product',
    need: 'Not permitted. Forks must be renamed (trademark policy).',
  },
];

export function LicenceGuide({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="licence-guide-title"
      className={cn('bg-card rounded-2xl border p-6 md:p-8', className)}
    >
      <h2
        id="licence-guide-title"
        className="text-2xl font-medium tracking-tight"
      >
        Which licence do I need?
      </h2>
      <p className="text-muted-foreground mt-2 text-sm">
        What you may do with RenderWeld depends on how you use it. Each
        deployment is activated with your RenderWeld licence key.{' '}
        {DEPLOYMENT_DEFINITION}
      </p>
      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th scope="col" className="py-2 pr-4 font-medium">
                You want to…
              </th>
              <th scope="col" className="py-2 font-medium">
                You need
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {ROWS.map((row) => (
              <tr key={row.want} className="align-top">
                <td className="py-3 pr-4">{row.want}</td>
                <td className="text-muted-foreground py-3">{row.need}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mt-4 text-xs">
        {COMMERCIAL_USE} Not sure?{' '}
        <Link
          href="/licence#what-counts-as-commercial-use"
          className="underline underline-offset-2"
        >
          See the examples
        </Link>{' '}
        or{' '}
        <Link href="/contact" className="underline underline-offset-2">
          ask us
        </Link>
        .
      </p>
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
        <Link
          href="/licence"
          className="text-primary underline-offset-2 hover:underline"
        >
          Licence summary
        </Link>
      </div>
    </section>
  );
}
