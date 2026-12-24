// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import apiService, { SESSION_EXPIRED_EVENT, bumpAuthGeneration } from './apiService';
import * as Device from 'expo-device';
import * as Location from 'expo-location';
import { Platform, DeviceEventEmitter } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import uuidLib from 'react-native-uuid';
import { APP_NAME } from '../config';

const DEVICE_ID_KEY = 'ziyo_flix_device_id';
const DEVICE_DB_ID_KEY = 'ziyo_flix_device_db_id';

let verifySessionPromise = null;
let lastActivitySyncAt = 0;
let lastKickoutHandledAt = 0;

function generateUuidV4(): string {
    try {
        return String(uuidLib.v4());
    } catch (_) {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }
}

// Helper to generate or retrieve persistent Device UUID
const getOrCreateDeviceId = async () => {
    try {
        let uuid = await AsyncStorage.getItem(DEVICE_ID_KEY);

        if (!uuid) {
            uuid = generateUuidV4();
            await AsyncStorage.setItem(DEVICE_ID_KEY, uuid);
            console.log('New Device ID generated and saved:', uuid);
        }

        return uuid;
    } catch (error) {
        console.warn('Error in getOrCreateDeviceId:', error);
        return `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
};

const rotateDeviceId = async () => {
    const nextUuid = generateUuidV4();
    try {
        await AsyncStorage.setItem(DEVICE_ID_KEY, nextUuid);
        await AsyncStorage.removeItem(DEVICE_DB_ID_KEY);
    } catch (error) {
        console.warn('Error rotating device id:', error);
    }
    return nextUuid;
};

// Get current coordinates as a Promise (expo-location)
const getCoordsSafe = async () => {
    try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') return null;
        const pos = await Location.getLastKnownPositionAsync();
        return pos?.coords || null;
    } catch (e) {
        return null;
    }
};

// Helper to generate comprehensive device info object
const getDeviceInfo = async () => {
    try {
        // 1. Get Device Type (expo-device)
        let deviceType = 'desktop';
        try {
            if (Device.deviceType === Device.DeviceType.PHONE) deviceType = 'mobile';
            else if (Device.deviceType === Device.DeviceType.TABLET) deviceType = 'tablet';
            else if (Platform.OS === 'ios' || Platform.OS === 'android') deviceType = 'mobile';
        } catch (_) {
            if (Platform.OS === 'ios' || Platform.OS === 'android') deviceType = 'mobile';
        }

        // 2. Get OS
        const osName = Device.osName || Platform.OS || 'Unknown OS';
        const osVersion = Device.osVersion || String(Platform.Version || '');
        const os = `${osName} ${osVersion}`.trim();

        // 3. Get Device Model/Name
        let deviceModel = Device.modelName;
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
        console.warn('Error getting device info:', error);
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

    // Verify current device is still active on backend without resurrecting kicked sessions
    verifyDeviceSession: async ({ syncActivity = false, registerIfMissing = false } = {}) => {
        const accessToken = await AsyncStorage.getItem('access');
        if (!accessToken) {
            return { success: false, active: false };
        }
        if (verifySessionPromise) {
            return verifySessionPromise;
        }

        verifySessionPromise = (async () => {
            try {
                const response = await apiService.get('/devices/');
                const list = Array.isArray(response.data)
                    ? response.data
                    : (response.data?.results || []);
                const localUuid = await getOrCreateDeviceId();
                const storedDbId = await AsyncStorage.getItem(DEVICE_DB_ID_KEY);
                const matched = list.find((d) => d.device_id === localUuid);

                if (matched) {
                    if (matched.id) {
                        await AsyncStorage.setItem(DEVICE_DB_ID_KEY, String(matched.id));
                    }
                    const now = Date.now();
                    if (syncActivity || now - lastActivitySyncAt >= 45000) {
                        lastActivitySyncAt = now;
                        const info = await getDeviceInfo();
                        const actRes = await apiService.post('/devices/update-activity/', info);
                        if (actRes?.data?.id) {
                            await AsyncStorage.setItem(DEVICE_DB_ID_KEY, String(actRes.data.id));
                        }
                    }
                    return { success: true, active: true, data: matched };
                }

                if (storedDbId && !registerIfMissing) {
                    // Device was previously registered and no longer exists in GET /devices/ -> kicked out
                    await devicesAPI.forceLocalLogoutFromKickout(
                        'Ushbu qurilma boshqa qurilma orqali tizimdan chiqarildi.'
                    );
                    return { success: false, active: false, kicked: true };
                }

                // Initial registration fallback when DB ID was not yet saved on auth
                lastActivitySyncAt = Date.now();
                const info = await getDeviceInfo();
                const actRes = await apiService.post('/devices/update-activity/', info);
                if (actRes?.data?.id) {
                    await AsyncStorage.setItem(DEVICE_DB_ID_KEY, String(actRes.data.id));
                }
                return { success: true, active: true, data: actRes.data };
            } catch (error) {
                const status = error?.response?.status;
                if (status === 401 || status === 403) {
                    await devicesAPI.forceLocalLogoutFromKickout(
                        'Ushbu qurilma boshqa qurilma orqali tizimdan chiqarildi.'
                    );
                    return { success: false, active: false, kicked: true };
                }
                return { success: false, active: true, transientError: true };
            } finally {
                verifySessionPromise = null;
            }
        })();

        return verifySessionPromise;
    },

    forceLocalLogoutFromKickout: async (message = 'Ushbu qurilma boshqa qurilma orqali tizimdan chiqarildi.') => {
        const now = Date.now();
        if (now - lastKickoutHandledAt < 1500) {
            return;
        }
        lastKickoutHandledAt = now;
        bumpAuthGeneration();
        verifySessionPromise = null;
        await AsyncStorage.multiRemove(['access', 'refresh', 'user', DEVICE_DB_ID_KEY]);
        await rotateDeviceId();
        DeviceEventEmitter.emit(SESSION_EXPIRED_EVENT, {
            kicked: true,
            message,
        });
    },

    rotateDeviceId,

    // POST /devices/update-activity/ - Qurilma faolligini yangilaydi
    updateActivity: async (deviceInfo = null, { forceRegister = false } = {}) => {
        try {
            if (forceRegister) {
                const info = deviceInfo || await getDeviceInfo();
                const response = await apiService.post('/devices/update-activity/', info);
                if (response?.data?.id) {
                    await AsyncStorage.setItem(DEVICE_DB_ID_KEY, String(response.data.id));
                }
                lastActivitySyncAt = Date.now();
                return { success: true, data: response.data };
            }
            return await devicesAPI.verifyDeviceSession({ syncActivity: true, registerIfMissing: false });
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
            console.warn('Error finding current device ID:', e);
            return null;
        }
    },

    getDeviceInfo,
    getOrCreateDeviceId
};

export default devicesAPI;
