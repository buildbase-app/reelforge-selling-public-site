import 'server-only';
import { siteConfig } from '@/config/site';
import {
  BUSINESS_TRIAL,
  COMMERCIAL_USE,
  DEPLOYMENT_DEFINITION,
  LEGAL_FACTS as F,
  PRICES,
  REFUND_RULE,
  REMOTION_LICENCE,
  WRONG_CHARGE_RULE,
} from '@/content/legal-facts';
import {
  FAQ_COLLECTIONS,
  getFaqs,
  type FaqCollectionKey,
} from '@/lib/platform/content';
import { renderMarkdown } from '@/lib/platform/markdown';

/**
 * FAQs: read from the BuildBase FAQ collection for each page, with the local
 * defaults below whenever that collection is missing, empty or unreachable.
 * The visible accordion and the FAQPage JSON-LD are built from the same
 * rendered list, so they always say the same thing.
 *
 * Answers are Markdown (as in the console) and are rendered with
 * `renderMarkdown`, so console and local answers go through one sanitiser.
 *
 * Keep every default true today (the private design brief, §7): no
 * prices, no dates, no untested clients or features. Verified as of
 * 2026-11-21: Docker end-to-end run; headless Claude Code made a reel with
 * all four engines over MCP only. Quote no length or render time for that
 * run (studio issue #632): the hero replay is a different session. Not verified: rendering on the
 * buyer's AWS (Lambda), captions, live ElevenLabs voice-over, Codex, Cursor.
 */

export interface FaqEntry {
  id: string;
  question: string;
  /** Markdown. */
  answer: string;
}

export interface RenderedFaq {
  id: string;
  question: string;
  /** Sanitised HTML. */
  html: string;
  /** Plain text, for JSON-LD. */
  text: string;
}

export interface FaqSectionData {
  collection: string;
  /** Where the questions came from. */
  source: 'buildbase' | 'default';
  items: RenderedFaq[];
}

const contactAnswer = siteConfig.contact.support
  ? `Email [${siteConfig.contact.support}](mailto:${siteConfig.contact.support}).`
  : 'Use the [contact page](/contact), or see [Help](/help).';

