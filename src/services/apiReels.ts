// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import apiService, { BaseUrlReels } from "./apiService"
import AsyncStorage from '@react-native-async-storage/async-storage'

export const getRandomFeed = async ({ page = 1, seed, next, useCache = true }) => {
    let url

    if (next) {
        // Agar next URL mavjud bo'lsa, uni ishlatish
        url = next

        // Agar next URL da seed yo'q bo'lsa va bizda seed mavjud bo'lsa, qo'shamiz
        if (seed && !next.includes("seed=")) {
            const separator = next.includes("?") ? "&" : "?"
            url = `${next}${separator}seed=${encodeURIComponent(String(seed))}`
        }
    } else {
        // Yangi so'rov uchun parametrlar tuzish
        const params = new URLSearchParams()
        if (page) params.append("page", String(page))
        if (seed) params.append("seed", String(seed))

        const queryString = params.toString()
        url = `/reel/random-feed/${queryString ? `?${queryString}` : ""}`
    }

    // Cache key yaratish
    const cacheKey = `reels_${url.replace(/[^a-zA-Z0-9]/g, '_')}`

    // Cache'dan ma'lumot olishga harakat qilish
    if (useCache && page === 1) {
        try {
            const cachedData = await AsyncStorage.getItem(cacheKey)
            if (cachedData) {
                const parsed = JSON.parse(cachedData)
                const now = Date.now()
                // Cache 5 daqiqa davomida amal qiladi
                if (now - parsed.timestamp < 5 * 60 * 1000) {
                    console.log('Reels data loaded from cache')
                    return parsed.data
                }
            }
        } catch (cacheError) {
            console.warn('Cache read error:', cacheError)
        }
    }

    try {
        const response = await apiService.get(url)
        const data = response?.data || {}

        // Ma'lumotlarni cache'ga saqlash (faqat birinchi sahifa uchun)
        if (useCache && page === 1 && data.results && data.results.length > 0) {
            try {
                const cacheData = {
                    data: data,
                    timestamp: Date.now()
                }
                await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData))
                console.log('Reels data cached successfully')
            } catch (cacheError) {
                console.warn('Cache write error:', cacheError)
            }
        }

        return data
    } catch (error) {
        console.error("API request failed:", error)

        // Agar API ishlamasa, cache'dan ma'lumot qaytarish
        if (useCache) {
            try {
                const cachedData = await AsyncStorage.getItem(cacheKey)
                if (cachedData) {
                    const parsed = JSON.parse(cachedData)
                    console.log('Returning cached data due to API error')
                    return parsed.data
                }
            } catch (cacheError) {
                console.warn('Cache fallback error:', cacheError)
            }
        }

        return { results: [], next: null, seed: null }
    }
}

// DIQQAT: hls_url allaqachon to'liq URL bo'lishi kerak (BaseUrl bilan)
// Agar kerak bo'lsa, faqat avatar uchun BaseUrl qo'shamiz
export const buildHlsUrl = (path) => {
    if (!path) return ""

    // Agar to'liq URL bo'lsa, o'zini qaytaramiz
    if (path.startsWith("http://") || path.startsWith("https://")) {
        return path
    }

    // Agar nisbiy path bo'lsa, BaseUrl qo'shamiz
    if (path.startsWith("/")) {
        return `${BaseUrlReels}${path}`
    }

    // Boshqa holatlarda BaseUrl + path
    return `${BaseUrlReels}/${path}`
}

// Like/Unlike a reel. Requires auth. Returns { message, likes_count }
export const toggleLikeReel = async (reelId) => {
    const access = await AsyncStorage.getItem("access")
    if (!access) {
        const err = new Error("Unauthorized")
        err.code = "UNAUTHORIZED"
        throw err
    }
    try {
        const { data } = await apiService.post(`/reel/${encodeURIComponent(String(reelId))}/like/`)
        return data
    } catch (error) {
        console.error("toggleLikeReel error:", error)
        throw error
    }
}

// Save/Unsave a reel. Requires auth. Returns { saved: boolean }
export const toggleSaveReel = async (reelId, isSaved) => {
    const access = await AsyncStorage.getItem("access")
    if (!access) {
        const err = new Error("Unauthorized")
        err.code = "UNAUTHORIZED"
        throw err
    }
    try {
        let data
        if (isSaved) {
            const response = await apiService.delete(`/reel/${encodeURIComponent(String(reelId))}/save/`)
            data = response.data
        } else {
            const response = await apiService.post(`/reel/${encodeURIComponent(String(reelId))}/save/`)
            data = response.data
        }
        return data
    } catch (error) {
        console.error("toggleSaveReel error:", error)
        throw error
    }
}

export default { getRandomFeed, buildHlsUrl, toggleLikeReel, toggleSaveReel }