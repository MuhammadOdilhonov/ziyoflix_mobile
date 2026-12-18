// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import apiService, { BaseUrlReels } from "./apiService"
import AsyncStorage from '@react-native-async-storage/async-storage'

function normalizeFeedData(data) {
    if (!data || !Array.isArray(data.results)) return data || { results: [], next: null, seed: null };
    return {
        ...data,
        results: data.results.map((r) => ({
            ...r,
            hls_url: buildHlsUrl(r.hls_url),
            poster: buildHlsUrl(r.poster),
            user: r.user ? { ...r.user, avatar: buildHlsUrl(r.user.avatar) } : r.user,
        })),
    };
}

export const getRandomFeed = async ({ page = 1, seed, next, useCache = true }) => {
    let url

    if (next) {
        url = next
        if (seed && !next.includes("seed=")) {
            const separator = next.includes("?") ? "&" : "?"
            url = `${next}${separator}seed=${encodeURIComponent(String(seed))}`
        }
    } else {
        const params = new URLSearchParams()
        if (page) params.append("page", String(page))
        if (seed) params.append("seed", String(seed))

        const queryString = params.toString()
        url = `/reel/random-feed/${queryString ? `?${queryString}` : ""}`
    }

    const cacheKey = `reels_${BaseUrlReels.replace(/[^a-zA-Z0-9]/g, '_')}_${url.replace(/[^a-zA-Z0-9]/g, '_')}`

    if (useCache && page === 1) {
        try {
            const cachedData = await AsyncStorage.getItem(cacheKey)
            if (cachedData) {
                const parsed = JSON.parse(cachedData)
                const now = Date.now()
                if (now - parsed.timestamp < 5 * 60 * 1000) {
                    return normalizeFeedData(parsed.data)
                }
            }
        } catch (cacheError) {
            console.warn('Cache read error:', cacheError)
        }
    }

    try {
        const response = await apiService.get(url)
        const data = normalizeFeedData(response?.data || {})

        if (useCache && page === 1 && data.results && data.results.length > 0) {
            try {
                await AsyncStorage.setItem(cacheKey, JSON.stringify({ data, timestamp: Date.now() }))
            } catch (cacheError) {
                console.warn('Cache write error:', cacheError)
            }
        }

        return data
    } catch (error) {
        console.warn("Reels feed request failed:", error?.message || error)

        if (useCache) {
            try {
                const cachedData = await AsyncStorage.getItem(cacheKey)
                if (cachedData) {
                    const parsed = JSON.parse(cachedData)
                    return normalizeFeedData(parsed.data)
                }
            } catch (cacheError) {
                console.warn('Cache fallback error:', cacheError)
            }
        }

        return { results: [], next: null, seed: null }
    }
}

export const buildHlsUrl = (path) => {
    if (!path) return ""
    const s = String(path).trim()
    if (!s) return ""

    if (!s.startsWith("http://") && !s.startsWith("https://")) {
        return s.startsWith("/") ? `${BaseUrlReels}${s}` : `${BaseUrlReels}/${s}`
    }

    const match = s.match(/^https?:\/\/([^/]+)(\/.*)?$/i)
    if (match) {
        const hostPort = match[1].toLowerCase()
        const rest = match[2] || ""
        if (
            hostPort.startsWith("127.0.0.1") ||
            hostPort.startsWith("localhost") ||
            hostPort.startsWith("testserver") ||
            hostPort.startsWith("10.0.2.2") ||
            hostPort.endsWith(":8000")
        ) {
            return `${BaseUrlReels}${rest}`
        }
    }

    return s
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
        console.warn("toggleLikeReel error:", error)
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
        console.warn("toggleSaveReel error:", error)
        throw error
    }
}

export default { getRandomFeed, buildHlsUrl, toggleLikeReel, toggleSaveReel }