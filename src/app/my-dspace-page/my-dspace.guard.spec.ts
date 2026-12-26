import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  Params,
  Router,
} from '@angular/router';
import { of } from 'rxjs';

import { environment } from '../../environments/environment.test';
import { myDSpaceGuard } from './my-dspace.guard';
import { MyDSpaceConfigurationService } from './my-dspace-configuration.service';
import { MyDSpaceConfigurationValueType } from './my-dspace-configuration-value-type';

describe('myDSpaceGuard', () => {
  let configurationService: MyDSpaceConfigurationService;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    const routeService: any = jasmine.createSpyObj('RouteService', {
      getQueryParameterValue: of(undefined),
      getQueryParamsWithPrefix: of({}),
      getRouteParameterValue: of(undefined),
    });
    const paginationService: any = jasmine.createSpyObj('PaginationService', {
      getCurrentPagination: of({}),
      getCurrentSort: of({}),
    });
    const roleService: any = {
      isSubmitter: () => of(true),
      isController: () => of(true),
      isAdmin: () => of(false),
    };
    router = jasmine.createSpyObj('Router', ['navigate']);
    configurationService = new MyDSpaceConfigurationService(
      roleService, routeService, paginationService, {} as any, {} as any, {} as any, {} as any, {} as any, environment as any,
    );
  });

  function runGuard(queryParams: Params): boolean {
    let result: boolean;
    const route = { queryParamMap: convertToParamMap(queryParams) } as ActivatedRouteSnapshot;
    TestBed.runInInjectionContext(() => {
      (myDSpaceGuard as any)(route, null, configurationService, router).subscribe((value: boolean) => result = value);
    });
    return result;
  }

  it('should accept the configuration parameter written by the MyDSpace search', () => {
    // <ds-search> runs with its default search instance id on the MyDSpace page
    expect(runGuard({ 'spc.configuration': MyDSpaceConfigurationValueType.Workflow })).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should still accept the legacy configuration parameter', () => {
    expect(runGuard({ configuration: MyDSpaceConfigurationValueType.Workflow })).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should redirect to the default configuration when none is set', () => {
    expect(runGuard({})).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/mydspace'], {
      queryParams: { 'spc.configuration': MyDSpaceConfigurationValueType.Workspace },
    });
  });

  it('should redirect to the default configuration when the requested one is not available', () => {
    expect(runGuard({ 'spc.configuration': 'unknown' })).toBeFalse();
    expect(router.navigate).toHaveBeenCalled();
  });
});
