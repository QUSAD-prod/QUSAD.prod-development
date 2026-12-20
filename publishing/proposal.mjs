import PDFDocument from 'pdfkit';
import { readFile } from 'node:fs/promises';
import { buffer } from 'node:stream/consumers';
import { proposalFields } from '../src/domain/inquiries.ts';

// Fontkit cannot subset composite Cyrillic glyphs directly from WOFF2.
// Decode the site's typefaces to TrueType once, on the first PDF request.
let fonts;
async function loadFonts() {
  const { default: decompress } = await import('wawoff2/decompress.js');
  // wawoff2 returns a view into a shared WASM heap. Copy each result before
  // another decode can overwrite the same memory, even on concurrent requests.
  const decoded = [];
  for (const name of ['Inter-Regular', 'Manrope-Bold']) {
    const source = await readFile(new URL('../src/assets/fonts/' + name + '.woff2', import.meta.url));
    decoded.push(Buffer.from(await decompress(source)));
  }
  return decoded;
}
const ink = '#151b2b';
const accent = '#254acf';
const muted = '#4c5a73';
const margin = 44;

// Render only the selected immutable snapshot. Contact details and internal
// notes from the rest of the enquiry never enter the document.
export async function proposalPdf({ id, proposals }, number) {
  const version = proposals.find(snapshot => snapshot.number === number);
  if (!version) throw Error('Версия предложения не найдена.');
  const ru = version.lang === 'ru';
  const title = ru ? 'Коммерческое предложение' : 'Project proposal';
  const reference = id + '  /  v' + version.number;
  const doc = new PDFDocument({
    size: 'A4', bufferPages: true, lang: version.lang,
    info: { Title: title + ' · ' + reference, Author: 'QUSAD.prod Studio', CreationDate: new Date(version.created) },
    margins: { top: 86, left: margin, right: margin, bottom: 74 },
  });
  const [regular, bold] = await (fonts ??= loadFonts().catch(error => {
    fonts = undefined;
    throw error;
  }));
  doc.registerFont('regular', regular);
  doc.registerFont('bold', bold);
  const width = doc.page.width - 2 * margin;
  const amount = new Intl.NumberFormat(version.lang, { style: 'currency', currency: version.currency }).format(version.amount);
  const date = new Intl.DateTimeFormat(version.lang, { dateStyle: 'long', timeZone: 'UTC' });
  doc.font('bold').fontSize(31).fillColor(ink).text(title, { width });
  doc.moveDown(0.15).fontSize(23).fillColor(accent).text(amount, { width });
  doc.moveDown(0.45);

  for (const [key, names] of Object.entries(proposalFields)) {
    const value = key === 'expires' ? date.format(new Date(version.expires)) : version[key];
    const options = { width, lineGap: 2 };
    // Keep short sections together and reserve at least two lines for long ones.
    const height = doc.font('regular').fontSize(11).heightOfString(value, options);
    if (doc.y + 37 + (height <= 180 ? height : 34) > doc.page.maxY()) doc.addPage();
    doc.y += 12;
    doc.font('bold').fontSize(13).fillColor(ink).text(names[ru ? 0 : 1]);
    doc.y += 3;
    doc.font('regular').fontSize(11).fillColor(muted).text(value, options);
  }

  const { count } = doc.bufferedPageRange();
  for (let page = 0; page < count; page++) {
    doc.switchToPage(page);
    const footer = doc.page.height - 51;
    const right = margin + width;
    const fixed = { lineBreak: false };
    doc.font('bold').fontSize(13).fillColor(ink).text('QUSAD.prod Studio', margin, 35, fixed);
    doc.font('regular').fontSize(9).fillColor(muted);
    const metadata = reference + '   ·   ' + date.format(new Date(version.created));
    doc.text(metadata, right - doc.widthOfString(metadata), 39, fixed);
    doc.moveTo(margin, 62).lineTo(right, 62).lineWidth(0.7).stroke('#ccd3df');
    doc.moveTo(margin, footer - 13).lineTo(right, footer - 13).stroke('#ccd3df');
    doc.text('qusad-prod.com', margin, footer, fixed);
    const label = (page + 1) + ' / ' + count;
    doc.text(label, right - doc.widthOfString(label), footer, fixed);
  }
  doc.end();
  return buffer(doc);
}
