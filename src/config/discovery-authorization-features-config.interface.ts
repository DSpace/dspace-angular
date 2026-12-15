/**
 * The authorization feature IDs (e.g. 'canEditItem') to prefetch, keyed by the object's unique type
 * (e.g. 'core.item', 'submission.workspaceitem').
 */
export interface AuthorizationFeaturesConfig {
  [uniqueType: string]: string[];
}

/**
 * The {@link AuthorizationFeaturesConfig} to apply to the results of each discovery configuration, keyed by
 * the discovery configuration name. The 'default' entry is used for configurations without an explicit entry.
 */
export interface DiscoveryAuthorizationFeaturesConfig {
  [configuration: string]: AuthorizationFeaturesConfig;
}
