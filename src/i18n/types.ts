// Type-safe translation keys
// When you add a new key in English, TypeScript will show errors for missing keys in other languages

export interface CommonMessages {
  nav: {
    home: string;
    dashboard: string;
    menu: string;
    /** The header's navigation, and the same links in the phone menu. */
    main: string;
    mainMenu: string;
    selectWorkspace: string;
    profile: string;
    workspace: string;
    licences: string;
    setup: string;
    affiliate: string;
    account: string;
  };
  buttons: {
    signIn: string;
    signOut: string;
    loading: string;
  };
  auth: {
    /** Shown when a sign-in neither redirects nor fails within 10 s. */
    signInFailed: string;
    contactSupport: string;
  };
  footer: {
    rights: string;
    productOf: string;
    tagline: string;
    sections: {
      product: string;
      resources: string;
      legal: string;
    };
    links: {
      pricing: string;
      docs: string;
      dashboard: string;
      help: string;
      contact: string;
      feedback: string;
      about: string;
      security: string;
      gallery: string;
      agents: string;
      blog: string;
      changelog: string;
      affiliate: string;
      licence: string;
      refund: string;
      privacy: string;
      terms: string;
      cookies: string;
      cookieSettings: string;
    };
  };
  language: {
    select: string;
  };
  accessibility: {
    skipToContent: string;
  };
  theme: {
    toggle: string;
    light: string;
    dark: string;
    system: string;
  };
  pages: {
    effective: string;
    lastUpdated: string;
    notYetInEffect: string;
    draft: string;
  };
  redirecting: string;
}

export interface HomeFeature {
  badge: string;
  title: string;
  description: string;
  tryLabel: string;
}

export interface HomeMessages {
  title: string;
  hero: {
    badge: string;
    heading: string;
    description: string;
    pricing: string;
    buy: string;
    free: string;
    faq: string;
    source: string;
    builtWith: string;
  };
  stats: {
    languages: { label: string; sublabel: string };
    tasks: { label: string; sublabel: string };
    groups: { label: string; sublabel: string };
    authCode: { label: string; sublabel: string };
  };
  cta: {
    heading: string;
    description: string;
  };
  meta: {
    title: string;
    description: string;
    tagline: string;
  };
}

export interface InvoicesMessages {
  orders: {
    title: string;
    description: string;
    loading: string;
    error: string;
    empty: string;
    pricing: string;
    view: string;
    loadMore: string;
    table: {
      date: string;
      item: string;
      total: string;
      status: string;
      receipt: string;
    };
  };
}

export interface PricingMessages {
  title: string;
  subtitle: string;
  subtitleFree: string;
  subtitleNoPrices: string;
  legal: string;
  meta: {
    title: string;
    description: string;
  };
}

export interface ErrorMessages {
  generic: {
    title: string;
    description: string;
    tryAgain: string;
    goHome: string;
  };
  notFound: {
    title: string;
    description: string;
    goBack: string;
  };
  blogNotFound: {
    title: string;
    description: string;
    browseAll: string;
  };
}

export interface BlogMessages {
  label: string;
  heading: string;
  description: string;
  noPosts: string;
  noPostsTag: string;
  noPostsCategory: string;
  noPostsAuthor: string;
  postsByAuthor: string;
  postsTaggedCount: string;
  postsInCategoryCount: string;
  readMore: string;
  read: string;
  allPosts: string;
  previous: string;
  next: string;
  pageOf: string;
  relatedPosts: string;
  share: string;
  rssLabel: string;
  shareAriaX: string;
  shareAriaLinkedin: string;
  shareAriaFacebook: string;
  shareAriaCopy: string;
  shareAriaCopied: string;
  search: {
    trigger: string;
    placeholder: string;
    searching: string;
    noResults: string;
    startTyping: string;
  };
  meta: {
    title: string;
    titlePage: string;
    description: string;
    tagTitle: string;
    tagDescription: string;
    categoryTitle: string;
    categoryDescription: string;
  };
}

export interface ChangelogMessages {
  label: string;
  heading: string;
  description: string;
  rssLabel: string;
  permalink: string;
  /** Shown when no release note is published (English only for now). */
  empty?: string;
  meta: {
    title: string;
    description: string;
  };
}

export interface HelpMessages {
  title: string;
  description: string;
  docs: {
    title: string;
    empty: string;
  };
  faq: {
    title: string;
  };
  testimonials: {
    title: string;
  };
}

// Combined messages type
export interface Messages {
  common: CommonMessages;
  home: HomeMessages;
  invoices: InvoicesMessages;
  pricing: PricingMessages;
  errors: ErrorMessages;
  blog: BlogMessages;
  changelog: ChangelogMessages;
  help: HelpMessages;
}

// For next-intl type inference
declare module 'next-intl' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface IntlMessages extends Messages {}
}

type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

/**
 * Message files for languages that are not served (see `locales` in
 * ./config.ts). They may lag behind English; a key missing here falls back
 * to nothing, so fill every key from en.ts before serving the language.
 */
export type DraftMessages = DeepPartial<Messages>;
