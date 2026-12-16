import test from 'node:test';
import assert from 'node:assert/strict';
import { insertImages } from '../src/utils/markdownImages.ts';
import { imageIds, renderMarkdown } from './pages.ts';

const ids = ['1', '2', '3'].map(digit => digit.repeat(64));
const photos = ids.map((id, i) => ({ alt: ['[1]', '2 *3*', ''][i], path: '/media/' + id + '.webp' }));

test('batch insertion preserves order, adjacent text, literal alt text and cursor', () => {
  const { markdown, cursor } = insertImages('12', 1, photos);
  assert.deepEqual(imageIds(markdown), ids);
  assert.ok(markdown.startsWith('1\n\n!['));
  assert.equal(markdown.slice(cursor), '2');
  const html = renderMarkdown(markdown);
  for (const alt of ['[1]', '2 *3*', '']) assert.ok(html.includes('alt="' + alt + '"'));
  assert.equal(html.match(/<p><img/g).length, 3);
});

test('one image per insertion, no extra blank lines, invalid paths and overflow rejected', () => {
  const first = insertImages('', 0, [photos[0]]);
  const second = insertImages(first.markdown, first.cursor, [photos[1]]);
  assert.equal(second.markdown, insertImages('', 0, photos.slice(0, 2)).markdown);
  assert.throws(() => insertImages('', 0, [{ alt: '', path: ')' }]));
  assert.throws(() => insertImages('1'.repeat(160000), 0, photos));
});

test('Local library stores optimized images once and checks the content hash',async t=>{
  const {collection}=await import('./store.ts');
  const {encodeImage}=await import('./media.ts');
  const {mkdtempSync,rmSync,writeFileSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const dir=mkdtempSync(join(tmpdir(),'qs-media-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const store=collection(dir);
  const bytes=await encodeImage(await (await import('sharp')).default({create:{width:10,height:10,channels:3,background:'#ff0033'}}).png().toBuffer());
  const id=store.putImage(bytes);
  assert.equal(id,store.putImage(bytes));
  assert.deepEqual(store.listImages(),[id]);
  assert.deepEqual(store.getImage(id),bytes);
  writeFileSync(join(dir,'media',id+'.webp'),'broken');
  assert.throws(()=>store.getImage(id));
  assert.throws(()=>store.getImage('../invalid'));
});
