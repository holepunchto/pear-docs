// OG image prebuild entrypoint. Engine-agnostic by name so the rendering
// backend can be swapped without renaming the script or its npm scripts;
// today it uses Takumi via `scripts/og/precompute.tsx`.

import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import React from 'react';
import {
  precomputeTakumiOgImages,
  type RenderTemplateContext,
} from './og/precompute';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Mirrors the pears.com OG image: near-black green canvas, pixel "pears"
// wordmark, two-tone copy on the left and a wireframe pear on the right.
const COLORS = {
  background: '#050b07',
  foreground: '#ffffff',
  primary: '#b0d944',
  shadow: '#38451c',
};

function svgDataUrl(svg: string | Buffer): string {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

/** Full-canvas backdrop: glow plus the logo's pear paths drawn as outlines. */
function buildBackdrop(pearSvg: string): string {
  const paths = [...pearSvg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
  const pear = (color: string, dx: number, dy: number) =>
    `<g transform="translate(${975 + dx} ${356 + dy}) rotate(11) scale(1.48) translate(-132.5 -179)" fill="none" stroke="${color}" stroke-width="1.4">${paths
      .map((d) => `<path d="${d}"/>`)
      .join('')}</g>`;
  return svgDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="1040" cy="270" r="520">
<stop offset="0" stop-color="#232d12"/><stop offset="1" stop-color="${COLORS.background}"/>
</radialGradient></defs>
<rect width="1200" height="630" fill="url(#glow)"/>
${pear(COLORS.shadow, 14, 12)}${pear(COLORS.primary, 0, 0)}
</svg>`,
  );
}

function titleSize(title: string): number {
  if (title.length <= 28) return 58;
  if (title.length <= 56) return 50;
  return 42;
}

function buildPearOgTemplate(
  logoDataUrl: string,
  backdropDataUrl: string,
): (ctx: RenderTemplateContext) => React.ReactElement {
  return function PearOgTemplate({ title, description, site }) {
    const displayTitle = title || site;
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          backgroundColor: COLORS.background,
          fontFamily: 'Inter',
        }}
      >
        <img
          src={backdropDataUrl}
          width={1200}
          height={630}
          style={{ position: 'absolute', top: 0, left: 0 }}
        />
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 80,
            width: 620,
            height: 630,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
            <img src={logoDataUrl} width={148} height={36} />
            <div
              style={{
                display: 'flex',
                fontSize: 26,
                lineHeight: 1,
                marginBottom: 4,
                color: COLORS.foreground,
              }}
            >
              docs
            </div>
          </div>
          <div
            style={{
              display: 'block',
              marginTop: 44,
              fontSize: titleSize(displayTitle),
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
              color: COLORS.primary,
              wordBreak: 'break-word',
              lineClamp: 3,
              textOverflow: 'ellipsis',
            }}
          >
            {displayTitle}
          </div>
          {description ? (
            <div
              style={{
                display: 'block',
                marginTop: 20,
                fontSize: 30,
                lineHeight: 1.35,
                color: COLORS.foreground,
                lineClamp: 4,
                textOverflow: 'ellipsis',
              }}
            >
              {description}
            </div>
          ) : null}
        </div>
      </div>
    );
  };
}

async function main(): Promise<void> {
  if (process.env.SKIP_OG_BUILD === '1') {
    console.log('[og] SKIP_OG_BUILD=1 — skipping Takumi prebuild.');
    return;
  }

  // Logo and backdrop: encoded once and reused across all OG renders.
  const publicDir = path.join(root, 'public');
  const [logoSvg, pearSvg] = await Promise.all([
    readFile(path.join(publicDir, 'pears-logo.svg')),
    readFile(path.join(publicDir, 'pear-1.svg'), 'utf8'),
  ]);

  // Inter matches the pears.com OG image.
  // `loadDefaultFonts: false` keeps renders deterministic.
  const fontDir = path.join(root, 'node_modules', '@fontsource', 'inter', 'files');
  const inter = await readFile(path.join(fontDir, 'inter-latin-400-normal.woff'));

  await precomputeTakumiOgImages({
    contentDocsDir: path.join(root, 'content'),
    publicDir: path.join(root, 'public'),
    site: process.env.DOCS_OG_SITE_LABEL ?? 'Pear',
    ogRouteBase: '/og/docs',
    concurrency: Number(process.env.DOCS_OG_CONCURRENCY ?? '3') || 3,
    renderTemplate: buildPearOgTemplate(
      svgDataUrl(logoSvg),
      buildBackdrop(pearSvg),
    ),
    imageResponseOptions: {
      loadDefaultFonts: false,
      fonts: [{ name: 'Inter', data: inter, weight: 400, style: 'normal' }],
    },
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
