import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CheckoutInvoiceDetails,
  OrderInvoiceDetails,
} from '@/components/store/invoice-details';
import {
  attachPendingBilling,
  getPendingBilling,
  setPendingBilling,
} from '@/components/store/order-billing';
import { EMPTY_BILLING } from '@/lib/store/billing-details';

/**
 * Checkout and the order page take an optional company name, address and
 * VAT ID for the invoice (studio issue #568).
 */

afterEach(() => {
  setPendingBilling(EMPTY_BILLING);
  vi.unstubAllGlobals();
});

describe('on /pricing', () => {
  it('offers the optional fields, closed by default, and keeps what is typed', () => {
    render(<CheckoutInvoiceDetails />);
    const box = document.querySelector('[data-checkout-invoice-details]');
    expect(box).not.toHaveAttribute('open');
    expect(
      screen.getByText('Buying for a company? Add invoice details (optional)')
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Company name'), {
      target: { value: 'Studio Ltd' },
    });
    fireEvent.change(screen.getByLabelText('VAT ID'), {
      target: { value: 'DE123456789' },
    });
    expect(getPendingBilling()).toEqual({
      company: 'Studio Ltd',
      address: '',
      vatId: 'DE123456789',
    });
  });

  it('says what is wrong with a VAT ID it cannot take', () => {
    render(<CheckoutInvoiceDetails />);
    fireEvent.change(screen.getByLabelText('VAT ID'), {
      target: { value: 'DE#1' },
    });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'VAT ID can have only letters, digits, spaces, dots and hyphens.'
    );
  });

  it('attaches the typed details to the order a checkout starts', () => {
    const fetchMock = vi.fn(async () => new Response('{"details":null}'));
    vi.stubGlobal('fetch', fetchMock);
    attachPendingBilling('order_1');
    expect(fetchMock).not.toHaveBeenCalled();

    setPendingBilling({ ...EMPTY_BILLING, company: 'Studio Ltd' });
    attachPendingBilling('order_1');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/orders/order_1/billing',
      expect.objectContaining({ method: 'PUT', keepalive: true })
    );
  });
});

describe('on the order page', () => {
  it('offers to add details, and saves them', async () => {
    const save = vi.fn(async (d) => d);
    render(<OrderInvoiceDetails details={null} loading={false} save={save} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Add invoice details' })
    );
    fireEvent.change(screen.getByLabelText('Company name'), {
      target: { value: ' Studio Ltd ' },
    });
    fireEvent.change(screen.getByLabelText('Address'), {
      target: { value: '1 Main St\n10115 Berlin' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });
    expect(save).toHaveBeenCalledWith({
      company: 'Studio Ltd',
      address: '1 Main St\n10115 Berlin',
      vatId: '',
    });
  });

  it('shows saved details with a way to change them', () => {
    render(
      <OrderInvoiceDetails
        details={{ company: 'Studio Ltd', address: '', vatId: 'DE123' }}
        loading={false}
        save={vi.fn()}
      />
    );
    const list = screen.getByTestId('invoice-details');
    expect(list).toHaveTextContent('CompanyStudio Ltd');
    expect(list).toHaveTextContent('VAT IDDE123');
    expect(list).not.toHaveTextContent('Address');
    expect(screen.getByRole('button', { name: 'Edit' })).toBeVisible();
  });

  it('does not save a VAT ID it cannot take', async () => {
    const save = vi.fn();
    render(<OrderInvoiceDetails details={null} loading={false} save={save} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Add invoice details' })
    );
    fireEvent.change(screen.getByLabelText('VAT ID'), {
      target: { value: 'DE<1>' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeVisible();
  });
});
