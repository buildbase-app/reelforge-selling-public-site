'use client';

import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { BusyLabel } from '@/components/feedback/spinner';
import { toast } from '@/components/feedback/toast-store';
import { Input, inputClassName } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  BILLING_LIMITS,
  EMPTY_BILLING,
  hasBillingDetails,
  parseBillingDetails,
  type BillingDetails,
} from '@/lib/store/billing-details';
import { setPendingBilling, usePendingBilling } from './order-billing';

/**
 * The optional company name, address and VAT ID on an invoice (studio issue
 * #568): typed on /pricing before checkout, or added and changed later on
 * the order page. Nothing here is required.
 */

function BillingFields({
  value,
  onChange,
}: {
  value: BillingDetails;
  onChange: (next: BillingDetails) => void;
}) {
  const id = useId();
  const set =
    (field: keyof BillingDetails) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange({ ...value, [field]: e.target.value });
  return (
    <div className="grid gap-3 text-sm">
      <div className="grid gap-1">
        <label htmlFor={`${id}-company`}>Company name</label>
        <Input
          id={`${id}-company`}
          autoComplete="organization"
          maxLength={BILLING_LIMITS.company}
          value={value.company}
          onChange={set('company')}
        />
      </div>
      <div className="grid gap-1">
        <label htmlFor={`${id}-address`}>Address</label>
        <textarea
          id={`${id}-address`}
          autoComplete="street-address"
          rows={3}
          maxLength={BILLING_LIMITS.address}
          value={value.address}
          onChange={set('address')}
          className={cn(inputClassName, 'py-2')}
        />
      </div>
      <div className="grid gap-1">
        <label htmlFor={`${id}-vat`}>VAT ID</label>
        <Input
          id={`${id}-vat`}
          maxLength={BILLING_LIMITS.vatId}
          value={value.vatId}
          onChange={set('vatId')}
        />
      </div>
    </div>
  );
}

/**
 * On /pricing, under the offers: closed by default. What is typed here is
 * attached to the order when a checkout starts (`attachPendingBilling`).
 */
export function CheckoutInvoiceDetails({ className }: { className?: string }) {
  const value = usePendingBilling();
  const parsed = parseBillingDetails(value);
  return (
    <details
      className={cn('bg-card rounded-xl border p-4 text-sm', className)}
      data-checkout-invoice-details
    >
      <summary className="cursor-pointer font-medium">
        Buying for a company? Add invoice details (optional)
      </summary>
      <p className="text-muted-foreground mt-2">
        Your company name, address and VAT ID go on the invoice for your order.
        You can also add or change them later on the order page.
      </p>
      <div className="mt-3">
        <BillingFields value={value} onChange={setPendingBilling} />
      </div>
      {!parsed.ok && (
        <p role="alert" className="text-destructive mt-2">
          {parsed.error}
        </p>
      )}
    </details>
  );
}

/** The saved details as the invoice shows them. */
export function InvoiceDetailsList({ details }: { details: BillingDetails }) {
  return (
    <dl
      className="grid gap-1 text-sm sm:grid-cols-[10rem_1fr]"
      data-testid="invoice-details"
    >
      {details.company && (
        <>
          <dt className="text-muted-foreground">Company</dt>
          <dd>{details.company}</dd>
        </>
      )}
      {details.address && (
        <>
          <dt className="text-muted-foreground">Address</dt>
          <dd className="whitespace-pre-line">{details.address}</dd>
        </>
      )}
      {details.vatId && (
        <>
          <dt className="text-muted-foreground">VAT ID</dt>
          <dd className="font-mono">{details.vatId}</dd>
        </>
      )}
    </dl>
  );
}

/**
 * On the order page: the buyer's company details for the invoice, with a
 * way to add or change them.
 */
export function OrderInvoiceDetails({
  details,
  loading,
  loadFailed = false,
  retry,
  save,
}: {
  details: BillingDetails | null;
  loading: boolean;
  /** The saved details couldn't be read: say so, with `retry`. */
  loadFailed?: boolean;
  retry?: () => void;
  save: (next: BillingDetails) => Promise<BillingDetails | null>;
}) {
  const [draft, setDraft] = useState<BillingDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (loading) return null;

  if (loadFailed && !draft) {
    return (
      <div
        role="alert"
        className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between print:hidden"
      >
        <p className="text-destructive">
          We couldn&apos;t load your invoice details.
        </p>
        {retry ? (
          <Button
            size="sm"
            variant="outline"
            className="shrink-0"
            onClick={retry}
          >
            Try again
          </Button>
        ) : null}
      </div>
    );
  }

  if (draft) {
    const submit = async (e: React.FormEvent) => {
      e.preventDefault();
      const parsed = parseBillingDetails(draft);
      if (!parsed.ok) {
        setError(parsed.error);
        return;
      }
      setSaving(true);
      try {
        await save(parsed.details);
        setDraft(null);
        setError(null);
        toast.success('Invoice details saved');
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Could not save the details.'
        );
      } finally {
        setSaving(false);
      }
    };
    return (
      <form onSubmit={submit} className="space-y-3" data-invoice-details-form>
        <h3 className="font-medium">Invoice details</h3>
        <BillingFields value={draft} onChange={setDraft} />
        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <Button
            type="submit"
            size="sm"
            className="relative"
            disabled={saving}
            aria-busy={saving || undefined}
          >
            <BusyLabel busy={saving}>Save</BusyLabel>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setDraft(null);
              setError(null);
            }}
          >
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  if (details && hasBillingDetails(details)) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-medium">Invoice details</h3>
          <Button
            size="sm"
            variant="ghost"
            className="print:hidden"
            onClick={() => setDraft(details)}
          >
            Edit
          </Button>
        </div>
        <InvoiceDetailsList details={details} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between print:hidden">
      <p className="text-muted-foreground">
        Buying for a company? Add your company name, address and VAT ID to the
        invoice.
      </p>
      <Button
        size="sm"
        variant="outline"
        className="shrink-0"
        onClick={() => setDraft(EMPTY_BILLING)}
      >
        Add invoice details
      </Button>
    </div>
  );
}
