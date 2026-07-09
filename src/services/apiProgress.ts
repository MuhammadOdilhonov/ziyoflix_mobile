// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import apiService from "./apiService"

// Get video progress
export const getVideoProgress = async (videoId) => {
  try {
    const { data } = await apiService.get(`/progress/video/${encodeURIComponent(String(videoId))}/`)
    return data || { 
      id: null,
      course_video: videoId,
      last_position: 0, 
      seconds_watched: 0, 
      completed: false,
      updated_at: null,
      created_at: null
    }
  } catch (err) {
    console.error("getVideoProgress error", err)
    return { 
      id: null,
      course_video: videoId,
      last_position: 0, 
      seconds_watched: 0, 
      completed: false,
      updated_at: null,
      created_at: null
    }
  }
}

// Update video progress (PATCH method)
export const updateVideoProgress = async (videoId, progressData) => {
  try {
    const { data } = await apiService.patch(`/progress/video/${encodeURIComponent(String(videoId))}/`, progressData)
    return data || null
  } catch (err) {
    console.error("updateVideoProgress error", err)
    throw err
  }
}

// Save video position (POST method)
export const saveVideoProgress = async (videoId, progressData) => {
  try {
    const { data } = await apiService.post(`/progress/video/${encodeURIComponent(String(videoId))}/`, progressData)
    return data || null
  } catch (err) {
    console.error("saveVideoProgress error", err)
    throw err
  }
}

// Get course progress
export const getCourseProgress = async (courseSlug) => {
  try {
    const { data } = await apiService.get(`/progress/course/${encodeURIComponent(String(courseSlug))}/`)
    return data || { 
      course_id: null,
      course_slug: courseSlug,
      total_videos: 0, 
      completed_videos: 0, 
      percent: 0.0, 
      types: [] 
    }
  } catch (err) {
    console.error("getCourseProgress error", err)
    return { 
      course_id: null,
      course_slug: courseSlug,
      total_videos: 0, 
      completed_videos: 0, 
      percent: 0.0, 
      types: [] 
    }
  }
}

export default { getVideoProgress, updateVideoProgress, saveVideoProgress, getCourseProgress }
