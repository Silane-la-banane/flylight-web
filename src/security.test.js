import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

function readSourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) return readSourceFiles(target);
    if (/\.test\.(js|jsx)$/.test(entry.name)) return [];
    return /\.(js|jsx|html)$/.test(entry.name) ? [target] : [];
  });
}

describe('sécurité statique', () => {
  it('interdit innerHTML, dangerouslySetInnerHTML, eval, localStorage et document.write', () => {
    const forbidden = [/innerHTML/, /dangerouslySetInnerHTML/, /\beval\s*\(/, /\blocalStorage\b/, /document\.write/];
    for (const file of readSourceFiles(path.resolve('src'))) {
      const source = fs.readFileSync(file, 'utf8');
      for (const pattern of forbidden) expect(source, `${file}: ${pattern}`).not.toMatch(pattern);
    }
  });

  it('vérifie les en-têtes Apache essentiels', () => {
    const htaccess = fs.readFileSync(path.resolve('public/.htaccess'), 'utf8');
    expect(htaccess).toContain("default-src 'self'");
    expect(htaccess).toContain('frame-ancestors');
    expect(htaccess).toContain('X-Frame-Options');
    expect(htaccess).toContain('nosniff');
    expect(htaccess).toMatch(/HTTPS|RewriteRule \^ https:/);
  });
});
