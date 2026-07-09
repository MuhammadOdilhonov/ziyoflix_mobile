// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import apiService, { BaseUrlReels } from "./apiService"
import AsyncStorage from '@react-native-async-storage/async-storage'

// Build absolute media URLs (e.g., avatars)
export const buildMediaUrl = (path) => {
    if (!path) return ""
    if (path.startsWith("http")) return path
    return `${BaseUrlReels}${path}`
}

// Normalize nested comment structure
const normalizeComment = (comment) => ({
    ...comment,
    user: { ...comment.user, avatar: buildMediaUrl(comment?.user?.avatar) },
    replies: (comment?.replies || []).map((r) => normalizeComment(r)),
})

// Fetch comments with pagination support.
// First page: fetchComments(reelId)
// Next page: fetchComments(reelId, nextUrl)
export const fetchComments = async (reelId, nextUrl = null, useCache = true) => {
    const url = nextUrl || `/reel/${encodeURIComponent(String(reelId))}/comments/`
    const cacheKey = `comments_${reelId}_${nextUrl ? 'page' : 'first'}`
    
    // Cache'dan ma'lumot olishga harakat qilish (faqat birinchi sahifa uchun)
    if (useCache && !nextUrl) {
        try {
            const cachedData = await AsyncStorage.getItem(cacheKey)
            if (cachedData) {
                const parsed = JSON.parse(cachedData)
                const now = Date.now()
                // Cache 3 daqiqa davomida amal qiladi
                if (now - parsed.timestamp < 3 * 60 * 1000) {
                    console.log('Comments data loaded from cache')
                    return parsed.data
                }
            }
        } catch (cacheError) {
            console.warn('Comments cache read error:', cacheError)
        }
    }
    
    try {
        const { data } = await apiService.get(url)
        const processedData = {
            ...data,
            results: (data?.results || []).map((c) => normalizeComment(c)),
        }
        
        // Ma'lumotlarni cache'ga saqlash (faqat birinchi sahifa uchun)
        if (useCache && !nextUrl && processedData.results && processedData.results.length > 0) {
            try {
                const cacheData = {
                    data: processedData,
                    timestamp: Date.now()
                }
                await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData))
                console.log('Comments data cached successfully')
            } catch (cacheError) {
                console.warn('Comments cache write error:', cacheError)
            }
        }
        
        return processedData
    } catch (error) {
        console.error("fetchComments error:", error)
        
        // Agar API ishlamasa, cache'dan ma'lumot qaytarish
        if (useCache && !nextUrl) {
            try {
                const cachedData = await AsyncStorage.getItem(cacheKey)
                if (cachedData) {
                    const parsed = JSON.parse(cachedData)
                    console.log('Returning cached comments due to API error')
                    return parsed.data
                }
            } catch (cacheError) {
                console.warn('Comments cache fallback error:', cacheError)
            }
        }
        
        return { count: 0, next: null, previous: null, results: [] }
    }
}

// Cache invalidation function
export const invalidateCommentsCache = async (reelId) => {
    try {
        const cacheKey = `comments_${reelId}_first`
        await AsyncStorage.removeItem(cacheKey)
        console.log('Comments cache invalidated for reel:', reelId)
    } catch (error) {
        console.warn('Cache invalidation error:', error)
    }
}

// Post a comment on a reel. Requires auth (access token in AsyncStorage).
// body: { text } or { text, parent_id }
export const postComment = async (reelId, body) => {
    const access = await AsyncStorage.getItem("access")
    if (!access) {
        const err = new Error("Unauthorized")
        err.code = "UNAUTHORIZED"
        throw err
    }
    try {
        const { data } = await apiService.post(`/reel/${encodeURIComponent(String(reelId))}/comments/`, body)
        
        // Cache'ni yangilash - yangi comment qo'shilgandan keyin
        await invalidateCommentsCache(reelId)
        
        return normalizeComment(data)
    } catch (error) {
        console.error("postComment error:", error)
        throw error
    }
}

export default { fetchComments, postComment, buildMediaUrl, invalidateCommentsCache }


