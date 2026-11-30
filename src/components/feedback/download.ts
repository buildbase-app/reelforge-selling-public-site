import { downloadPdf } from '@/lib/pdf/simple-pdf';
import { toast } from './toast-store';

/**
 * Makes a PDF in the browser and saves it, then says so in a toast, or
 * says it failed (issue #133): a download that starts quietly, or not at
 * all, otherwise looks the same as a button that did nothing. `what` names
 * the file ("Invoice", "Licence certificate").
 */
export function savePdf(
  make: () => Uint8Array,
  filename: string,
  what: string
) {
  try {
    downloadPdf(make(), filename);
    toast.success(`${what} downloaded`);
  } catch {
    toast.error(`${what} didn't download. Try again, or print the page.`, {
      action: {
        label: 'Try again',
        onClick: () => savePdf(make, filename, what),
      },
    });
  }
}
