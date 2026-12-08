import fs from 'node:fs';
import path from 'node:path';

const OUTPUT_DIR = path.resolve('out');
const LOCALES = ['pt', 'es', 'de', 'fr', 'it', 'ja', 'ko', 'zh', 'ru', 'ar', 'hi'];

function collectHtmlFiles(directory) {
  if (!fs.existsSync(directory)) return [];
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...collectHtmlFiles(fullPath));
    else if (entry.isFile() && entry.name.endsWith('.html')) files.push(fullPath);
  }
  return files;
}

let updated = 0;
const missingLocales = [];

for (const locale of LOCALES) {
  const localeDir = path.join(OUTPUT_DIR, locale);
  const htmlFiles = collectHtmlFiles(localeDir);
  if (htmlFiles.length === 0) {
    missingLocales.push(locale);
    continue;
  }

  const direction = locale === 'ar' ? 'rtl' : 'ltr';
  for (const file of htmlFiles) {
    const original = fs.readFileSync(file, 'utf8');
    const normalized = original.replace(/<html\\b([^>]*)>/i, (_match, rawAttributes) => {
      let attributes = rawAttributes;
      if (/\\blang\\s*=/.test(attributes)) {
        attributes = attributes.replace(/\\blang\\s*=\\s*(["'])[^"']*\\1/i, `lang="${locale}"`);
      } else {
        attributes += ` lang="${locale}"`;
      }

      if (/\\bdir\\s*=/.test(attributes)) {
        attributes = attributes.replace(/\\bdir\\s*=\\s*(["'])[^"']*\\1/i, `dir="${direction}"`);
      } else {
        attributes += ` dir="${direction}"`;
      }

      return `<html${attributes}>`;
    });

    if (normalized !== original) {
      fs.writeFileSync(file, normalized);
      updated += 1;
    }
  }
}

if (missingLocales.length) {
  throw new Error('Static export is missing localized HTML for: ' + missingLocales.join(', '));
}

console.log(`Normalized html lang/dir on ${updated} localized static HTML files across ${LOCALES.length} locales.`);
