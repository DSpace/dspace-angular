import { isExcludedFromAccessLog } from './access-log.util';
import { AccessLogSkip } from './ui-server-config.interface';

describe('Access Log Util', () => {

  describe('isExcludedFromAccessLog', () => {
    const page = '/items/0ec7ff22-f211-40ab-a69e-c819b0b1f357';
    const asset = '/assets/images/dspace-logo.svg';
    const health = '/app/health';

    const isExcluded = (skip: AccessLogSkip, url: string, statusCode: number): boolean =>
      isExcludedFromAccessLog(skip, { originalUrl: url }, { statusCode });

    describe('when skip is "none"', () => {
      it('should not exclude any request', () => {
        expect(isExcluded('none', page, 200)).toBeFalse();
        expect(isExcluded('none', asset, 200)).toBeFalse();
        expect(isExcluded('none', health, 200)).toBeFalse();
        expect(isExcluded('none', page, 404)).toBeFalse();
      });
    });

    describe('when skip is "static"', () => {
      it('should exclude successful requests for files', () => {
        expect(isExcluded('static', asset, 200)).toBeTrue();
        expect(isExcluded('static', '/main.5c1f2a3b4d5e6f70.js', 200)).toBeTrue();
        expect(isExcluded('static', '/robots.txt', 304)).toBeTrue();
      });

      it('should ignore the query string when looking for a file extension', () => {
        expect(isExcluded('static', `${asset}?v=1.2`, 200)).toBeTrue();
        expect(isExcluded('static', '/search?query=report.pdf', 200)).toBeFalse();
      });

      it('should exclude successful health checks', () => {
        expect(isExcluded('static', health, 200)).toBeTrue();
      });

      it('should not exclude requests for pages', () => {
        expect(isExcluded('static', page, 200)).toBeFalse();
        expect(isExcluded('static', '/', 200)).toBeFalse();
        expect(isExcluded('static', '/handle/10.5555/12345', 302)).toBeFalse();
      });

      it('should not exclude failed requests', () => {
        expect(isExcluded('static', asset, 404)).toBeFalse();
        expect(isExcluded('static', health, 503)).toBeFalse();
      });

      it('should fall back to the url of the request when there is no original url', () => {
        expect(isExcludedFromAccessLog('static', { url: asset }, { statusCode: 200 })).toBeTrue();
        expect(isExcludedFromAccessLog('static', {}, { statusCode: 200 })).toBeFalse();
      });
    });

    describe('when skip is "success"', () => {
      it('should exclude every request with a status below 400', () => {
        expect(isExcluded('success', page, 200)).toBeTrue();
        expect(isExcluded('success', asset, 304)).toBeTrue();
        expect(isExcluded('success', page, 302)).toBeTrue();
      });

      it('should not exclude failed requests', () => {
        expect(isExcluded('success', page, 400)).toBeFalse();
        expect(isExcluded('success', page, 404)).toBeFalse();
        expect(isExcluded('success', page, 500)).toBeFalse();
      });
    });

    describe('when skip is "all"', () => {
      // the server does not register the access log at all in this case
      it('should not exclude any request', () => {
        expect(isExcluded('all', page, 200)).toBeFalse();
      });
    });
  });
});
