import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SOURCE_SVG = path.join(ROOT, "public/brand/logo-mark.svg");
const PUBLIC_DIR = path.join(ROOT, "public");
const BG_COLOR = "#F6F7F5";

/**
 * Render an SVG buffer directly at targetSize x targetSize, optionally padded
 * inside a canvasSize x canvasSize opaque background.
 */
async function renderPng(svgBuffer, targetSize, canvasSize = targetSize) {
  let pipeline = sharp(svgBuffer).resize(targetSize, targetSize, {
    fit: "contain",
    background: BG_COLOR,
  });

  if (canvasSize > targetSize) {
    const padBefore = Math.floor((canvasSize - targetSize) / 2);
    const padAfter = canvasSize - targetSize - padBefore;
    pipeline = pipeline.extend({
      top: padBefore,
      bottom: padAfter,
      left: padBefore,
      right: padAfter,
      background: BG_COLOR,
    });
  }

  return pipeline.flatten({ background: BG_COLOR }).png({ compressionLevel: 9 }).toBuffer();
}

/**
 * Build an ICO container holding PNG-encoded images.
 * Header: 6 bytes (reserved=0, type=1, count=N)
 * Directory entries: N * 16 bytes
 * Image payloads: concatenated PNG buffers
 */
function buildIco(entries) {
  const headerSize = 6;
  const dirEntrySize = 16;
  const dirSize = entries.length * dirEntrySize;
  let offset = headerSize + dirSize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);

  const dirBuffers = [];
  const dataBuffers = [];

  for (const { size, buffer } of entries) {
    const entry = Buffer.alloc(dirEntrySize);
    const dim = size >= 256 ? 0 : size;
    entry.writeUInt8(dim, 0);
    entry.writeUInt8(dim, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(buffer.length, 8);
    entry.writeUInt32LE(offset, 12);

    dirBuffers.push(entry);
    dataBuffers.push(buffer);
    offset += buffer.length;
  }

  return Buffer.concat([header, ...dirBuffers, ...dataBuffers]);
}

async function main() {
  const svgBuffer = fs.readFileSync(SOURCE_SVG);

  const outputs = [
    {
      file: "favicon-96x96.png",
      data: await renderPng(svgBuffer, 96, 96),
    },
    {
      file: "apple-touch-icon.png",
      data: await renderPng(svgBuffer, 152, 180),
    },
    {
      file: "web-app-manifest-192x192.png",
      data: await renderPng(svgBuffer, 112, 192),
    },
    {
      file: "web-app-manifest-512x512.png",
      data: await renderPng(svgBuffer, 300, 512),
    },
  ];

  const icoEntries = [];
  for (const size of [16, 32, 48]) {
    const buffer = await renderPng(svgBuffer, size, size);
    icoEntries.push({ size, buffer });
  }
  outputs.push({
    file: "favicon.ico",
    data: buildIco(icoEntries),
  });

  for (const { file, data } of outputs) {
    const outPath = path.join(PUBLIC_DIR, file);
    fs.writeFileSync(outPath, data);
    console.log(`wrote public/${file} (${data.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
