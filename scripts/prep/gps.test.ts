import assert from 'node:assert/strict';
import { gpsEnvironment } from './gps';

assert.deepEqual(gpsEnvironment(), {
  EXPO_PUBLIC_GPS_LOCATION_ENHANCED: 'false',
  EXPO_PUBLIC_GPS_PLACE_NAME_DISTANCE_KM: '1',
  EXPO_PUBLIC_GPS_NEAR_PLACE_DISTANCE_KM: '5',
});
assert.deepEqual(Object.values(gpsEnvironment({ enabled: true, place_name_distance_km: 1, near_place_distance_km: 5 })), ['true', '1', '5']);
assert.deepEqual(Object.values(gpsEnvironment({ enabled: false, place_name_distance_km: 2, near_place_distance_km: 8 })), ['false', '2', '8']);
console.log('GPS configuration tests passed');
