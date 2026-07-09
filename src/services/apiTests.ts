// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import apiService from "./apiService"

// Get test by video ID
export const getTestByVideoId = async (videoId) => {
  try {
    const { data } = await apiService.get(`/tests/by-video/${encodeURIComponent(String(videoId))}/`)
    return data || null
  } catch (err) {
    // 404 means no test exists for this video - this is normal
    if (err.response?.status === 404) {
      return null
    }
    console.error("getTestByVideoId error", err)
    return null
  }
}

// Submit test answers
export const submitTestAnswers = async ({ test_id, answers }) => {
  try {
    const payload = {
      test_id,
      test_type: "video", // Specifically for video tests
      answers
    }
    const { data } = await apiService.post(`/tests/submit/`, payload)
    return data || null
  } catch (err) {
    console.error("submitTestAnswers error", err)
    throw err
  }
}

// Get current user's test results
export const getMyTestResults = async () => {
  try {
    const { data } = await apiService.get(`/tests/my-results/`)
    return data?.results || []
  } catch (err) {
    console.error("getMyTestResults error", err)
    return []
  }
}

// Get test result by video ID
export const getTestResultByVideoId = async (videoId) => {
  try {
    const { data } = await apiService.get(`/tests/my-results/`, {
      params: { video_id: videoId }
    })
    return data?.results?.[0] || null
  } catch (err) {
    console.error("getTestResultByVideoId error", err)
    return null
  }
}

export default {
  getTestByVideoId,
  submitTestAnswers,
  getMyTestResults,
  getTestResultByVideoId
}
