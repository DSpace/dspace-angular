import { Config } from './config.interface';
import { DiscoveryAuthorizationFeaturesConfig } from './discovery-authorization-features-config.interface';
import { FollowAuthorityMetadata } from './search-follow-metadata.interface';

export interface SearchResultConfig extends Config {
  authorMetadata: string[];
  followAuthorityMetadata: FollowAuthorityMetadata[];
  followAuthorityMaxItemLimit: number;
  followAuthorityMetadataValuesLimit: number;
  discoveryAuthorizationFeaturesConfig: DiscoveryAuthorizationFeaturesConfig;
}
