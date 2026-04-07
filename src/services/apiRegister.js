import AsyncStorage from '@react-native-async-storage/async-storage';
import apiService from "./apiService";

// Signup user and store tokens + user in AsyncStorage
// Expected payload: { username, email, password, role, first_name, last_name }
export const register = async (payload) => {
    try {
        const response = await apiService.post(`/users/signup/`, payload);
        const data = response?.data || {};
        console.log('Register response:', data);

        // Expecting: { message, refresh, access, user }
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
            message: "Ro'yxatdan o'tganingizdan hursandmiz!"
        };
    } catch (error) {
        console.error('Register error:', error);
        
        // Handle different types of errors
        let errorMessage = "Ro'yxatdan o'tishda xatolik yuz berdi";
        
        if (error.response) {
            // Server responded with error status
            const status = error.response.status;
            const errorData = error.response.data;
            
            if (status === 400) {
                // Handle validation errors
                if (errorData?.username) {
                    errorMessage = "Bu username allaqachon mavjud";
                } else if (errorData?.email) {
                    errorMessage = "Bu email allaqachon ro'yxatdan o'tgan";
                } else if (errorData?.password) {
                    errorMessage = "Parol juda oddiy yoki qisqa";
                } else {
                    errorMessage = errorData?.message || "Ma'lumotlar noto'g'ri";
                }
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

export default { register };


