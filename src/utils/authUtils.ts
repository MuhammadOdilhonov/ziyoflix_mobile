// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

export const checkLogin = async (navigation) => {
    try {
        const token = await AsyncStorage.getItem("access");
        if (!token) {
            // User not logged in - Redirect immediately as requested
            // "srazi loginga otib yubor shuni qilib ber so'rab o'tirma modalda"
            // "srazi loginga otib yubor shuni qilib ber so'rab o'tirma modalda"
            navigation.navigate('Login');
            return false;
        }
        return true;
    } catch (error) {
        console.error("Auth check error:", error);
        return false;
    }
};

export const checkLoginWithModal = async (navigation, message = "Davom etish uchun tizimga kiring") => {
    try {
        const token = await AsyncStorage.getItem("access");
        if (!token) {
            Alert.alert(
                "Tizimga kiring",
                message,
                [
                    {
                        text: "Kirish",
                        onPress: () => navigation.navigate('Login')
                    },
                    {
                        text: "Bekor qilish",
                        style: "cancel"
                    }
                ]
            );
            return false;
        }
        return true;
    } catch (error) {
        console.error("Auth check error:", error);
        return false;
    }
};
