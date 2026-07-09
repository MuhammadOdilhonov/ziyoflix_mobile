// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import apiService from './apiService';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Cache keys
const CACHE_KEYS = {
    CATEGORIES: 'movies_categories_cache',
    CATEGORY_DETAIL: 'category_detail_cache_',
    MOVIES_BY_CATEGORY: 'movies_by_category_cache_'
};

// Cache durations (in milliseconds)
const CACHE_DURATION = {
    CATEGORIES: 5 * 60 * 1000, // 5 minutes
    CATEGORY_DETAIL: 10 * 60 * 1000, // 10 minutes
    MOVIES_BY_CATEGORY: 3 * 60 * 1000 // 3 minutes
};

// Helper function to check if cache is valid
const isCacheValid = (cacheData) => {
    if (!cacheData || !cacheData.timestamp) return false;
    const now = Date.now();
    return (now - cacheData.timestamp) < cacheData.duration;
};

// Helper function to get cached data
const getCachedData = async (key) => {
    try {
        const cachedData = await AsyncStorage.getItem(key);
        if (cachedData) {
            const parsedData = JSON.parse(cachedData);
            if (isCacheValid(parsedData)) {
                console.log(`Cache hit for ${key}`);
                return parsedData.data;
            } else {
                // Remove expired cache
                await AsyncStorage.removeItem(key);
            }
        }
    } catch (error) {
        console.error(`Error getting cached data for ${key}:`, error);
    }
    return null;
};

// Helper function to set cached data
const setCachedData = async (key, data, duration) => {
    try {
        const cacheObject = {
            data,
            timestamp: Date.now(),
            duration
        };
        await AsyncStorage.setItem(key, JSON.stringify(cacheObject));
        console.log(`Data cached for ${key}`);
    } catch (error) {
        console.error(`Error caching data for ${key}:`, error);
    }
};

/**
 * Get all movie categories
 * Endpoint: GET /categories/
 * @returns {Promise} Categories array
 */
export const getCategories = async () => {
    try {
        // Check cache first
        const cachedData = await getCachedData(CACHE_KEYS.CATEGORIES);
        if (cachedData) {
            return { success: true, data: cachedData };
        }

        console.log('Fetching categories from API...');
        const response = await apiService.get('/categories/');
        
        if (response.data) {
            // Cache the data
            await setCachedData(CACHE_KEYS.CATEGORIES, response.data, CACHE_DURATION.CATEGORIES);
            
            return {
                success: true,
                data: response.data
            };
        }
        
        return { success: false, error: 'No data received' };
    } catch (error) {
        console.error('Error fetching categories:', error);
        
        // Try to return cached data as fallback
        try {
            const fallbackData = await AsyncStorage.getItem(CACHE_KEYS.CATEGORIES);
            if (fallbackData) {
                const parsedData = JSON.parse(fallbackData);
                console.log('Using fallback cached data for categories');
                return { success: true, data: parsedData.data, fromCache: true };
            }
        } catch (cacheError) {
            console.error('Error getting fallback cache:', cacheError);
        }
        
        return {
            success: false,
            error: error.response?.data?.message || error.message || 'Failed to fetch categories'
        };
    }
};

/**
 * Get category details by slug
 * Endpoint: GET /categories/{slug}/
 * @param {string} slug - Category slug
 * @returns {Promise} Category details
 */
export const getCategoryDetail = async (slug) => {
    if (!slug) {
        return { success: false, error: 'Category slug is required' };
    }

    try {
        const cacheKey = `${CACHE_KEYS.CATEGORY_DETAIL}${slug}`;
        
        // Check cache first
        const cachedData = await getCachedData(cacheKey);
        if (cachedData) {
            return { success: true, data: cachedData };
        }

        console.log(`Fetching category detail for slug: ${slug}`);
        const response = await apiService.get(`/categories/${slug}/`);
        
        if (response.data) {
            // Cache the data
            await setCachedData(cacheKey, response.data, CACHE_DURATION.CATEGORY_DETAIL);
            
            return {
                success: true,
                data: response.data
            };
        }
        
        return { success: false, error: 'No data received' };
    } catch (error) {
        console.error(`Error fetching category detail for ${slug}:`, error);
        
        // Try to return cached data as fallback
        try {
            const cacheKey = `${CACHE_KEYS.CATEGORY_DETAIL}${slug}`;
            const fallbackData = await AsyncStorage.getItem(cacheKey);
            if (fallbackData) {
                const parsedData = JSON.parse(fallbackData);
                console.log(`Using fallback cached data for category ${slug}`);
                return { success: true, data: parsedData.data, fromCache: true };
            }
        } catch (cacheError) {
            console.error('Error getting fallback cache:', cacheError);
        }
        
        return {
            success: false,
            error: error.response?.data?.message || error.message || 'Failed to fetch category details'
        };
    }
};

/**
 * Get movies by category slug with pagination
 * Endpoint: GET /get-movies/category/{slug}/
 * @param {string} slug - Category slug
 * @param {number} page - Page number (default: 1)
 * @param {number} pageSize - Items per page (default: 20)
 * @returns {Promise} Movies list with pagination info
 */
