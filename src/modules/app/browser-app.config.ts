import 'altcha';

import {
  HttpClient,
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';
import {
  APP_ID,
  ApplicationConfig,
  importProvidersFrom,
  inject,
  makeStateKey,
  mergeApplicationConfig,
  provideAppInitializer,
  provideZoneChangeDetection,
  TransferState,
} from '@angular/core';
import {
  provideClientHydration,
  withNoIncrementalHydration,
} from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { AuthService } from '@dspace/core/auth/auth.service';
import { AuthRequestService } from '@dspace/core/auth/auth-request.service';
import { BrowserAuthRequestService } from '@dspace/core/auth/browser-auth-request.service';
import { BrowserOrejimeService } from '@dspace/core/cookies/browser-orejime.service';
import { ClientCookieService } from '@dspace/core/cookies/client-cookie.service';
import { CookieService } from '@dspace/core/cookies/cookie.service';
import { OrejimeService } from '@dspace/core/cookies/orejime.service';
import { coreEffects } from '@dspace/core/core.effects';
import { coreReducers } from '@dspace/core/core.reducers';
import { CoreState } from '@dspace/core/core-state.model';
import { LocaleService } from '@dspace/core/locale/locale.service';
import { BrowserReferrerService } from '@dspace/core/services/browser.referrer.service';
import {
  BrowserHardRedirectService,
  locationProvider,
  LocationToken,
} from '@dspace/core/services/browser-hard-redirect.service';
import { HardRedirectService } from '@dspace/core/services/hard-redirect.service';
import { ReferrerService } from '@dspace/core/services/referrer.service';
import { ClientMathService } from '@dspace/core/shared/client-math.service';
import { MathService } from '@dspace/core/shared/math.service';
import { BrowserXSRFService } from '@dspace/core/xsrf/browser-xsrf.service';
import { XSRFService } from '@dspace/core/xsrf/xsrf.service';
import { EffectsModule } from '@ngrx/effects';
import {
  Action,
  StoreConfig,
  StoreModule,
} from '@ngrx/store';
import {
  provideMissingTranslationHandler,
  provideTranslateService,
  TranslateLoader,
} from '@ngx-translate/core';
import {
  Angulartics2GoogleTagManager,
  Angulartics2RouterlessModule,
} from 'angulartics2';
import {
  MATOMO_SCRIPT_FACTORY,
  provideMatomo,
  withRouteData,
  withRouter,
} from 'ngx-matomo-client';

import { commonAppConfig } from '../../app/app.config';
import { storeModuleConfig } from '../../app/app.reducer';
import { MissingTranslationHelper } from '../../app/shared/translate/missing-translation.helper';
import { GoogleAnalyticsService } from '../../app/statistics/google-analytics.service';
import { customMatomoScriptFactory } from '../../app/statistics/matomo.factory';
import { MatomoService } from '../../app/statistics/matomo.service';
import { SubmissionService } from '../../app/submission/submission.service';
import { REQUEST } from '../../express.tokens';
import { TranslateBrowserLoader } from '../../ngx-translate-loaders/translate-browser.loader';
import { BrowserInitService } from './browser-init.service';

export const REQ_KEY = makeStateKey<string>('req');

export function createTranslateLoader(transferState: TransferState, http: HttpClient) {
  return new TranslateBrowserLoader(transferState, http, 'assets/i18n/', '.json');
}

export function getRequest(transferState: TransferState): any {
  return transferState.get<any>(REQ_KEY, {});
}

export const browserAppConfig: ApplicationConfig = mergeApplicationConfig({
  providers: [
    provideHttpClient(withXhr(), withInterceptorsFromDi()),
    provideAnimations(),
    provideClientHydration(withNoIncrementalHydration()),
    provideZoneChangeDetection(),
    importProvidersFrom(
      // forRoot ensures the providers are only created once
      Angulartics2RouterlessModule.forRoot(),
      StoreModule.forFeature('core', coreReducers, storeModuleConfig as StoreConfig<CoreState, Action>),
      EffectsModule.forFeature(coreEffects),
    ),
    provideTranslateService({
      loader: {
        provide: TranslateLoader,
        useFactory: createTranslateLoader,
        deps: [TransferState, HttpClient],
      },
      missingTranslationHandler: provideMissingTranslationHandler(MissingTranslationHelper),
    }),
    ...BrowserInitService.providers(),
    { provide: APP_ID, useValue: 'dspace-angular' },
    {
      provide: REQUEST,
      useFactory: getRequest,
      deps: [TransferState],
    },
    provideAppInitializer(() => {
      const initializerFn = ((xsrfService: XSRFService, httpClient: HttpClient) => xsrfService.initXSRFToken(httpClient))(inject(XSRFService), inject(HttpClient));
      return initializerFn();
    }),
    {
      provide: XSRFService,
      useClass: BrowserXSRFService,
    },
    {
      provide: AuthService,
      useClass: AuthService,
    },
    {
      provide: CookieService,
      useClass: ClientCookieService,
    },
    {
      provide: OrejimeService,
      useClass: BrowserOrejimeService,
    },
    {
      provide: SubmissionService,
      useClass: SubmissionService,
    },
    {
      provide: LocaleService,
      useClass: LocaleService,
    },
    {
      provide: HardRedirectService,
      useClass: BrowserHardRedirectService,
    },
    {
      provide: GoogleAnalyticsService,
      useClass: GoogleAnalyticsService,
    },
    {
      provide: Angulartics2GoogleTagManager,
      useClass: Angulartics2GoogleTagManager,
    },
    {
      provide: AuthRequestService,
      useClass: BrowserAuthRequestService,
    },
    {
      provide: ReferrerService,
      useClass: BrowserReferrerService,
    },
    {
      provide: LocationToken,
      useFactory: locationProvider,
    },
    {
      provide: MathService,
      useClass: ClientMathService,
    },
    provideMatomo(
      {
        mode: 'deferred',
      },
      withRouter(),
      withRouteData(),
    ),
    {
      provide: MATOMO_SCRIPT_FACTORY,
      useFactory: customMatomoScriptFactory,
      deps: [MatomoService],
    },
  ],
}, commonAppConfig);
