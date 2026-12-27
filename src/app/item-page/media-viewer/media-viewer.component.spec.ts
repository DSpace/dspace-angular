import {
  NO_ERRORS_SCHEMA,
  PLATFORM_ID,
} from '@angular/core';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '@dspace/core/auth/auth.service';
import { BitstreamDataService } from '@dspace/core/data/bitstream-data.service';
import { AuthorizationDataService } from '@dspace/core/data/feature-authorization/authorization-data.service';
import { FeatureID } from '@dspace/core/data/feature-authorization/feature-id';
import { Bitstream } from '@dspace/core/shared/bitstream.model';
import { BitstreamFormat } from '@dspace/core/shared/bitstream-format.model';
import { FileService } from '@dspace/core/shared/file.service';
import { MediaViewerItem } from '@dspace/core/shared/media-viewer-item.model';
import { ActivatedRouteStub } from '@dspace/core/testing/active-router.stub';
import { AuthServiceMock } from '@dspace/core/testing/auth.service.mock';
import { MockBitstreamFormat1 } from '@dspace/core/testing/item.mock';
import { TranslateLoaderMock } from '@dspace/core/testing/translate-loader.mock';
import { createPaginatedList } from '@dspace/core/testing/utils.test';
import { createSuccessfulRemoteDataObject$ } from '@dspace/core/utilities/remote-data.utils';
import {
  TranslateLoader,
  TranslateModule,
} from '@ngx-translate/core';
import { of } from 'rxjs';

import { MetadataFieldWrapperComponent } from '../../shared/metadata-field-wrapper/metadata-field-wrapper.component';
import { getMockThemeService } from '../../shared/theme-support/test/theme-service.mock';
import { ThemeService } from '../../shared/theme-support/theme.service';
import { FileSizePipe } from '../../shared/utils/file-size-pipe';
import { VarDirective } from '../../shared/utils/var.directive';
import { MediaViewerComponent } from './media-viewer.component';

