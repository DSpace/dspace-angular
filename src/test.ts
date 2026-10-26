// This file is required by karma.conf.js and loads recursively all the .spec and framework files

import 'zone.js/testing';

import { provideZoneChangeDetection } from '@angular/core';
import { getTestBed } from '@angular/core/testing';
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from '@angular/platform-browser/testing';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { MockStore } from '@ngrx/store/testing';

// First, initialize the Angular testing environment.
getTestBed().initTestEnvironment(
  BrowserTestingModule,
  platformBrowserTesting(),
  { teardown: { destroyAfterEach: false } },
);

jasmine.getEnv().beforeEach(() => {
  getTestBed().configureTestingModule({
    providers: [provideZoneChangeDetection()],
  });
});

jasmine.getEnv().afterEach(() => {
  // If store is mocked, reset state after each test (see https://ngrx.io/guide/migration/v13)
  getTestBed().inject(MockStore, null)?.resetSelectors();
  // Close any leftover modals
  getTestBed().inject(NgbModal, null)?.dismissAll?.();
});
