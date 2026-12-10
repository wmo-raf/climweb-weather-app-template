import assert from 'node:assert/strict';
import { gpsEnvironment } from './gps';

assert.deepEqual(gpsEnvironment(), {
  EXPO_PUBLIC_GPS_PLACE_NAME_DISTANCE_KM: '1',
  EXPO_PUBLIC_GPS_NEAR_PLACE_DISTANCE_KM: '5',
});
assert.deepEqual(Object.values(gpsEnvironment({ place_name_distance_km: 1, near_place_distance_km: 5 })), ['1', '5']);
assert.deepEqual(Object.values(gpsEnvironment({ place_name_distance_km: 2, near_place_distance_km: 8 })), ['2', '8']);
console.log('GPS configuration tests passed');
