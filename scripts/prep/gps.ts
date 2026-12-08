export interface GpsLocationConfig {
  enabled: boolean;
  place_name_distance_km: number;
  near_place_distance_km: number;
}

/** Optional country-side opt-in; older country configurations keep legacy GPS behavior. */
export function gpsEnvironment(config?: GpsLocationConfig): Record<string, string> {
  return {
    EXPO_PUBLIC_GPS_LOCATION_ENHANCED: String(config?.enabled ?? false),
    EXPO_PUBLIC_GPS_PLACE_NAME_DISTANCE_KM: String(config?.place_name_distance_km ?? 1),
    EXPO_PUBLIC_GPS_NEAR_PLACE_DISTANCE_KM: String(config?.near_place_distance_km ?? 5),
  };
}
