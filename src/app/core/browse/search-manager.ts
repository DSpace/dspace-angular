import {
  Inject,
  Injectable,
} from '@angular/core';
import {
  APP_CONFIG,
  AppConfig,
} from '@dspace/config/app-config.interface';
import { AuthorizationFeaturesConfig } from '@dspace/config/discovery-authorization-features-config.interface';
import { FollowAuthorityMetadata } from '@dspace/config/search-follow-metadata.interface';
import {
  hasValue,
  isNotEmpty,
} from '@dspace/shared/utils/empty.util';
import isArray from 'lodash/isArray';
import {
  combineLatest,
  Observable,
  of,
} from 'rxjs';
import {
  catchError,
  map,
  switchMap,
  take,
} from 'rxjs/operators';
import { SearchService } from 'src/app/shared/search/search.service';

import { environment } from '../../../environments/environment';
import { AuthorizationDataService } from '../data/feature-authorization/authorization-data.service';
import { FeatureID } from '../data/feature-authorization/feature-id';
import { ItemDataService } from '../data/item-data.service';
import { PaginatedList } from '../data/paginated-list.model';
import { RemoteData } from '../data/remote-data';
import { WORKFLOWITEM } from '../eperson/models/workflowitem.resource-type';
import { WORKSPACEITEM } from '../eperson/models/workspaceitem.resource-type';
import { DSpaceObject } from '../shared/dspace-object.model';
import { FollowLinkConfig } from '../shared/follow-link-config.model';
import { Item } from '../shared/item.model';
import { ITEM } from '../shared/item.resource-type';
import { MetadataValue } from '../shared/metadata.models';
import { Metadata } from '../shared/metadata.utils';
import { getFirstCompletedRemoteData } from '../shared/operators';
import { PaginatedSearchOptions } from '../shared/search/models/paginated-search-options.model';
import { SearchObjects } from '../shared/search/models/search-objects.model';
import { BrowseService } from './browse.service';

/**
 * The service aims to manage browse requests and subsequent extra fetch requests.
 */
@Injectable({ providedIn: 'root' })
export class SearchManager {

  constructor(
    protected itemService: ItemDataService,
    protected browseService: BrowseService,
    protected searchService: SearchService,
    protected authorizationService: AuthorizationDataService,
    @Inject(APP_CONFIG) protected appConfig: AppConfig,
  ) {
  }

  /**
   * Method to retrieve a paginated list of search results from the server
   * @param {PaginatedSearchOptions} searchOptions The configuration necessary to perform this search
   * @param responseMsToLive The amount of milliseconds for the response to live in cache
   * @param useCachedVersionIfAvailable If this is true, the request will only be sent if there's
   * no valid cached version. Defaults to true
   * @param reRequestOnStale Whether or not the request should automatically be re-requested after
   * the response becomes stale
   * @param linksToFollow List of {@link FollowLinkConfig} that indicate which {@link HALLink}s should be automatically resolved
   * @returns {Observable<RemoteData<SearchObjects<T>>>} Emits a paginated list with all search results found
   */
  search<T extends DSpaceObject>(
    searchOptions?: PaginatedSearchOptions,
    responseMsToLive?: number,
    useCachedVersionIfAvailable = true,
    reRequestOnStale = true,
    ...linksToFollow: FollowLinkConfig<T>[]): Observable<RemoteData<SearchObjects<T>>> {
    return this.searchService.search(searchOptions, responseMsToLive, useCachedVersionIfAvailable, reRequestOnStale, ...linksToFollow)
      .pipe(this.completeSearchObjectsWithExtraData(searchOptions?.configuration));
  }


  protected completeWithExtraData() {
    return switchMap((itemsRD: RemoteData<PaginatedList<Item>>) => {
      if (itemsRD.isSuccess) {
        return this.fetchExtraData(itemsRD.payload.page).pipe(map(() => {
          return itemsRD;
        }));
      }
      return of(itemsRD);
    });
  }

  /**
   * Complete successful search results with the referenced items (see {@link fetchExtraData}) and the
   * authorizations configured for the discovery configuration (see {@link fetchConfiguredAuthorizations}),
   * before emitting them.
   *
   * @param configuration the discovery configuration of the search, 'default' if not provided
   */
  protected completeSearchObjectsWithExtraData<T extends DSpaceObject>(configuration?: string) {
    return switchMap((searchObjectsRD: RemoteData<SearchObjects<T>>) => {
      if (searchObjectsRD.isSuccess) {
        const items: Item[] = searchObjectsRD.payload.page
          .map((searchResult) => isNotEmpty(searchResult?._embedded?.indexableObject) ? searchResult._embedded.indexableObject : searchResult.indexableObject) as any;
        return this.fetchExtraData(items).pipe(
          switchMap(() => this.fetchConfiguredAuthorizations(items, configuration ?? 'default')),
          map(() => searchObjectsRD),
        );
      }
      return of(searchObjectsRD);
    });
  }

