// @ts-nocheck
import apiService from './apiService';

export const walletPurchaseAPI = {
  getBalance: async () => {
    try {
      const response = await apiService.get('/wallet/balance/');
      return response.data;
    } catch (error) {
      return {
        balance: '0',
        currency: 'FixCoin',
      };
    }
  },

  purchaseCourse: async (courseId) => {
    const response = await apiService.post('/wallet/purchase-course/', {
      course_id: courseId,
    });
    return response.data;
  },

  purchaseCourseType: async (courseTypeId) => {
    const response = await apiService.post('/wallet/purchase-course-type/', {
      course_type_id: courseTypeId,
    });
    return response.data;
  },
};

export default walletPurchaseAPI;
