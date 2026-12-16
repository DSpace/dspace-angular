import { of } from 'rxjs';

import { AuthorizationDataService } from '../../core/data/feature-authorization/authorization-data.service';
import { FeatureID } from '../../core/data/feature-authorization/feature-id';
import { CanDownloadFilePipe } from './can-download-file.pipe';

describe('CanDownloadFilePipe', () => {
  let pipe: CanDownloadFilePipe;
  let authorizationService: jasmine.SpyObj<AuthorizationDataService>;

  const href = 'https://rest.example.org/api/core/bitstreams/1234';

  beforeEach(() => {
    authorizationService = jasmine.createSpyObj('authorizationService', ['isAuthorized']);
    pipe = new CanDownloadFilePipe(authorizationService);
  });

  it('should check the CanDownload feature for the given href', () => {
    authorizationService.isAuthorized.and.returnValue(of(true));

    pipe.transform(href);

    expect(authorizationService.isAuthorized).toHaveBeenCalledWith(FeatureID.CanDownload, href);
  });

  it('should emit true when the user is authorized', (done) => {
    authorizationService.isAuthorized.and.returnValue(of(true));

    pipe.transform(href).subscribe((result) => {
      expect(result).toBeTrue();
      done();
    });
  });

  it('should emit false when the user is not authorized', (done) => {
    authorizationService.isAuthorized.and.returnValue(of(false));

    pipe.transform(href).subscribe((result) => {
      expect(result).toBeFalse();
      done();
    });
  });
});
