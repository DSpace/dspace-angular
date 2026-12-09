import { AppConfig } from '@dspace/config/app-config.interface';
import { getTestScheduler } from 'jasmine-marbles';
import {
  of,
  throwError,
} from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { v4 as uuidv4 } from 'uuid';

import { toRemoteData } from '../../browse-by/browse-by-metadata/browse-by-metadata.component.spec';
import { AuthorizationDataService } from '../data/feature-authorization/authorization-data.service';
import { FeatureID } from '../data/feature-authorization/feature-id';
import { FindListOptions } from '../data/find-list-options.model';
import { FollowLinkConfig } from '../shared/follow-link-config.model';
import { Item } from '../shared/item.model';
import { ITEM } from '../shared/item.resource-type';
import { MetadataValue } from '../shared/metadata.models';
import { AUTHORITY_REFERENCE } from '../shared/metadata.utils';
import { PaginatedSearchOptions } from '../shared/search/models/paginated-search-options.model';
import { createPaginatedList } from '../testing/utils.test';
import {
  createSuccessfulRemoteDataObject,
  createSuccessfulRemoteDataObject$,
} from '../utilities/remote-data.utils';
import { BrowseEntrySearchOptions } from './browse-entry-search-options.model';
import { SearchManager } from './search-manager';

