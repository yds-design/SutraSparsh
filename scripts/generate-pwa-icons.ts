/**
 * Generates crisp SutraSparsh PWA icons (192x192, 512x512, and padded 512x512 maskable)
 * using @resvg/resvg-js with solid Paper-Cut parchment canvas (#fff8ea).
 */
import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";

const OUTPUT_DIR = path.resolve(process.cwd(), "public");

function buildIconSvg({
  size,
  maskable,
}: {
  size: number;
  maskable: boolean;
}): string {
  // Maskable icons require >=20% safe-zone padding on every side (content fits inside central 60%)
  const scale = maskable ? 0.58 : 0.84;
  const tx = (1024 - 1024 * scale) / 2;
  const ty = (1024 - 1024 * scale) / 2;
  const bgColor = "#fff8ea";
  const ringBorder = maskable
    ? ""
    : `<rect x="44" y="44" width="936" height="936" rx="200" fill="none" stroke="#e6d3ac" stroke-width="24" />`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${size}" height="${size}">
  <rect width="1024" height="1024" fill="${bgColor}" />
  ${ringBorder}
  <g transform="translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale})">
    <circle cx="512" cy="430" r="245" fill="#f6e4c2" stroke="#f2a33a" stroke-width="20" />
    <g id="brand-emblem">
      <path d="M 303 506 L 303 426 L 456 454 L 327 368 L 408 290 L 490 420 L 464 266 L 560 266 L 534 420 L 616 290 L 697 368 L 568 454 L 721 426 L 721 506 Z" fill="#d9472b" />
      <path d="M 340 506 L 340 444 L 464 468 L 364 402 L 424 342 L 490 442 L 470 322 L 554 322 L 534 442 L 600 342 L 660 402 L 560 468 L 684 444 L 684 506 Z" fill="#f2a33a" />
      <rect x="296" y="514" width="432" height="24" rx="12" fill="#27306b" />
    </g>
    <g id="brand-text" fill="#2a1f3d" font-family="Georgia, 'Times New Roman', serif" font-weight="800" text-anchor="middle">
      <text x="512" y="692" font-size="112" letter-spacing="8">SUTRA</text>
      <text x="512" y="808" font-size="108" letter-spacing="4" fill="#c47a14">SPARSH</text>
    </g>
  </g>
</svg>`;
}

function renderPng(svg: string, width: number, targetPath: string): void {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: { loadSystemFonts: true },
  });
  const pngBuffer = resvg.render().asPng();
  fs.writeFileSync(targetPath, pngBuffer);
  console.log(`Generated ${path.relative(process.cwd(), targetPath)} (${width}x${width}, ${pngBuffer.length} bytes)`);
}

function main(): void {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  renderPng(
    buildIconSvg({ size: 192, maskable: false }),
    192,
    path.join(OUTPUT_DIR, "icon-192.png")
  );
  renderPng(
    buildIconSvg({ size: 512, maskable: false }),
    512,
    path.join(OUTPUT_DIR, "icon-512.png")
  );
  renderPng(
    buildIconSvg({ size: 512, maskable: true }),
    512,
    path.join(OUTPUT_DIR, "icon-512-maskable.png")
  );
}

main();