  /**
   * Prefetch the authorization features configured in `searchResult.discoveryAuthorizationFeaturesConfig` for the given
   * discovery configuration, with one batched request per group of objects requiring the same features.
   * Following checks of those features on these objects need no further request.
   * A failed prefetch is ignored: the features are then checked individually, as usual.
   *
   * @param objects       the search result objects
   * @param configuration the discovery configuration of the search
   */
  protected fetchConfiguredAuthorizations<T extends DSpaceObject>(objects: T[], configuration: string): Observable<unknown> {
    const featuresByType = this.getConfiguredAuthorizationsMap(objects, configuration);
    if (featuresByType.size === 0) {
      return of(null);
    }

    const uuidListsByFeatures = this.groupItemsUuidsByAuthorizations(objects, featuresByType);
    const requests = [...uuidListsByFeatures.entries()].map(([features, uuidList]: [string[], string[]]) => {
      const groupObjects = objects.filter((dso: T) => uuidList.includes(dso.id));
      const type = groupObjects[0].uniqueType;
      const hrefs = groupObjects.map((dso: T) => dso.self);
      return this.authorizationService.getAuthorizationForObjects(uuidList, type, features as FeatureID[], undefined, hrefs).pipe(
        take(1),
        catchError(() => of(null)),
      );
    });

    return combineLatest(requests).pipe(take(1));
  }

  /**
   * Group the IDs of the objects by the list of features configured for their unique type
   *
   * @param objects        the search result objects
   * @param featuresByType the features configured for each unique type
   */
  private groupItemsUuidsByAuthorizations<T extends DSpaceObject>(objects: T[], featuresByType: Map<string, string[]>): Map<string[], string[]> {
    const uuidListsByFeatures = new Map<string[], string[]>();

    objects.forEach((object: T) => {
      const features = featuresByType.get(object.uniqueType);
      if (hasValue(features)) {
        uuidListsByFeatures.set(features, [...(uuidListsByFeatures.get(features) ?? []), object.id]);
      }
    });

    return uuidListsByFeatures;
  }

  /**
   * The features configured for the unique types of the given objects, for the given discovery configuration
   * (or the 'default' one if it has none)
   *
   * @param objects       the search result objects
   * @param configuration the discovery configuration of the search
   */
  private getConfiguredAuthorizationsMap<T extends DSpaceObject>(objects: T[], configuration: string): Map<string, string[]> {
    const featuresByType = new Map<string, string[]>();
    const config = this.appConfig.searchResult?.discoveryAuthorizationFeaturesConfig;
    const configuredForDiscovery: AuthorizationFeaturesConfig = config?.[configuration] ?? config?.default;

    if (!hasValue(configuredForDiscovery)) {
      return featuresByType;
    }

    new Set(objects.map((dso: T) => dso?.uniqueType)).forEach((uniqueType: string) => {
      const features = configuredForDiscovery[uniqueType];
      if (isNotEmpty(features)) {
        featuresByType.set(uniqueType, features);
      }
    });

    return featuresByType;
  }

  protected fetchExtraData<T extends DSpaceObject>(objects: T[]): Observable<any> {

    const items: Item[] = objects
      .map((object: any) => {
        if (object.type === ITEM.value) {
          return object as Item;
        } else if (object.type === WORKSPACEITEM.value || object.type === WORKFLOWITEM.value) {
          return object?._embedded?.item as Item;
        } else {
          // Handle workflow task here, where the item is embedded in a workflowitem
          return object?._embedded?.workflowitem?._embedded?.item as Item;
        }

      })
      .filter((item) => hasValue(item));

    const uuidList = this.extractUUID(items, environment.searchResult.followAuthorityMetadata, environment.searchResult.followAuthorityMaxItemLimit);

    return uuidList.length > 0 ? this.itemService.findAllById(uuidList).pipe(
      getFirstCompletedRemoteData(),
      map(data => {
        if (data.hasSucceeded) {
          return of(data);
        } else {
          of(null);
        }
      }),
    ) : of(null);
  }

  protected extractUUID(items: Item[], metadataToFollow: FollowAuthorityMetadata[], numberOfElementsToReturn?: number): string[] {
    const uuidMap = {};

    items.forEach((item) => {
      metadataToFollow.forEach((followMetadata: FollowAuthorityMetadata) => {
        if (item.entityType === followMetadata.type) {
          if (isArray(followMetadata.metadata)) {
            followMetadata.metadata.forEach((metadata) => {
              Metadata.all(item.metadata, metadata, null, null, false, environment.searchResult.followAuthorityMetadataValuesLimit)
                .filter((metadataValue: MetadataValue) => Metadata.hasValidItemAuthority(metadataValue.authority))
                .forEach((metadataValue: MetadataValue) => uuidMap[metadataValue.authority] = metadataValue);
            });
          } else {
            Metadata.all(item.metadata, followMetadata.metadata, null, null, false, environment.searchResult.followAuthorityMetadataValuesLimit)
              .filter((metadataValue: MetadataValue) => Metadata.hasValidItemAuthority(metadataValue.authority))
              .forEach((metadataValue: MetadataValue) => uuidMap[metadataValue.authority] = metadataValue);
          }
        }
      });
    });

    if (hasValue(numberOfElementsToReturn) && numberOfElementsToReturn > 0) {
      return Object.keys(uuidMap).slice(0, numberOfElementsToReturn);
    }

    return Object.keys(uuidMap);
  }
}
