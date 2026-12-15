import { isListVariant } from './robots-header';

describe('isListVariant', () => {

  describe('should return false', () => {
    [
      '/items/1234',
      '/collections/abc',
      '/collections/abc?',
      '/collections/abc?spc.page=2',
      '/browse/author?value=a%20b',
      '/browse/title?startsWith=A',
      '/browse/title?bbm.page=3&startsWith=A',
      '/search?query=test',
      '/search?query=test&scope=abc',
      '/items/1234?viewer=mirador',
      '/items/1234?filename=test.sf',
    ].forEach((url) => {
      it(`for ${url}`, () => {
        expect(isListVariant(url)).toBeFalse();
      });
    });
  });

  describe('should return true', () => {
    [
      '/browse/title?bbm.sf=dc.title',
      '/browse/author?value=a&bbm.sd=DESC',
      '/browse/title?bbm.page=2&bbm.rpp=100',
      '/browse/title?browse_title.rpp=50',
      '/collections/abc?spc.page=2&spc.sf=dc.date.accessioned&spc.sd=ASC',
      '/collections/abc?f.author=a,equals',
      '/collections/abc?spc.page=1&f.author=a,equals',
      '/entities/person/1234?spc.page=2&f.subject=X,equals',
      '/communities/abc?view=grid',
      '/communities/abc?spc.page=2&view=grid',
      '/search?query=test&f.dateIssued.min=2000',
    ].forEach((url) => {
      it(`for ${url}`, () => {
        expect(isListVariant(url)).toBeTrue();
      });
    });
  });
});
