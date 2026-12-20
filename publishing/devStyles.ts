import { compileStringAsync } from 'sass';
import { existsSync } from 'node:fs';
import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

// Studio mode compiles the public stylesheet graph into one blocking link so
// pages never flash unstyled while Vite injects CSS through JavaScript.
// Production builds keep the regular pipeline untouched.
const root = process.cwd();
const styleDir = join(root, 'src/styles');
const componentDir = join(root, 'src/components');
const excludedStyles = new Set(['login.scss', 'studio.scss']);
const excludedComponents = new Set(['CaseEditor.scss', 'ImageCropper.scss']);
const priorityStyles = ['index.scss', 'services.scss', 'studioSite.scss', 'parallax.scss'];

let cache: { key: string; css: string } | undefined;

function resolveUrl(url: string, file: string): string {
  if (!url) return url;
  if (url.startsWith('@/')) return '/src/' + url.slice(2);
  if (url.startsWith('data:') || url.startsWith('http') || url.startsWith('#') || url.startsWith('/@fs/')) return url;
  // Fontsource assets are inlined from node_modules, so relative paths lose
  // their package. Point them back at the installed files.
  const geist = url.match(/(?:^|\/)files\/geist-[^?#)]*/);
  if (geist) return '/@fs/' + join(root, 'node_modules/@fontsource-variable/geist', geist[0].replace(/^\//, '')).split(sep).join('/');
  if (url.startsWith('/')) return existsSync(join(root, url.slice(1))) ? url : url;
  const abs = resolve(dirname(file), url);
  if (!existsSync(abs)) return url;
  const rel = relative(root, abs);
  if (rel.startsWith('..')) return '/@fs/' + abs.split(sep).join('/');
  return '/' + rel.split(sep).join('/');
}

async function compile(files: string[]): Promise<string> {
  const output: string[] = [];
  for (const file of files) {
    try {
      const result = await compileStringAsync(await readFile(file, 'utf8'), {
        loadPaths: [join(root, 'node_modules'), root],
        url: pathToFileURL(file),
        style: 'expanded',
        importers: [{
          findFileUrl(url: string) {
            if (!url.startsWith('@/')) return null;
            const target = join(root, 'src', url.slice(2));
            if (existsSync(target)) return pathToFileURL(target);
            if (existsSync(target + '.scss')) return pathToFileURL(target + '.scss');
            return null;
          },
        }],
      });
      const rewritten = result.css.replace(/url\(([^)]+)\)/g, (_, url: string) => {
        const raw = url.trim();
        const quote = raw.startsWith('"') ? '"' : raw.startsWith("'") ? "'" : '';
        const clean = quote ? raw.slice(1, -1) : raw;
        return 'url(' + quote + resolveUrl(clean, file) + quote + ')';
      });
      output.push('/* ' + relative(root, file) + ' */\n' + rewritten + '\n');
    } catch (error) {
      console.warn('qusad:devStyles: skipping ' + relative(root, file) + ' — ' +
        (error instanceof Error ? error.message : String(error)));
    }
  }
  return output.join('\n');
}

async function sources(): Promise<string[]> {
  const [styles, components] = await Promise.all([readdir(styleDir), readdir(componentDir)]);
  const order = new Map(priorityStyles.map((name, index) => [name, index]));
  const styleFiles = styles.filter(name => name.endsWith('.scss') && !excludedStyles.has(name))
    .sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99) || a.localeCompare(b));
  const componentFiles = components.filter(name => name.endsWith('.scss') && !excludedComponents.has(name)).sort();
  return [...styleFiles.map(name => join(styleDir, name)), ...componentFiles.map(name => join(componentDir, name))];
}

export async function devStyles(): Promise<string> {
  const files = await sources();
  const stamps = await Promise.all(files.map(async file => {
    try { return String((await stat(file)).mtimeMs); } catch { return '0'; }
  }));
  const key = files.length + '|' + stamps.join(',');
  if (cache?.key !== key) cache = { key, css: await compile(files) };
  return cache.css;
}
