'use client';

import { useEffect } from 'react';
import DOMPurify from 'dompurify';
import mermaid from 'mermaid';

/**
 * Turns every ```mermaid block in the container (the frames
 * src/lib/content/rich-text.ts marks `data-diagram="mermaid"`) into a drawn
 * diagram, with its source in a "Diagram source" disclosure underneath.
 * Drawn again when the site's theme changes. A block Mermaid cannot draw
 * stays the code block it was, so the page never loses the content.
 *
 * Loaded through `<MermaidDiagrams>` only (a separate chunk, browser only).
 */

/** Diagram colours from the site tokens (src/app/globals.css), as hex. */
const PALETTES = {
  light: {
    background: '#f4f3ef', // --background
    node: '#ffffff', // --card
    ink: '#141413', // --foreground
    line: '#6b6a64', // --muted-foreground: 5.3:1 on --card
    soft: '#f0efea', // --muted
    border: '#e2e0d8', // --border
  },
  dark: {
    background: '#191b1f',
    node: '#24272d',
    ink: '#f1f2f4',
    line: '#9a9ea6', // 5.6:1 on --card
    soft: '#2a2d33',
    border: '#3a3d44',
  },
} as const;

const FRAME = '.docs-code[data-diagram="mermaid"]';

let drawn = 0;

function isDark(): boolean {
  return document.documentElement.classList.contains('dark');
}

function configure(dark: boolean, fontFamily: string) {
  const c = dark ? PALETTES.dark : PALETTES.light;
  mermaid.initialize({
    startOnLoad: false,
    // Labels are sanitised and no click handlers or scripts run.
    securityLevel: 'strict',
    theme: 'base',
    fontFamily,
    themeVariables: {
      darkMode: dark,
      fontFamily,
      fontSize: '14px',
      background: c.background,
      primaryColor: c.node,
      primaryTextColor: c.ink,
      primaryBorderColor: c.line,
      secondaryColor: c.soft,
      tertiaryColor: c.soft,
      mainBkg: c.node,
      nodeBorder: c.line,
      nodeTextColor: c.ink,
      textColor: c.ink,
      titleColor: c.ink,
      lineColor: c.line,
      edgeLabelBackground: c.background,
      clusterBkg: c.soft,
      clusterBorder: c.border,
    },
    htmlLabels: true,
    flowchart: { useMaxWidth: true },
  });
}

/** The figure a frame was moved into, or a new one in the frame's place. */
function figureFor(frame: HTMLElement): HTMLElement {
  const existing = frame.closest<HTMLElement>('figure.docs-diagram');
  if (existing) return existing;
  const figure = document.createElement('figure');
  figure.className = 'docs-diagram';
  const canvas = document.createElement('div');
  canvas.className = 'docs-diagram-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Diagram; its source follows');
  canvas.tabIndex = 0;
  const details = document.createElement('details');
  details.className = 'docs-diagram-source';
  const summary = document.createElement('summary');
  summary.textContent = 'Diagram source';
  frame.replaceWith(figure);
  details.append(summary, frame);
  figure.append(canvas, details);
  return figure;
}

/**
 * Mermaid scales a diagram down to the column. On a phone that shrinks a big
 * one past reading, so it keeps at least 3/4 of its size and scrolls
 * sideways in its frame instead.
 */
function keepReadable(svg: SVGSVGElement | null) {
  const natural = svg ? parseFloat(svg.style.maxWidth) : NaN;
  if (svg && natural > 0)
    svg.style.minWidth = `${Math.round(natural * 0.75)}px`;
}

async function drawAll(root: HTMLElement, isCurrent: () => boolean) {
  const frames = Array.from(root.querySelectorAll<HTMLElement>(FRAME));
  if (frames.length === 0) return;
  configure(isDark(), getComputedStyle(root).fontFamily);
  for (const frame of frames) {
    const source = frame.querySelector('pre')?.textContent ?? '';
    if (!source.trim()) continue;
    const id = `docs-diagram-${++drawn}`;
    // Mermaid sizes each label by measuring it; measure where the diagram
    // will be shown (inside the article's text styles), or labels clip.
    const probe = document.createElement('div');
    probe.className = 'docs-diagram-canvas';
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText =
      'position:absolute;inset-inline-start:-10000px;top:0;visibility:hidden';
    (frame.parentElement ?? root).append(probe);
    try {
      const { svg } = await mermaid.render(id, source, probe);
      if (!isCurrent()) return;
      const figure = figureFor(frame);
      const canvas = figure.querySelector<HTMLElement>('.docs-diagram-canvas');
      if (canvas) {
        // Mermaid's strict mode already sanitises the SVG; sanitise it again
        // here, with the same settings, before it goes into the page.
        canvas.innerHTML = DOMPurify.sanitize(svg, {
          ADD_TAGS: ['foreignobject'],
          ADD_ATTR: ['dominant-baseline'],
          // Labels are HTML inside <foreignObject>.
          HTML_INTEGRATION_POINTS: { foreignobject: true },
        });
        keepReadable(canvas.querySelector('svg'));
      }
    } catch {
      // Not valid Mermaid (or this version cannot draw it): keep the code.
      document.getElementById(`d${id}`)?.remove();
    } finally {
      probe.remove();
    }
  }
}

export default function MermaidRenderer({
  containerId,
}: {
  containerId: string;
}) {
  useEffect(() => {
    const root = document.getElementById(containerId);
    if (!root) return;
    let run = 0;
    const draw = () => {
      const mine = ++run;
      void drawAll(root, () => mine === run);
    };
    draw();
    // next-themes switches the `dark` class on <html>: redraw in its colours.
    let dark = isDark();
    const observer = new MutationObserver(() => {
      if (isDark() === dark) return;
      dark = isDark();
      draw();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => {
      run++;
      observer.disconnect();
    };
  }, [containerId]);
  return null;
}
