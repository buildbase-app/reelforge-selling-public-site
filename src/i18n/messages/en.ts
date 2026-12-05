import type { Messages } from '../types';

const messages: Messages = {
  common: {
    nav: {
      home: 'Home',
      dashboard: 'Dashboard',
      menu: 'Menu',
      main: 'Main',
      mainMenu: 'Main menu',
      selectWorkspace: 'Select workspace',
      profile: 'Profile',
      workspace: 'Workspace',
      licences: 'Your licences',
      setup: 'Set up RenderWeld',
      affiliate: 'Affiliate program',
      account: 'Account',
    },
    buttons: {
      signIn: 'Sign in',
      signOut: 'Sign out',
      loading: 'Loading...',
    },
    auth: {
      signInFailed: "Sign-in didn't start. Try again, or",
      contactSupport: 'contact support',
    },
    footer: {
      rights: 'All rights reserved',
      productOf: '{product} is a product of {company}',
      tagline:
        'Your AI agent plans the video. RenderWeld renders it on your own server. Free for personal use; pay once for commercial use.',
      sections: {
        product: 'Product',
        resources: 'Resources',
        legal: 'Legal',
      },
      links: {
        pricing: 'Pricing',
        docs: 'Docs',
        dashboard: 'Dashboard',
        help: 'Help',
        contact: 'Contact',
        feedback: 'Feedback',
        about: 'About',
        security: 'Security',
        gallery: 'Gallery',
        agents: 'Connect your agent',
        blog: 'Blog',
        changelog: 'Changelog',
        affiliate: 'Affiliate program',
        licence: 'Licence terms',
        refund: 'Refund policy',
        privacy: 'Privacy policy',
        terms: 'Terms of service',
        cookies: 'Cookie policy',
        cookieSettings: 'Cookie settings',
      },
    },
    language: {
      select: 'Select Language',
    },
    accessibility: {
      skipToContent: 'Skip to content',
    },
    theme: {
      toggle: 'Toggle theme',
      light: 'Light',
      dark: 'Dark',
      system: 'System',
    },
    pages: {
      effective: 'Effective',
      lastUpdated: 'Last updated',
      notYetInEffect:
        'Not yet in effect: this draft takes effect on the date shown here once it is published.',
      draft: 'Draft – pending review',
    },
    redirecting: 'Redirecting...',
  },
  home: {
    title: 'RenderWeld',
    hero: {
      badge: 'Open code · self-hosted',
      heading:
        'Agents write the manifest. <highlight>RenderWeld</highlight> renders the video.',
      description:
        'A source-available video renderer you self-host: all of its code is open to read on GitHub. Free for personal use; one-time Commercial licence. Your AI agent drives it over REST and MCP (any MCP client; tested with Claude Code): it writes every scene and its timing, and RenderWeld renders them with Motion Canvas, HTML and HyperFrames (and Remotion, an optional add-on with your own Remotion licence) at the size and frame rate you ask for.',
      pricing: 'See pricing',
      buy: 'Buy RenderWeld',
      free: 'Get the free Personal licence',
      faq: 'Read the FAQ',
      source: 'Read the code on GitHub',
      builtWith: 'Inside',
    },
    stats: {
      languages: {
        label: 'Languages',
        sublabel: 'switch with the header toggle',
      },
      tasks: {
        label: 'Rendering engines',
        sublabel: 'Motion Canvas, HTML, HyperFrames, and Remotion as an add-on',
      },
      groups: {
        label: 'Output',
        sublabel: 'Up to 4K: MP4, ProRes, WebM, GIF, PNG or audio',
      },
      authCode: {
        label: 'Hosted render service',
        sublabel: 'you run it yourself',
      },
    },
    cta: {
      heading: 'Ready to render?',
      description:
        'Get the free Personal licence, or buy a Commercial licence. The source and setup guide are on GitHub, for your own computer or cloud server.',
    },
    meta: {
      title: 'RenderWeld: self-hosted video rendering your AI agent drives',
      description:
        "RenderWeld turns your AI agent's plan into finished video on your own server. Up to 4K, 23.976 to 60 fps, MP4 to ProRes. Free for personal use.",
      tagline: 'Agents write the manifest. RenderWeld renders the video.',
    },
  },
  invoices: {
    orders: {
      title: 'Orders',
      description:
        'One-time purchases and free licences. Each order page is its receipt and shows your licence key.',
      loading: 'Loading your orders…',
      error: 'Your orders could not be loaded. Reload the page to try again.',
      empty:
        'No orders yet. When you buy or claim a RenderWeld licence, it appears here with its receipt.',
      pricing: 'See pricing',
      view: 'View receipt',
      loadMore: 'Load more',
      table: {
        date: 'Date',
        item: 'Licence',
        total: 'Total',
        status: 'Status',
        receipt: 'Receipt',
      },
    },
  },
  pricing: {
    title: 'Pricing',
    subtitle:
      'Free for personal projects. Pay once for commercial use: no subscription and no per-video fees. Your licence key unlocks RenderWeld on your own computer or server.',
    subtitleFree:
      'Free for personal use: claim the Personal licence below. The one-time Commercial licence, for anything that earns money, goes on sale soon.',
    subtitleNoPrices:
      'Free for personal use, and a one-time Commercial licence for anything that earns money.',
    legal:
      'Claiming or buying a key means you accept the <licence>licence that applies</licence> and the <terms>terms of service</terms>. See the <refund>refund policy</refund>.',
    meta: {
      title: 'Pricing',
      description:
        'RenderWeld is free for personal use. Commercial use needs a one-time licence. See what each licence includes.',
    },
  },
  errors: {
    generic: {
      title: 'Something went wrong',
      description: 'Try again, or contact us if it keeps happening.',
      tryAgain: 'Try again',
      goHome: 'Go to homepage',
    },
    notFound: {
      title: 'Page not found',
      description:
        "Sorry, we couldn't find the page you're looking for. It may have been moved or deleted.",
      goBack: 'Go back',
    },
    blogNotFound: {
      title: 'Post not found',
      description: "This post doesn't exist or has moved.",
      browseAll: 'Browse all posts',
    },
  },
  blog: {
    label: 'Blog',
    heading: 'Blog',
    description: 'Guides and news about RenderWeld.',
    noPosts: 'The first posts are on their way.',
    noPostsTag: 'No posts with this tag yet.',
    noPostsCategory: 'No posts in this category yet.',
    noPostsAuthor: 'No posts by this author yet.',
    postsByAuthor: 'Posts by {name}',
    postsTaggedCount:
      '{count, plural, one {# post tagged with "{tag}"} other {# posts tagged with "{tag}"}}',
    postsInCategoryCount:
      '{count, plural, one {# post in this category} other {# posts in this category}}',
    readMore: 'Read more',
    read: 'Read',
    allPosts: '← All posts',
    previous: 'Previous',
    next: 'Next',
    pageOf: 'Page {page} of {total}',
    relatedPosts: 'Related posts',
    share: 'Share',
    rssLabel: 'RSS',
    shareAriaX: 'Share on X / Twitter',
    shareAriaLinkedin: 'Share on LinkedIn',
    shareAriaFacebook: 'Share on Facebook',
    shareAriaCopy: 'Copy link',
    shareAriaCopied: 'Link copied!',
    search: {
      trigger: 'Search posts...',
      placeholder: 'Search blog posts...',
      searching: 'Searching...',
      noResults: 'No results for "{query}"',
      startTyping: 'Start typing to search...',
    },
    meta: {
      title: 'Blog',
      titlePage: 'Blog, page {page}',
      description:
        'News and how-to guides for RenderWeld, the self-hosted video renderer your AI agent drives.',
      tagTitle: 'Posts tagged "{tag}"',
      tagDescription: 'All blog posts tagged with "{tag}".',
      categoryTitle: '{category}: Blog',
      categoryDescription: 'Blog posts in the "{category}" category.',
    },
  },
  changelog: {
    label: 'Changelog',
    heading: 'Changelog',
    description: "What's new in RenderWeld.",
    rssLabel: 'RSS',
    permalink: 'Read the full note',
    empty: 'No release notes yet.',
    meta: {
      title: 'Changelog',
      description: "What's new in RenderWeld.",
    },
  },
  help: {
    title: 'Help',
    description:
      "Answers to common questions about RenderWeld, licences and orders. Setup steps are in the docs. Can't find what you need? Contact us.",
    docs: {
      title: 'Documentation',
      empty: 'No published docs yet.',
    },
    faq: {
      title: 'Frequently asked',
    },
    testimonials: {
      title: 'What customers say',
    },
  },
};

export default messages;
