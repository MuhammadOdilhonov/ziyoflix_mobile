// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import { GET } from './apiService';

export const getHomepageCourses = async () => {
    try {
        const response = await GET('/homepage/courses/');
        return response;
    } catch (error) {
        console.error('Error fetching homepage courses:', error);
        throw error;
    }
};
