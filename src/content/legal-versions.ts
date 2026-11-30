/**
 * The version of each legal document a buyer agrees to (studio issue #565):
 * its "Last updated" date, `YYYY-MM-DD`. The legal pages show these dates,
 * and checkout and the free Personal claim record them with the order, so
 * change a document's date here when its text changes. Kept apart from the
 * pages' Markdown so the store's browser code can import it cheaply.
 */
// OWNER: when this legal draft is published, set each changed document's
// version to the day it goes live, so the accepted-terms records tell the
// checkout's text before and after it apart.
export const LEGAL_VERSIONS = {
  terms: '2026-11-30',
  licence: '2026-11-30',
  refund: '2026-11-30',
} as const;

export type LegalDocument = keyof typeof LEGAL_VERSIONS;
