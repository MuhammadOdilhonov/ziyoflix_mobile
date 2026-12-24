// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import apiService from "./apiService"
import AsyncStorage from '@react-native-async-storage/async-storage'

// GET /saved-reels/
export const getSavedReels = async () => {
    const access = await AsyncStorage.getItem("access")
    if (!access) {
        const err = new Error("Unauthorized")
        err.code = "UNAUTHORIZED"
        throw err
    }
    try {
        const { data } = await apiService.get('/saved-reels/')
        // Expected: { saved_reels: [...] }
        return data
    } catch (error) {
        console.warn("getSavedReels error:", error)
        throw error
    }
}

// GET /likes-comments/
export const getLikesAndComments = async () => {
    const access = await AsyncStorage.getItem("access")
    if (!access) {
        const err = new Error("Unauthorized")
        err.code = "UNAUTHORIZED"
        throw err
    }
    try {
        const { data } = await apiService.get('/likes-comments/')
        // Expected: { likes: [...], comments: [...] }
        return data
    } catch (error) {
        console.warn("getLikesAndComments error:", error)
        throw error
    }
}

// GET /reels/{reel_id}/
export const getReelById = async (reelId) => {
    try {
        const { data } = await apiService.get(`/reels/${encodeURIComponent(String(reelId))}/`)
        // Expected: { id, title, caption, hls_playlist_url, ... }
        return data
    } catch (error) {
        console.warn("getReelById error:", error)
        throw error
    }
}

// GET /submitted-assignments/
export const getSubmittedAssignments = async () => {
    const access = await AsyncStorage.getItem("access")
    if (!access) {
        const err = new Error("Unauthorized")
        err.code = "UNAUTHORIZED"
        throw err
    }
    try {
        const { data } = await apiService.get('/submitted-assignments/')
        // Expected: { submissions: [...] }
        return data
    } catch (error) {
        console.warn("getSubmittedAssignments error:", error)
        throw error
    }
}

// GET /test-results/
export const getTestResults = async () => {
    const access = await AsyncStorage.getItem("access")
    if (!access) {
        const err = new Error("Unauthorized")
        err.code = "UNAUTHORIZED"
        throw err
    }
    try {
        const { data } = await apiService.get('/test-results/')
        // Expected: { results: [...] }
        return data
    } catch (error) {
        console.warn("getTestResults error:", error)
        throw error
    }
}

// GET /wallet/balance/
export const getWalletBalance = async () => {
    const access = await AsyncStorage.getItem("access")
    if (!access) {
        const err = new Error("Unauthorized")
        err.code = "UNAUTHORIZED"
        throw err
    }
    try {
        const { data } = await apiService.get('/wallet/balance/')
        // Expected: { balance, calculated_balance, currency, debug }
        return data
    } catch (error) {
        if (error?.response?.status !== 401) {
            console.warn("getWalletBalance error:", error)
        }
        throw error
    }
}

// GET /wallet/transactions/?limit=10&offset=0
export const getWalletTransactions = async (limit = 10, offset = 0) => {
    const access = await AsyncStorage.getItem("access")
    if (!access) {
        const err = new Error("Unauthorized")
        err.code = "UNAUTHORIZED"
        throw err
    }
    try {
        const { data } = await apiService.get(`/wallet/transactions/?limit=${limit}&offset=${offset}`)
        // Expected: { transactions: [...], count }
        return data
    } catch (error) {
        console.warn("getWalletTransactions error:", error)
        throw error
    }
}

// GET /submitted-assignments/{submission_id}/
export const getSubmissionDetail = async (submissionId) => {
    const access = await AsyncStorage.getItem("access")
    if (!access) {
        const err = new Error("Unauthorized")
        err.code = "UNAUTHORIZED"
        throw err
    }
    try {
        const { data } = await apiService.get(`/submitted-assignments/${encodeURIComponent(String(submissionId))}/`)
        return data
    } catch (error) {
        console.warn("getSubmissionDetail error:", error)
        throw error
    }
}

// GET /test-result/{result_id}/
export const getTestResultDetail = async (resultId) => {
    const access = await AsyncStorage.getItem("access")
    if (!access) {
        const err = new Error("Unauthorized")
        err.code = "UNAUTHORIZED"
        throw err
    }
    try {
        const { data } = await apiService.get(`/test-result/${encodeURIComponent(String(resultId))}/`)
        return data
    } catch (error) {
        console.warn("getTestResultDetail error:", error)
        throw error
    }
}

// GET /purchases/
export const getPurchases = async () => {
    const access = await AsyncStorage.getItem("access")
    if (!access) {
        const err = new Error("Unauthorized")
        err.code = "UNAUTHORIZED"
        throw err
    }
    try {
        const { data } = await apiService.get('/purchases/')
        // Expected: { courses: [...], course_types: [...] }
        return data
    } catch (error) {
        console.warn("getPurchases error:", error)
        throw error
    }
}

// GET /user/certificates/
export const getUserCertificates = async () => {
    const access = await AsyncStorage.getItem("access")
    if (!access) {
        const err = new Error("Unauthorized")
        err.code = "UNAUTHORIZED"
        throw err
    }
    try {
        const { data } = await apiService.get('/user/certificates/')
        // Expected: { certificates: [...] } yoki to'g'ridan-to'g'ri massiv
        return data
    } catch (error) {
        console.warn("getUserCertificates error:", error)
        throw error
    }
}

export default { getSavedReels, getLikesAndComments, getReelById, getSubmittedAssignments, getTestResults, getWalletBalance, getWalletTransactions, getSubmissionDetail, getTestResultDetail, getPurchases, getUserCertificates }
