/**
 * @jest-environment node
 */
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const APP = join(__dirname, '..', 'app');
const layout = readFileSync(join(APP, 'fuentes.ts'), 'utf8');
const documento = readFileSync(join(APP, '..', 'components', 'Documento.tsx'), 'utf8');

describe('fuentes del sitio', () => {
  it('no se descargan de Google Fonts en el build', () => {
    expect(layout).not.toMatch(/next\/font\/google/);
  });

  it('se cargan desde archivos del repo que existen', () => {
    const rutas = [...layout.matchAll(/path:\s*["'](.+?\.woff2)["']/g)].map((m) => m[1]);

    expect(rutas.length).toBeGreaterThanOrEqual(2);
    for (const ruta of rutas) {
      const archivo = join(APP, ruta);
      expect(existsSync(archivo)).toBe(true);
      // Firma de un archivo WOFF2 válido.
      expect(readFileSync(archivo).subarray(0, 4).toString('latin1')).toBe('wOF2');
    }
  });

  it('incluye la itálica real de la fuente de texto, para no sintetizarla', () => {
    expect(layout).toMatch(/plus-jakarta-sans-latin-italic-variable\.woff2["'],\s*weight:\s*["']200 800["'],\s*style:\s*["']italic["']/);
  });

  it('mantiene las variables CSS que usa globals.css', () => {
    expect(layout).toContain('--font-montserrat');
    expect(layout).toContain('--font-plus-jakarta-sans');
  });
});

describe('variables de fuentes', () => {
  it('se declaran en <html>, donde globals.css las usa desde :root', () => {
    const html = documento.match(/<html[^>]*>/)?.[0] ?? '';
    expect(html).toContain('montserrat.variable');
    expect(html).toContain('plusJakartaSans.variable');
  });
});
