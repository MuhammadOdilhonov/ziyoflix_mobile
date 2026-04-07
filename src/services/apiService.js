import axios from "axios";
import AsyncStorage from '@react-native-async-storage/async-storage';

// // local server
// export const BaseUrl = "http://10.10.7.11:8001/api" // To'g'ri URLni tekshiring
// export const BaseUrlReels = "http://10.10.7.11:8001"

// remote server
// export const BaseUrl = "http://159.198.77.122:8000/api" // To'g'ri URLni tekshiring
// export const BaseUrlReels = "http://159.198.77.122:8000"

// org server
export const BaseUrl = "https://ziyo-flix-service.uz/api" // To'g'ri URLni tekshiring
export const BaseUrlReels = "https://ziyo-flix-service.uz"

const apiService = axios.create({
    baseURL: BaseUrl,
    timeout: 30000, // 30 sekund timeout
    headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
    },
});

// Request interceptor: attach Authorization header if access token exists
apiService.interceptors.request.use(
    async (config) => {
        try {
            const accessToken = await AsyncStorage.getItem("access");

            // Faqat token bo'lsa qo'shamiz
            if (accessToken) {
                config.headers = config.headers || {};
                config.headers["Authorization"] = `Bearer ${accessToken}`;
            }
        } catch (error) {
            // AsyncStorage not available or parse error, ignore
            console.error('Error getting access token:', error);
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor: handle token refresh and network errors
apiService.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // Handle network errors
        if (error.code === 'ECONNABORTED') {
            console.error('Request timeout:', error.message);
            error.message = 'So\'rov vaqti tugadi. Internetni tekshiring.';
            return Promise.reject(error);
        }

        if (error.message === 'Network Error') {
            console.error('Network Error:', error);
            error.message = 'Internet aloqasi yo\'q. Internetni tekshiring.';
            return Promise.reject(error);
        }

        // Handle 401 errors (token refresh)
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            try {
                const refreshToken = await AsyncStorage.getItem("refresh");
                if (refreshToken) {
                    const response = await axios.post(`${BaseUrl}/token/refresh/`, {
                        refresh: refreshToken
                    });

                    const { access } = response.data;
                    await AsyncStorage.setItem("access", access);

                    // Retry original request with new token
                    originalRequest.headers["Authorization"] = `Bearer ${access}`;
                    return apiService(originalRequest);
                }
            } catch (refreshError) {
                // Refresh failed, clear tokens and redirect to login
                await AsyncStorage.multiRemove(["access", "refresh", "user"]);
                console.error('Token refresh failed:', refreshError);
            }
        }

        // Handle other HTTP errors
        if (error.response) {
            console.error('HTTP Error:', error.response.status, error.response.data);
        }

        return Promise.reject(error);
    }
);

// Test server connection
export const testConnection = async () => {
    try {
        console.log('Testing connection to:', BaseUrl);
        const response = await axios.get(`${BaseUrl}/`, { timeout: 10000 });
        console.log('Connection test successful:', response.status);
        return { success: true, status: response.status };
    } catch (error) {
        console.error('Connection test failed:', error.message);
        if (error.code === 'ECONNABORTED') {
            return { success: false, error: 'Timeout - Server javob bermadi' };
        } else if (error.message === 'Network Error') {
            return { success: false, error: 'Network Error - Server topilmadi' };
        }
        return { success: false, error: error.message };
    }
};

// Method helpers for easier usage
export const GET = (url, config) => apiService.get(url, config).then(res => res.data);
export const POST = (url, data, config) => apiService.post(url, data, config).then(res => res.data);
export const PUT = (url, data, config) => apiService.put(url, data, config).then(res => res.data);
export const PATCH = (url, data, config) => apiService.patch(url, data, config).then(res => res.data);
export const DELETE = (url, config) => apiService.delete(url, config).then(res => res.data);

export default apiService;
