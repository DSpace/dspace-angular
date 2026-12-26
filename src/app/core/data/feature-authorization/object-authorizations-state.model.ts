/**
 * Whether each requested feature is granted on an object, keyed by feature ID
 */
export interface ObjectAuthorizationFeaturesMap {
  [featureId: string]: boolean;
}

/**
 * The {@link ObjectAuthorizationFeaturesMap} of each requested object, keyed by the object's self link
 */
export interface ObjectAuthorizationsState {
  [objectSelf: string]: ObjectAuthorizationFeaturesMap;
}
