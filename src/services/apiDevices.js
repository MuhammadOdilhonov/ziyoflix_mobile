import apiService from './apiService';
import * as Device from 'expo-device';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import * as Location from 'expo-location';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const DEVICE_ID_KEY = 'ziyo_flix_device_id';

// Helper to generate or retrieve persistent Device UUID
const getOrCreateDeviceId = async () => {
    try {
        let uuid = await AsyncStorage.getItem(DEVICE_ID_KEY);

        if (!uuid) {
            // Create new UUID
            try {
                uuid = Crypto.randomUUID();
            } catch (e) {
                // Fallback generator if randomUUID is not available
                uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
                    const r = Math.random() * 16 | 0;
                    const v = c === 'x' ? r : (r & 0x3 | 0x8);
                    return v.toString(16);
                });
            }

            await AsyncStorage.setItem(DEVICE_ID_KEY, uuid);
            console.log('New Device ID generated and saved:', uuid);
        }

        return uuid;
    } catch (error) {
        console.error('Error in getOrCreateDeviceId:', error);
        // Return a temporary ID in case of storage failure, so app doesn't crash
        return `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
};

// Helper to generate comprehensive device info object
const getDeviceInfo = async () => {
    try {
        // 1. Get Device Type
        let deviceType = 'desktop'; // Default fallback
        try {
            // Check based on Platform and Expo Device
            const dtype = await Device.getDeviceTypeAsync();
            if (dtype === Device.DeviceType.PHONE) deviceType = 'mobile';
            else if (dtype === Device.DeviceType.TABLET) deviceType = 'tablet';
        } catch (_) {
            if (Platform.OS === 'ios' || Platform.OS === 'android') deviceType = 'mobile';
        }

        // 2. Get OS
        const osName = Device.osName || Platform.OS || 'Unknown OS';
        const osVersion = Device.osVersion || '';
        const os = `${osName} ${osVersion}`.trim();

        // 3. Get Browser/Device Name
        let deviceModel = Device.modelName || Device.deviceName;
        if (!deviceModel) {
            try {
                deviceModel = await Device.getDeviceNameAsync();
            } catch (_) {
                deviceModel = Platform.OS === 'ios' ? 'iPhone' : 'Android Device';
            }
        }

        // 4. Get Location (Safe execution)
        let locationStr = 'Unknown';
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status === 'granted') {
                const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
                // Only reverse geocode if needed, usually consumes API quota or requires Google Maps API config in expo
                // Basic implementation:
                try {
                    const places = await Location.reverseGeocodeAsync({
                        latitude: pos.coords.latitude,
                        longitude: pos.coords.longitude
                    });
                    if (places && places.length > 0) {
                        const p = places[0];
                        const city = p.city || p.region || p.subregion;
                        const country = p.country;
                        const parts = [city, country].filter(Boolean);
                        if (parts.length) locationStr = parts.join(', ');
                    }
                } catch (geoError) {
                    console.log('Geocoding error:', geoError);
                }
            }
        } catch (e) {
            // Permission denied or other error
            console.log('Location permission/error:', e);
        }

        // 5. Construct Name Strings
        // "Chrome 120" style for browser field (using App Name for mobile)
        const browser = Constants.expoConfig?.name || 'Ziyo Flix App';

        // "Chrome 120 • Windows 11 • Tashkent" style composite name
        const deviceName = `${browser} • ${os} • ${locationStr}`;

        // 6. Get Unique ID (AsyncStorage backed)
        const deviceId = await getOrCreateDeviceId();

        return {
            device_id: deviceId,    // UUID
            device_name: deviceName,
            device_type: deviceType,
            browser: browser,
            os: os,
            location: locationStr
        };
    } catch (error) {
        console.error('Error getting device info:', error);
        return {
            device_id: await getOrCreateDeviceId(),
            device_name: `Ziyo Flix • ${Platform.OS} • Unknown`,
            device_type: 'mobile',
            browser: 'Ziyo Flix',
            os: Platform.OS || 'Unknown',
            location: 'Unknown',
        };
    }
};

export const devicesAPI = {
    // GET /devices/ - Barcha qurilmalarni oladi
    getAllDevices: async () => {
        try {
            const response = await apiService.get('/devices/');
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // POST /devices/update-activity/ - Qurilma faolligini yangilaydi
    updateActivity: async (deviceInfo = null) => {
        try {
            const info = deviceInfo || await getDeviceInfo();
            const response = await apiService.post('/devices/update-activity/', info);
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // DELETE /devices/{id}/logout/ - Joriy yoki boshqa qurilmadan chiqish (Database ID bo'yicha)
    logoutDevice: async (id) => {
        try {
            const response = await apiService.delete(`/devices/${id}/logout/`);
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // DELETE /devices/logout-all/ - Barcha qurilmalardan chiqish
    logoutAllDevices: async (currentDbId = null) => {
        try {
            const payload = currentDbId ? { current_device_id: currentDbId } : {};
            const response = await apiService.post('/devices/logout-all/', payload);
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Finds the current device Database ID using the stored UUID
    getCurrentDeviceDbId: async () => {
        try {
            const localUuid = await getOrCreateDeviceId();
            const devicesRes = await devicesAPI.getAllDevices();

            if (devicesRes.success) {
                // Handle both paginated ({ results: [...] }) and non-paginated ([...]) responses
                const devices = Array.isArray(devicesRes.data)
                    ? devicesRes.data
                    : (devicesRes.data?.results || []);

                // 1. Try exact UUID match
                let match = devices.find(d => d.device_id === localUuid);

                // 2. Fallback: Check by Device Name (since backend might not return UUID)
                if (!match) {
                    try {
                        // We need to generate the name exactly as we sent it
                        const localInfo = await getDeviceInfo();
                        if (localInfo && localInfo.device_name) {
                            match = devices.find(d => d.device_name === localInfo.device_name);
                        }
                    } catch (e) {
                        console.log('Error getting device info for matching:', e);
                    }
                }

                // 3. Fallback: Try 'is_current' flag if available
                if (!match) {
                    match = devices.find(d => d.is_current === true);
                }

                // 4. Fallback: If there is exactly one device, it must be us
                if (!match && devices.length === 1) {
                    match = devices[0];
                }

                if (!match) {
                    console.log('DEBUG: Current device not found via UUID, Name, is_current, or single-entry check.');
                    console.log('DEBUG: Local UUID:', localUuid);
                    // console.log('DEBUG: Server Devices:', JSON.stringify(devices, null, 2)); // Reduced noise
                } else {
                    console.log('DEBUG: Found device match:', match.id, '| Name:', match.device_name);
                }

                return match ? match.id : null;
            }
            return null;
        } catch (e) {
            console.error('Error finding current device ID:', e);
            return null;
        }
    },

    getDeviceInfo,
    getOrCreateDeviceId
};

export default devicesAPI;
