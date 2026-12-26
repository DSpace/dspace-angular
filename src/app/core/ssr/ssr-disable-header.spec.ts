import { isSsrDisabledByHeader } from './ssr-disable-header';

describe('isSsrDisabledByHeader', () => {
  const header = 'X-DSpace-SSR';

  it('should return false when the request does not have the header', () => {
    expect(isSsrDisabledByHeader(header, undefined)).toBeFalse();
  });

  it('should return true when the header value is "false"', () => {
    expect(isSsrDisabledByHeader(header, 'false')).toBeTrue();
  });

  it('should ignore case and surrounding whitespace', () => {
    expect(isSsrDisabledByHeader(header, ' FALSE ')).toBeTrue();
  });

  it('should return false for any other value', () => {
    expect(isSsrDisabledByHeader(header, 'true')).toBeFalse();
    expect(isSsrDisabledByHeader(header, '')).toBeFalse();
    expect(isSsrDisabledByHeader(header, '0')).toBeFalse();
  });

  it('should return true when one of several header values is "false"', () => {
    expect(isSsrDisabledByHeader(header, ['true', 'false'])).toBeTrue();
  });

  it('should return false when no header name is configured', () => {
    expect(isSsrDisabledByHeader('', 'false')).toBeFalse();
    expect(isSsrDisabledByHeader(undefined, 'false')).toBeFalse();
  });
});
