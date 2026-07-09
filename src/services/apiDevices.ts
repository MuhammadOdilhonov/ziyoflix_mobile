// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import apiService from './apiService';
import DeviceInfo from 'react-native-device-info';
import Geolocation from '@react-native-community/geolocation';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import uuidLib from 'react-native-uuid';
import { APP_NAME } from '../config';

const DEVICE_ID_KEY = 'ziyo_flix_device_id';

// Helper to generate or retrieve persistent Device UUID
const getOrCreateDeviceId = async () => {
    try {
        let uuid = await AsyncStorage.getItem(DEVICE_ID_KEY);

        if (!uuid) {
            // Create new UUID
            try {
                uuid = String(uuidLib.v4());
            } catch (e) {
                // Fallback generator if uuid lib is not available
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

// Get current coordinates as a Promise (callback-based Geolocation -> Promise)
const getCoordsSafe = () =>
    new Promise((resolve) => {
        try {
            Geolocation.getCurrentPosition(
                (pos) => resolve(pos?.coords || null),
                () => resolve(null),
                { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
            );
        } catch (e) {
            resolve(null);
        }
    });

// Helper to generate comprehensive device info object
const getDeviceInfo = async () => {
    try {
        // 1. Get Device Type (react-native-device-info)
        let deviceType = 'desktop'; // Default fallback
        try {
            const dtype = DeviceInfo.getDeviceType(); // 'Handset' | 'Tablet' | 'Tv' | 'Desktop' | 'unknown'
            if (dtype === 'Handset') deviceType = 'mobile';
            else if (dtype === 'Tablet') deviceType = 'tablet';
            else if (Platform.OS === 'ios' || Platform.OS === 'android') deviceType = 'mobile';
        } catch (_) {
            if (Platform.OS === 'ios' || Platform.OS === 'android') deviceType = 'mobile';
        }

        // 2. Get OS
        const osName = DeviceInfo.getSystemName() || Platform.OS || 'Unknown OS';
        const osVersion = DeviceInfo.getSystemVersion() || '';
        const os = `${osName} ${osVersion}`.trim();

        // 3. Get Device Model/Name
        let deviceModel = DeviceInfo.getModel();
        if (!deviceModel) {
            deviceModel = Platform.OS === 'ios' ? 'iPhone' : 'Android Device';
        }

        // 4. Get Location (Safe execution — coordinates only)
        let locationStr = 'Unknown';
        try {
            const coords = await getCoordsSafe();
            if (coords) {
                locationStr = `${coords.latitude.toFixed(3)}, ${coords.longitude.toFixed(3)}`;
            }
        } catch (e) {
            console.log('Location error:', e);
        }

        // 5. Construct Name Strings
        // App name used as the "browser" field for mobile
        const browser = APP_NAME || 'Ziyo Flix App';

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
