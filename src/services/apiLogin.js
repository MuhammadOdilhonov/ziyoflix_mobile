import AsyncStorage from '@react-native-async-storage/async-storage';
import apiService, { BaseUrl } from "./apiService";

// Login API: posts credentials, stores tokens and user, and returns payload
// Login API: posts credentials, stores tokens and user, and returns payload
export const login = async (credentials) => {
    try {
        const response = await apiService.post(`/users/login/`, credentials);
        const data = response?.data || {};
        console.log('Login response:', data);

        // Expecting: { refresh, access, user }
        if (data?.access) {
            await AsyncStorage.setItem("access", data.access);
        }
        if (data?.refresh) {
            await AsyncStorage.setItem("refresh", data.refresh);
        }
        if (data?.user) {
            await AsyncStorage.setItem("user", JSON.stringify(data.user));
        }

        // Return success response with user data
        return {
            success: true,
            data: data,
            user: data.user,
            tokens: {
                access: data.access,
                refresh: data.refresh
            },
            message: "Qaytganingizdan hursandmiz!"
        };
    } catch (error) {
        console.error('Login error:', error);

        // Handle different types of errors
        let errorMessage = "Login xatolik yuz berdi";

        if (error.response) {
            // Server responded with error status
            const status = error.response.status;
            const errorData = error.response.data;

            if (status === 401) {
                errorMessage = "Email yoki parol noto'g'ri";
            } else if (status === 400) {
                errorMessage = errorData?.message || "Ma'lumotlar noto'g'ri";
            } else if (status >= 500) {
                errorMessage = "Server xatoligi. Keyinroq urinib ko'ring";
            }
        } else if (error.request) {
            // Network error
            errorMessage = "Internet aloqasi yo'q. Wi-Fi yoki mobil internetni tekshiring";
        } else if (error.code === 'ECONNABORTED') {
            // Timeout error
            errorMessage = "So'rov vaqti tugadi. Qaytadan urinib ko'ring";
        } else if (error.message.includes('Network Error')) {
            // Network connection error
            errorMessage = "Serverga ulanib bo'lmadi. Internet aloqasini tekshiring";
        }

        return {
            success: false,
            error: errorMessage,
            message: errorMessage
        };
    }
};

export const googleAuth = async (token) => {
    try {
        const response = await apiService.post(`/users/google-auth/`, {
            token: token,
            role: "user"
        });
        const data = response?.data || {};
        console.log('Google Auth response:', data);

        if (data?.access) {
            await AsyncStorage.setItem("access", data.access);
        }
        if (data?.refresh) {
            await AsyncStorage.setItem("refresh", data.refresh);
        }
        if (data?.user) {
            await AsyncStorage.setItem("user", JSON.stringify(data.user));
        }

        return {
            success: true,
            data: data,
            user: data.user,
            created: data.created,
            tokens: {
                access: data.access,
                refresh: data.refresh
            },
            message: data.message || "Muvaffaqiyatli!"
        };
    } catch (error) {
        console.error('Google Auth error:', error);
        let errorMessage = "Google orqali kirishda xatolik yuz berdi";

        if (error.response?.data?.message) {
            errorMessage = error.response.data.message;
        }

        return {
            success: false,
            error: errorMessage,
            message: errorMessage
        };
    }
};

export default { login, googleAuth };


