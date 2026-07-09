// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import apiService from './apiService';

export const profileSettingsAPI = {
    // GET /profile/
    getProfile: async () => {
        try {
            const response = await apiService.get('/profile/');
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // GET /users/generate-slug/?name=...
    generateSlug: async (name) => {
        try {
            const response = await apiService.get('/users/generate-slug/', { params: { name } });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    updateProfile: async (data) => {
        try {
            // Build FormData since backend rejects application/json (415)
            const fd = new FormData();
            const payload = {
                first_name: data.first_name,
                last_name: data.last_name,
                username: data.username,
                email: data.email,
                phone: data.phone,
                location: data.location,
                birth_date: data.birth_date,
                slug_profile_name: data.slug_profile_name,
            };
            Object.entries(payload).forEach(([k, v]) => {
                if (v !== undefined && v !== null) fd.append(k, String(v));
            });

            // Handle avatar upload if provided
            if (data.avatar && data.avatar.startsWith('file://')) {
                const uriParts = data.avatar.split('.');
                const fileType = uriParts[uriParts.length - 1];
                fd.append('avatar', {
                    uri: data.avatar,
                    name: `avatar.${fileType}`,
                    type: `image/${fileType}`,
                });
            }

            let response;
            try {
                // Prefer PUT per backend spec
                response = await apiService.put('/profile/', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
            } catch (err) {
                if (err?.response?.status === 405 || err?.response?.status === 404) {
                    // Fallback to POST when PUT is not allowed or resource not found
                    response = await apiService.post('/profile/', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                } else {
                    throw err;
                }
            }
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },
};

export default profileSettingsAPI;
