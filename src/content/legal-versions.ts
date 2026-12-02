/**
 * The version of each legal document a buyer agrees to (studio issue #565).
 * For the terms, the licence summary and the refund policy it is the
 * "Last updated" date, `YYYY-MM-DD`, which the legal pages show; change a
 * document's date here when its text changes. The two licences carry their
 * own version numbers: the RenderWeld Commercial License (`commercial`) and
 * the PolyForm Noncommercial License (`personal`). Checkout and the free
 * Personal claim record these with the order. Kept apart from the pages'
 * Markdown so the store's browser code can import it cheaply.
 */
// OWNER: when this legal draft is published, set each changed document's
// version to the day it goes live, so the accepted-terms records tell the
// checkout's text before and after it apart.
export const LEGAL_VERSIONS = {
  terms: '2026-12-01',
  licence: '2026-12-02',
  refund: '2026-12-01',
  commercial: '1.0',
  personal: '1.0.0',
} as const;

export type LegalDocument = keyof typeof LEGAL_VERSIONS;
