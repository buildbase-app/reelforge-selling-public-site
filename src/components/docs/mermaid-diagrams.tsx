'use client';

import dynamic from 'next/dynamic';

/**
 * Draws the Mermaid diagrams of a docs page in the browser. Mermaid is large,
 * so the renderer (and Mermaid with it) is a separate chunk, loaded only on
 * a page that has a diagram and never part of the server bundle.
 */
const MermaidRenderer = dynamic(() => import('./mermaid-renderer'), {
  ssr: false,
});

export function MermaidDiagrams({ containerId }: { containerId: string }) {
  return <MermaidRenderer containerId={containerId} />;
}