const Q = {
  what: {
    id: 'what',
    question: 'What is RenderWeld?',
    answer:
      'RenderWeld is a source-available video renderer that your AI agent drives over MCP and REST. You self-host it (in Docker, on a computer or cloud server you control). The agent writes the manifest: every scene, its timing and its engine. RenderWeld renders it with four engines (Motion Canvas, HTML and HyperFrames, plus Remotion as an optional add-on that the official image does not include; Remotion needs your own Remotion licence where the Remotion terms require one, see [the licences](/licence)) at the size and frame rate you ask for, into MP4, ProRes MOV, WebM, GIF, a PNG sequence or audio only. It is free for personal use; commercial use needs a one-time Commercial licence.',
  },
  buy: {
    id: 'buy',
    question: 'Can I buy it now?',
    answer:
      'Yes. Personal use is free, and Commercial licences are on sale now. The [pricing page](/pricing) shows what is on sale right now, straight from the store; where a button is there, you can claim or buy from it, and your key then shows on your order page and in your receipt email.',
  },
  delivery: {
    id: 'delivery',
    question: 'What do I get?',
    answer: `A licence key for RenderWeld. ${F.keyDelivery} RenderWeld runs on your own computer or server and your key activates it. There is no hosted service to sign up for.`,
  },
  sourceCode: {
    id: 'source-code',
    question: 'How is RenderWeld licensed?',
    answer: `RenderWeld is source-available and comes as a Docker image. You may use it for noncommercial purposes under the PolyForm Noncommercial License 1.0.0; any commercial use needs a Commercial licence. You may share it free for noncommercial use, with the licence notices, and a changed copy must use a new name. You may not sell it, rebrand it or offer it as a paid or hosted service. See [the licences](/licence).`,
  },
  commercialUse: {
    id: 'commercial-use',
    question: 'What counts as commercial use?',
    answer: `${COMMERCIAL_USE} For example: a channel that earns money, client or agency work, portfolio pieces as a freelancer, marketing for a business, use inside a company, or as part of a paid product or service. A personal channel that earns no money, study, and a charity's own videos are not commercial. Charities, schools and universities, public research, public safety or health and environmental protection bodies, and government institutions can use the free Personal licence, however they are funded (PolyForm's "Noncommercial Organizations" section). More examples are on [the licences page](/licence#what-counts-as-commercial-use); if you're not sure, [ask us](/contact).`,
  },
  businessTrial: {
    id: 'business-trial',
    question: 'Can my business try it before buying?',
    answer: `${BUSINESS_TRIAL} See the [refund policy](/refund).`,
  },
  personalFree: {
    id: 'personal-free',
    question: 'Is the Personal licence free?',
    answer: `Yes. ${F.personalKey}`,
  },
  ai: {
    id: 'ai',
    question: 'Do I need an AI subscription or API key?',
    answer:
      'RenderWeld does not include an AI model. The agent you connect (for example Claude Code) runs under your own account, and any other AI service you connect is optional and uses your own key.',
  },
  remotion: {
    id: 'remotion',
    question: 'Do I need a Remotion licence?',
    answer: `${REMOTION_LICENCE} RenderWeld's Motion Canvas, HTML and HyperFrames engines need no Remotion licence.`,
  },
  refund: {
    id: 'refund',
    question: 'Can I get a refund?',
    answer: `For a Commercial licence, yes. ${REFUND_RULE} ${WRONG_CHARGE_RULE} A refunded key stops working. Personal keys are free, so there is nothing to refund. See the [refund policy](/refund).`,
  },
  contact: {
    id: 'contact',
    question: 'How do I reach you?',
    answer: contactAnswer,
  },
  agentDrives: {
    id: 'agent',
    question: 'How does my AI agent use it?',
    answer:
      'RenderWeld serves a REST API and an MCP server on your machine. Your agent creates a project, adds scenes, checks the project and renders it, then fetches the file. In our own test, headless Claude Code made a reel that used all four engines, over MCP only.',
  },
  whereRuns: {
    id: 'where',
    question: 'Where does it run?',
    answer:
      'On a computer or cloud server you control, in Docker. Tested on Linux (x64 and arm64); macOS and Windows are not tested yet. RenderWeld itself runs no render service for you. Rendering on serverless cloud services (for example AWS Lambda) is not supported yet.',
  },
  subscription: {
    id: 'subscription',
    question: 'Is it a subscription?',
    answer:
      'No. Personal use is free, and a Commercial licence is paid once. There are no per-video fees to RenderWeld. Remotion (for companies over 3 people) and any voice provider you use bill you directly.',
  },
  whichAgents: {
    id: 'which-agents',
    question: 'Which AI agents can drive RenderWeld?',
    answer:
      'Any MCP client, or anything that can call a REST API, can connect. The one we have tested is Claude Code over MCP. Codex and Cursor are not tested yet; they will be listed here once they are.',
  },
  connect: {
    id: 'connect',
    question: 'How does an agent connect?',
    answer:
      'Add the RenderWeld MCP server running on your machine to your agent, with an API key you create in RenderWeld, then ask for a reel. Agents that prefer plain HTTP can use the REST API instead.',
  },
  agentDecides: {
    id: 'decides',
    question: 'What does the agent decide, and what does RenderWeld do?',
    answer:
      'The agent decides every scene, its timing and which engine renders it. RenderWeld checks the project, renders each scene, joins them into one file and checks the result.',
  },
  notYet: {
    id: 'not-yet',
    question: 'What is not ready yet?',
    answer:
      'Rendering on serverless functions (Remotion Lambda) is not built. ElevenLabs voice-over is tested against a mock, not live. AI image and video providers plug into the same interface as voice, but none ships yet. Codex and Cursor are not tested. We will only list them as features once they are.',
  },
  whatIncluded: {
    id: 'included',
    question: 'What does a licence include?',
    answer: `A licence key that activates the released RenderWeld Docker image. The Personal key is free and for noncommercial use on one deployment; Commercial tiers differ by how many deployments their key allows. ${DEPLOYMENT_DEFINITION} What each tier adds is listed on its card, straight from the store. Every tier runs the same code.`,
  },
  otherCosts: {
    id: 'other-costs',
    question: 'What else might I pay for?',
    answer:
      'There are no per-video fees to RenderWeld. You may still pay for a Remotion licence (companies over 3 people), your AI agent’s own account, any voice provider you use, and the computer or server it runs on.',
  },
  online: {
    id: 'online',
    question: 'Do I need to be online?',
    answer: `Only for the licence check. ${F.dailyCheck} ${F.offline}`,
  },
  moveServer: {
    id: 'move-server',
    question: 'Can I move to a new server?',
    answer: `Yes. ${F.moving}`,
  },
  updates: {
    id: 'updates',
    question: 'How long do I get updates?',
    answer: F.updates,
  },
  seller: {
    id: 'seller',
    question: 'Who is the seller, and do you charge tax?',
    answer: `${F.seller} ${PRICES}`,
  },
} satisfies Record<string, FaqEntry>;

export const DEFAULT_FAQS: Record<FaqCollectionKey, FaqEntry[]> = {
  store: [
    Q.what,
    Q.buy,
    Q.delivery,
    Q.sourceCode,
    Q.commercialUse,
    Q.businessTrial,
    Q.ai,
    Q.remotion,
    Q.online,
    Q.moveServer,
    Q.updates,
    Q.seller,
    Q.refund,
    Q.contact,
  ],
  home: [
    Q.what,
    Q.agentDrives,
    Q.whereRuns,
    Q.subscription,
    Q.sourceCode,
    Q.commercialUse,
    Q.buy,
  ],
  pricing: [
    Q.personalFree,
    Q.commercialUse,
    Q.businessTrial,
    Q.whatIncluded,
    Q.subscription,
    Q.otherCosts,
    Q.sourceCode,
    Q.updates,
    Q.seller,
    Q.refund,
  ],
  agents: [Q.whichAgents, Q.connect, Q.agentDecides, Q.notYet],
};

function render(entries: FaqEntry[]): RenderedFaq[] {
  return entries
    .filter((e) => e.question?.trim() && e.answer?.trim())
    .map((e) => {
      const { html, text } = renderMarkdown(e.answer);
      return { id: e.id, question: e.question.trim(), html, text };
    });
}

/** One page's FAQ: the BuildBase collection, or its local defaults. */
export async function getFaqSection(
  key: FaqCollectionKey
): Promise<FaqSectionData> {
  const collection = FAQ_COLLECTIONS[key];
  const remote = render(
    (await getFaqs(collection)).map((f) => ({
      id: f._id,
      question: f.question,
      answer: f.answer,
    }))
  );
  if (remote.length > 0) {
    return { collection, source: 'buildbase', items: remote };
  }
  return { collection, source: 'default', items: render(DEFAULT_FAQS[key]) };
}