export const getMoviesByCategory = async (slug, page = 1, pageSize = 20) => {
    if (!slug) {
        return { success: false, error: 'Category slug is required' };
    }

    try {
        const cacheKey = `${CACHE_KEYS.MOVIES_BY_CATEGORY}${slug}_page_${page}_size_${pageSize}`;
        
        // Check cache first
        const cachedData = await getCachedData(cacheKey);
        if (cachedData) {
            return { success: true, data: cachedData };
        }

        console.log(`Fetching movies for category: ${slug}, page: ${page}`);
        const response = await apiService.get(`/get-movies/category/${slug}/`, {
            params: {
                page,
                page_size: pageSize
            }
        });
        
        if (response.data) {
            // Cache the data
            await setCachedData(cacheKey, response.data, CACHE_DURATION.MOVIES_BY_CATEGORY);
            
            return {
                success: true,
                data: response.data
            };
        }
        
        return { success: false, error: 'No data received' };
    } catch (error) {
        console.error(`Error fetching movies for category ${slug}:`, error);
        
        // Try to return cached data as fallback
        try {
            const cacheKey = `${CACHE_KEYS.MOVIES_BY_CATEGORY}${slug}_page_${page}_size_${pageSize}`;
            const fallbackData = await AsyncStorage.getItem(cacheKey);
            if (fallbackData) {
                const parsedData = JSON.parse(fallbackData);
                console.log(`Using fallback cached data for movies in category ${slug}`);
                return { success: true, data: parsedData.data, fromCache: true };
            }
        } catch (cacheError) {
            console.error('Error getting fallback cache:', cacheError);
        }
        
        return {
            success: false,
            error: error.response?.data?.message || error.message || 'Failed to fetch movies'
        };
    }
};

/**
 * Clear all movie-related cache
 * Useful when you want to force refresh data
 */
export const clearMoviesCache = async () => {
    try {
        const keys = await AsyncStorage.getAllKeys();
        const movieCacheKeys = keys.filter(key => 
            key.startsWith(CACHE_KEYS.CATEGORIES) ||
            key.startsWith(CACHE_KEYS.CATEGORY_DETAIL) ||
            key.startsWith(CACHE_KEYS.MOVIES_BY_CATEGORY)
        );
        
        if (movieCacheKeys.length > 0) {
            await AsyncStorage.multiRemove(movieCacheKeys);
            console.log('Movies cache cleared');
        }
    } catch (error) {
        console.error('Error clearing movies cache:', error);
    }
};

/**
 * Get movie details by slug
 * Endpoint: GET /get-movies/{slug}/
 * @param {string} slug - Movie slug
 * @returns {Promise} Movie details with files
 */
export const getMovieDetail = async (slug) => {
    if (!slug) {
        return { success: false, error: 'Movie slug is required' };
    }

    try {
        const cacheKey = `movie_detail_cache_${slug}`;
        
        // Check cache first
        const cachedData = await getCachedData(cacheKey);
        if (cachedData) {
            return { success: true, data: cachedData };
        }

        console.log(`Fetching movie detail for slug: ${slug}`);
        const response = await apiService.get(`/get-movies/${slug}/`);
        
        if (response.data) {
            // Cache the data
            await setCachedData(cacheKey, response.data, CACHE_DURATION.CATEGORY_DETAIL);
            
            return {
                success: true,
                data: response.data
            };
        }
        
        return { success: false, error: 'No data received' };
    } catch (error) {
        console.error(`Error fetching movie detail for ${slug}:`, error);
        
        // Try to return cached data as fallback
        try {
            const cacheKey = `movie_detail_cache_${slug}`;
            const fallbackData = await AsyncStorage.getItem(cacheKey);
            if (fallbackData) {
                const parsedData = JSON.parse(fallbackData);
                console.log(`Using fallback cached data for movie ${slug}`);
                return { success: true, data: parsedData.data, fromCache: true };
            }
        } catch (cacheError) {
            console.error('Error getting fallback cache:', cacheError);
        }
        
        return {
            success: false,
            error: error.response?.data?.message || error.message || 'Failed to fetch movie details'
        };
    }
};

/**
 * Get movies by category with infinite scroll support
 * This function automatically handles pagination for infinite scroll
 * @param {string} slug - Category slug
 * @param {number} page - Page number
 * @param {Array} existingMovies - Existing movies array (for concatenation)
 * @returns {Promise} Movies with hasMore flag
 */
export const getMoviesByCategoryInfinite = async (slug, page = 1, existingMovies = []) => {
    try {
        const result = await getMoviesByCategory(slug, page);
        
        if (result.success) {
            const { results, next, count } = result.data;
            const allMovies = page === 1 ? results : [...existingMovies, ...results];
            
            return {
                success: true,
                data: {
                    movies: allMovies,
                    hasMore: !!next,
                    totalCount: count,
                    currentPage: page
                }
            };
        }
        
        return result;
    } catch (error) {
        console.error('Error in infinite scroll movies:', error);
        return {
            success: false,
            error: error.message || 'Failed to fetch movies'
        };
    }
};
