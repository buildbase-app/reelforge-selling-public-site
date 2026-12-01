import { LEGAL_VERSIONS } from '@/content/legal-versions';

/**
 * In effect from 1 December 2026 (studio issue #703); the lawyer's review
 * (#791) may change it later (studio issues #565, #768).
 *
 * Every sentence a buyer ticks at checkout and at the free Personal claim
 * lives here and nowhere else, so the reviewed wording replaces these
 * strings with no code change.
 *
 * In `agreePaid` and `agreeFree`:
 * - `<commercial>…</commercial>`, `<personal>…</personal>`,
 *   `<licence>…</licence>`, `<terms>…</terms>` and `<refund>…</refund>`
 *   become links to /licence/commercial, /licence/personal, /licence,
 *   /terms and /refund;
 * - `{commercialVersion}`, `{personalVersion}`, `{licenceVersion}`,
 *   `{termsVersion}` and `{refundVersion}` become the documents' versions
 *   (src/content/legal-versions.ts).
 */
export const CONSENT_COPY = {
  /** The box above every paid Buy button. */
  agreePaid:
    'I agree to the <commercial>RenderWeld Commercial License</commercial> (version {commercialVersion}), the <terms>terms of service</terms> and the <refund>refund policy</refund>.',
  /** The box on the free Personal card. */
  agreeFree:
    'I agree to the <personal>Personal licence (PolyForm Noncommercial 1.0.0)</personal> and the <terms>terms of service</terms>.',
  /** The free Personal card's second box (#768). */
  noncommercial:
    "I'll use this key only for purposes the Personal licence allows (noncommercial use).",
} as const;

/** Where each tag in a consent sentence links. */
export const CONSENT_LINKS = {
  commercial: '/licence/commercial',
  personal: '/licence/personal',
  licence: '/licence',
  terms: '/terms',
  refund: '/refund',
} as const;

export type ConsentLink = keyof typeof CONSENT_LINKS;

/** A piece of a consent sentence: plain words, or words linking a document. */
export type ConsentPart =
  | { text: string; link?: undefined }
  | { text: string; link: ConsentLink; href: string };

const TAG = /<(commercial|personal|licence|terms|refund)>([\s\S]*?)<\/\1>/g;
const VERSION = /\{(commercial|personal|licence|terms|refund)Version\}/g;

/**
 * A consent sentence split into plain words and links, with each
 * `{…Version}` filled in. Tags it does not know stay as written, so a
 * mistyped tag shows up on the page instead of vanishing.
 */
export function consentParts(
  template: string,
  versions: Partial<Record<ConsentLink, string>> = LEGAL_VERSIONS
): ConsentPart[] {
  const filled = template.replace(
    VERSION,
    (whole, doc: ConsentLink) => versions[doc] ?? whole
  );
  const parts: ConsentPart[] = [];
  let at = 0;
  for (const match of filled.matchAll(TAG)) {
    const index = match.index ?? 0;
    if (index > at) parts.push({ text: filled.slice(at, index) });
    const link = match[1] as ConsentLink;
    parts.push({ text: match[2]!, link, href: CONSENT_LINKS[link] });
    at = index + match[0].length;
  }
  if (at < filled.length) parts.push({ text: filled.slice(at) });
  return parts;
}

/** The sentence as plain text, as a screen reader names the box. */
export function consentText(
  template: string,
  versions?: Partial<Record<ConsentLink, string>>
): string {
  return consentParts(template, versions)
    .map((p) => p.text)
    .join('');
}
