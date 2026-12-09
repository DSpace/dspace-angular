import { stripScripts } from './strip-scripts';

describe('stripScripts', () => {

  it('should remove module scripts', () => {
    const html = '<body><ds-app></ds-app><script src="main-ABC123.js" type="module"></script></body>';
    expect(stripScripts(html)).toEqual('<body><ds-app></ds-app></body>');
  });

  it('should remove the transfer state and the hashed file mapping', () => {
    const html = '<head>'
      + '<script id="hashed-file-mapping" type="application/json">{"a.js":"a.123.js"}</script>'
      + '</head><body>'
      + '<script id="dspace-angular-state" type="application/json">{"key":"&l;b&g;value&l;/b&g;"}</script>'
      + '</body>';
    expect(stripScripts(html)).toEqual('<head></head><body></body>');
  });

  it('should remove multi-line inline scripts', () => {
    const html = '<body>\n<script>\n  window.foo = "bar";\n  console.log(window.foo);\n</script>\n</body>';
    expect(stripScripts(html)).toEqual('<body>\n\n</body>');
  });

  it('should remove scripts regardless of case', () => {
    const html = '<body><SCRIPT src="main.js"></SCRIPT ></body>';
    expect(stripScripts(html)).toEqual('<body></body>');
  });

  it('should keep JSON-LD structured data', () => {
    const jsonLd = '<script type="application/ld+json">{"@context":"https://schema.org"}</script>';
    const html = `<head>${jsonLd}<script src="main.js" type="module"></script></head>`;
    expect(stripScripts(html)).toEqual(`<head>${jsonLd}</head>`);
  });

  it('should remove modulepreload links but keep other links', () => {
    const stylesheet = '<link rel="stylesheet" href="styles.css">';
    const preload = '<link rel="preload" as="fetch" href="assets/config.json" crossorigin="anonymous">';
    const html = `<head>${stylesheet}<link rel="modulepreload" href="chunk-XYZ.js">${preload}</head>`;
    expect(stripScripts(html)).toEqual(`<head>${stylesheet}${preload}</head>`);
  });

  it('should leave the remaining content unchanged', () => {
    const html = '<html><head><meta name="citation_title" content="A title"><title>DSpace</title></head>'
      + '<body><ds-app><h1>A title</h1><a href="/items/123">Item</a></ds-app></body></html>';
    expect(stripScripts(html)).toEqual(html);
  });
});