describe('MediaViewerComponent', () => {
  let comp: MediaViewerComponent;
  let fixture: ComponentFixture<MediaViewerComponent>;
  let authService;
  let authorizationService;
  let fileService;

  const mockBitstream: Bitstream = Object.assign(new Bitstream(), {
    sizeBytes: 10201,
    content:
      'https://dspace7.4science.it/dspace-spring-rest/api/core/bitstreams/cf9b0c8e-a1eb-4b65-afd0-567366448713/content',
    format: of(MockBitstreamFormat1),
    bundleName: 'ORIGINAL',
    _links: {
      self: {
        href:
          'https://dspace7.4science.it/dspace-spring-rest/api/core/bitstreams/cf9b0c8e-a1eb-4b65-afd0-567366448713',
      },
      content: {
        href:
          'https://dspace7.4science.it/dspace-spring-rest/api/core/bitstreams/cf9b0c8e-a1eb-4b65-afd0-567366448713/content',
      },
    },
    id: 'cf9b0c8e-a1eb-4b65-afd0-567366448713',
    uuid: 'cf9b0c8e-a1eb-4b65-afd0-567366448713',
    type: 'bitstream',
    metadata: {
      'dc.title': [
        {
          language: null,
          value: 'test_image.jpg',
        },
      ],
    },
  });

  const bitstreamDataService = jasmine.createSpyObj('bitstreamDataService', {
    findAllByItemAndBundleName: createSuccessfulRemoteDataObject$(
      createPaginatedList([mockBitstream]),
    ),
  });

  const mockMediaViewerItem: MediaViewerItem = Object.assign(
    new MediaViewerItem(),
    { bitstream: mockBitstream, format: 'image', thumbnail: null },
  );

  beforeEach(waitForAsync(() => {
    authService = jasmine.createSpyObj('AuthService', {
      isAuthenticated: of(true),
    });
    authorizationService = jasmine.createSpyObj('AuthorizationService', {
      isAuthorized: of(true),
    });
    fileService = jasmine.createSpyObj('FileService', {
      retrieveFileDownloadLink: null,
    });
    return TestBed.configureTestingModule({
      imports: [
        TranslateModule.forRoot({
          loader: {
            provide: TranslateLoader,
            useClass: TranslateLoaderMock,
          },
        }),
        BrowserAnimationsModule,
        MediaViewerComponent,
        VarDirective,
        FileSizePipe,
        MetadataFieldWrapperComponent,
      ],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: AuthorizationDataService, useValue: authorizationService },
        { provide: FileService, useValue: fileService },
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: BitstreamDataService, useValue: bitstreamDataService },
        { provide: ThemeService, useValue: getMockThemeService() },
        { provide: AuthService, useValue: new AuthServiceMock() },
        { provide: ActivatedRoute, useValue: new ActivatedRouteStub() },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(MediaViewerComponent);
    comp = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('when the bitstreams are loading', () => {
    beforeEach(() => {
      comp.mediaList$.next([mockMediaViewerItem]);
      comp.mediaOptions = {
        image: true,
        video: true,
      };
      comp.isLoading = true;
      fixture.detectChanges();
    });

    it('should call the createMediaViewerItem', () => {
      const mediaItem = comp.createMediaViewerItem(
        mockBitstream,
        MockBitstreamFormat1,
        undefined,
      );
      expect(mediaItem).toBeTruthy();
      expect(mediaItem.thumbnail).toBe(null);
    });

    it('should display a loading component', () => {
      const loading = fixture.debugElement.query(By.css('ds-loading'));
      expect(loading.nativeElement).toBeDefined();
    });
  });

  describe('when the bitstreams loading is failed', () => {
    beforeEach(() => {
      comp.mediaList$.next([]);
      comp.mediaOptions = {
        image: true,
        video: true,
      };
      comp.isLoading = false;
      fixture.detectChanges();
    });

    it('should call the createMediaViewerItem', () => {
      const mediaItem = comp.createMediaViewerItem(
        mockBitstream,
        MockBitstreamFormat1,
        undefined,
      );
      expect(mediaItem).toBeTruthy();
      expect(mediaItem.thumbnail).toBe(null);
    });

    it('should display a default thumbnail', () => {
      const defaultThumbnail = fixture.debugElement.query(
        By.css('ds-thumbnail'),
      );
      expect(defaultThumbnail.nativeElement).toBeDefined();
    });
  });

  describe('when the item contains restricted images', () => {
    const createImage = (id: string): Bitstream => Object.assign(new Bitstream(), {
      uuid: id,
      format: createSuccessfulRemoteDataObject$(Object.assign(new BitstreamFormat(), { mimetype: 'image/png' })),
      _links: { self: { href: `https://rest/bitstreams/${id}` }, content: { href: `https://rest/bitstreams/${id}/content` } },
    });
    const open = createImage('open');
    const restricted = createImage('restricted');
    const openThumbnail = createImage('open-thumbnail');
    const restrictedThumbnail = createImage('restricted-thumbnail');

    const init = (originals: Bitstream[], thumbnails: Bitstream[]) => {
      bitstreamDataService.findAllByItemAndBundleName.and.callFake((_item, bundleName: string) =>
        createSuccessfulRemoteDataObject$(createPaginatedList(bundleName === 'ORIGINAL' ? originals : thumbnails)));
      fixture = TestBed.createComponent(MediaViewerComponent);
      comp = fixture.componentInstance;
      comp.mediaOptions = { image: true, video: false };
      fixture.detectChanges();
    };
    const shownBitstreams = () => comp.mediaList$.getValue().map((item) => item.bitstream);

    const failToLoad = (src: string): HTMLImageElement => {
      const image = document.createElement('img');
      // Don't let the browser request the image, the test decides when it fails
      let currentSrc = src;
      Object.defineProperty(image, 'src', { get: () => currentSrc, set: (value: string) => currentSrc = value });
      fixture.nativeElement.appendChild(image);
      image.dispatchEvent(new Event('error'));
      return image;
    };

    beforeEach(() => {
      fileService.retrieveFileDownloadLink.and.callFake((url: string) => of(url));
    });

    afterEach(() => {
      bitstreamDataService.findAllByItemAndBundleName.and.returnValue(
        createSuccessfulRemoteDataObject$(createPaginatedList([mockBitstream])));
    });

    describe('and the user is not allowed to download them', () => {
      beforeEach(() => {
        authorizationService.isAuthorized.and.callFake((_feature: FeatureID, url: string) => of(url === open.self));
      });

      it('should only show the other images, with their own thumbnail', () => {
        init([restricted, open], [restrictedThumbnail, openThumbnail]);

        expect(shownBitstreams()).toEqual([open]);
        expect(comp.mediaList$.getValue()[0].thumbnail).toBe(openThumbnail._links.content.href);
        expect(comp.isLoading).toBeFalse();
      });

      it('should show the default thumbnail when there are no other images', () => {
        init([restricted], [restrictedThumbnail]);

        expect(shownBitstreams()).toEqual([]);
        expect(comp.isLoading).toBeFalse();
        expect(fixture.debugElement.query(By.css('ds-thumbnail'))).toBeTruthy();
      });

      it('should show all images when using a Request-a-Copy link', () => {
        (TestBed.inject(ActivatedRoute) as unknown as ActivatedRouteStub).testData = {
          itemRequest: { accessToken: 'copy-token', accessExpired: false },
        };
        init([open, restricted], []);

        expect(shownBitstreams()).toEqual([open, restricted]);
      });
    });

    describe('and the user is allowed to download them', () => {
      beforeEach(() => {
        authorizationService.isAuthorized.and.returnValue(of(true));
        fileService.retrieveFileDownloadLink.and.callFake((url: string) => of(url + '?authentication-token=short'));
        init([restricted, open], [restrictedThumbnail, openThumbnail]);
      });

      it('should show all images in their original order', () => {
        expect(shownBitstreams()).toEqual([restricted, open]);
      });

      it('should request a token for the displayed thumbnail only', () => {
        expect(fileService.retrieveFileDownloadLink).toHaveBeenCalledOnceWith(restrictedThumbnail._links.content.href);
        expect(comp.mediaList$.getValue()[0].thumbnail)
          .toBe(restrictedThumbnail._links.content.href + '?authentication-token=short');
      });

      it('should retry with a token when an image fails to load', () => {
        const image = failToLoad(restricted._links.content.href);

        expect(image.src).toBe(restricted._links.content.href + '?authentication-token=short');
      });

      it('should show a placeholder when the image also fails to load with a token', () => {
        const image = failToLoad(restricted._links.content.href);
        image.dispatchEvent(new Event('error'));

        expect(image.src).toBe(comp.imagePlaceholder);
      });

      it('should ignore other images that fail to load', () => {
        const image = failToLoad('https://rest/bitstreams/other/content');

        expect(image.src).toBe('https://rest/bitstreams/other/content');
      });
    });

    it('should show a placeholder when an image fails to load for an anonymous user', () => {
      authorizationService.isAuthorized.and.returnValue(of(true));
      init([open], []);
      const image = failToLoad(open._links.content.href);

      expect(image.src).toBe(comp.imagePlaceholder);
    });
  });
});