describe('SearchManager', () => {
  let scheduler: TestScheduler;
  let service: SearchManager;
  const validAuthority = uuidv4();
  const validAuthority2 = uuidv4();
  const validAuthority3 = uuidv4();

  const firstPublication = Object.assign(new Item(), {
    id: '13a4a8c3-3b94-4797-863d-b831f360cc60',
    entityType: 'Publication',
    metadata: {
      'dc.contributor.author': [
        Object.assign(new MetadataValue(), {
          authority: validAuthority,
          value: 'author1',
        }),

      ],
    },
    type: ITEM.value,
  });

  const secondPublication = Object.assign(new Item(), {
    id: 'fea951e1-7e5d-4b10-a152-ddeb3daec0ea',
    entityType: 'Publication',
    metadata: {
      'dc.contributor.author': [
        Object.assign(new MetadataValue(), {
          authority: validAuthority2,
          value: 'author2',
        }),
      ],
    },
    type: ITEM.value,
  });

  const firstProject = Object.assign(new Item(), {
    id: '32df7096-f161-40d0-b283-6fff6ffe8507',
    entityType: 'Project',
    metadata: {
      'dc.contributor.author': [
        Object.assign(new MetadataValue(), {
          authority: validAuthority3,
          value: 'author3',
        }),
      ],
    },
    type: ITEM.value,
  });

  const thirdPublication = Object.assign(new Item(), {
    id: '13c81669-0468-41af-b8c9-cdc51779c983',
    entityType: 'Publication',
    metadata: {
      'dc.contributor.author': [
        Object.assign(new MetadataValue(),{
          value: 'author4',
        }),

      ],
    },
    type: ITEM.value,
  });

  const invalidAuthorityPublication = Object.assign(new Item(), {
    id: '13c81669-0468-41af-b8c9-cdc51779c983',
    entityType: 'Publication',
    metadata: {
      'dc.contributor.author': [
        Object.assign(new MetadataValue(),{
          authority: AUTHORITY_REFERENCE + 'invalid',
          value: 'author4',
        }),

      ],
    },
    type: ITEM.value,
  });

  const mockBrowseService: any = {
    getBrowseItemsFor: (options: BrowseEntrySearchOptions) =>
      toRemoteData([firstPublication, secondPublication, firstProject]),
    getBrowseItemsForAuthority: () =>
      createSuccessfulRemoteDataObject$(createPaginatedList([firstPublication, secondPublication, firstProject])),
  };

  const mockItemService: any = {
    findAllById: (uuidList: string[], options: FindListOptions = {}, useCachedVersionIfAvailable = true, reRequestOnStale = true, ...linksToFollow: FollowLinkConfig<Item>[]) =>
      of(createSuccessfulRemoteDataObject(createPaginatedList([]))),
  };

  const mockSearchService: any = {
    search: (options: FindListOptions = {}, useCachedVersionIfAvailable = true, reRequestOnStale = true, ...linksToFollow: FollowLinkConfig<Item>[]) =>
      of(createSuccessfulRemoteDataObject(createPaginatedList([]))),
  };

  let mockAuthorizationService: jasmine.SpyObj<AuthorizationDataService>;

  const appConfig: Partial<AppConfig> = {
    searchResult: {
      authorMetadata: [],
      followAuthorityMetadata: [],
      followAuthorityMaxItemLimit: 100,
      followAuthorityMetadataValuesLimit: 5,
      discoveryAuthorizationFeaturesConfig: {
        default: {
          'core.item': [FeatureID.CanEditItem],
        },
        workspace: {
          'core.item': [FeatureID.CanEditItem, FeatureID.CanDownload],
          'submission.workspaceitem': [FeatureID.CanEditItem],
        },
      },
    },
  };

  function initTestService() {
    mockAuthorizationService = jasmine.createSpyObj('authorizationService', {
      getAuthorizationForObjects: of({}),
    });
    return new SearchManager(mockItemService, mockBrowseService, mockSearchService, mockAuthorizationService, appConfig as AppConfig);
  }

  beforeEach(() => {
    scheduler = getTestScheduler();
  });

  describe('getBrowseItemsFor', () => {

    beforeEach(() => {
      service = initTestService();
      spyOn(mockBrowseService, 'getBrowseItemsFor').and.callThrough();
      spyOn(mockItemService, 'findAllById').and.callThrough();
    });
  });

  describe('extractUUID', () => {

    beforeEach(() => {
      service = initTestService();
    });

    it('should extract uuid from metadata authority', () => {
      const uuidList = (service as any).extractUUID([thirdPublication], [{ type: 'Publication', metadata: ['dc.contributor.author'] }]);
      expect(uuidList).toEqual([]);
    });

    it('should extract uuid only from from valid authority', () => {
      const uuidList = (service as any).extractUUID([firstPublication, secondPublication, invalidAuthorityPublication], [{ type: 'Publication', metadata: ['dc.contributor.author'] }]);
      expect(uuidList).toEqual([validAuthority, validAuthority2]);
    });

    it('should extract uuid only from item with the specified type', () => {
      const uuidList = (service as any).extractUUID([firstProject], [{ type: 'Publication', metadata: ['dc.contributor.author'] }]);
      expect(uuidList).toEqual([]);
    });

    it('should not duplicate extracted uuid', () => {
      const uuidList = (service as any).extractUUID([firstPublication, firstPublication], [{ type: 'Publication', metadata: ['dc.contributor.author'] }]);
      expect(uuidList).toEqual([validAuthority]);
    });

    it('should limit the number of extracted uuids', () => {
      const uuidList = (service as any).extractUUID([firstPublication, secondPublication, invalidAuthorityPublication], [{ type: 'Publication', metadata: ['dc.contributor.author'] }], 2);
      expect(uuidList.length).toBe(2);
    });
  });

  describe('search', () => {
    const resultObject = (id: string, uniqueType: string) => Object.assign(new Item(), {
      id,
      uniqueType,
      type: ITEM.value,
      metadata: {},
      _links: { self: { href: `${id}-href` } },
    });
    const item1 = resultObject('item-1', 'core.item');
    const item2 = resultObject('item-2', 'core.item');
    const workspaceItem = resultObject('1', 'submission.workspaceitem');
    const community = resultObject('community-1', 'core.community');

    function searchWith(objects: Item[], configuration?: string) {
      spyOn(mockSearchService, 'search').and.returnValue(createSuccessfulRemoteDataObject$(
        createPaginatedList(objects.map((indexableObject) => ({ indexableObject }))),
      ));
      const result = jasmine.createSpy('result');
      service.search(Object.assign(new PaginatedSearchOptions({}), { configuration })).subscribe(result);
      return result;
    }

    beforeEach(() => {
      service = initTestService();
    });

    it('should prefetch the features configured for the default configuration', () => {
      const result = searchWith([item1, item2, community]);
      expect(mockAuthorizationService.getAuthorizationForObjects).toHaveBeenCalledOnceWith(
        ['item-1', 'item-2'], 'core.item', [FeatureID.CanEditItem], undefined, ['item-1-href', 'item-2-href'],
      );
      expect(result).toHaveBeenCalledTimes(1);
    });

    it('should send one request per unique type for the search configuration', () => {
      searchWith([item1, workspaceItem], 'workspace');
      expect(mockAuthorizationService.getAuthorizationForObjects).toHaveBeenCalledTimes(2);
      expect(mockAuthorizationService.getAuthorizationForObjects).toHaveBeenCalledWith(
        ['item-1'], 'core.item', [FeatureID.CanEditItem, FeatureID.CanDownload], undefined, ['item-1-href'],
      );
      expect(mockAuthorizationService.getAuthorizationForObjects).toHaveBeenCalledWith(
        ['1'], 'submission.workspaceitem', [FeatureID.CanEditItem], undefined, ['1-href'],
      );
    });

    it('should fall back to the default configuration', () => {
      searchWith([item1], 'unconfigured');
      expect(mockAuthorizationService.getAuthorizationForObjects).toHaveBeenCalledOnceWith(
        ['item-1'], 'core.item', [FeatureID.CanEditItem], undefined, ['item-1-href'],
      );
    });

    it('should not prefetch anything for objects without configured features', () => {
      const result = searchWith([community]);
      expect(mockAuthorizationService.getAuthorizationForObjects).not.toHaveBeenCalled();
      expect(result).toHaveBeenCalledTimes(1);
    });

    it('should still emit the results when the prefetch fails', () => {
      mockAuthorizationService.getAuthorizationForObjects.and.returnValue(throwError(() => new Error('Prefetch failed')));
      const result = searchWith([item1]);
      expect(result).toHaveBeenCalledTimes(1);
    });
  });

});
