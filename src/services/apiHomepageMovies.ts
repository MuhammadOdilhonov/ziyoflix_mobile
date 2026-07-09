// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import apiService from "./apiService"

export const getHomepageMovies = async () => {
  try {
    const { data } = await apiService.get(`/homepage/movies/`)
    // Backend `popular_movies` kaliti bilan qaytaradi (ilgari `movies` deb noto'g'ri o'qilardi)
    const popular = data?.popular_movies || data?.movies || []
    if (popular.length > 0) return popular

    // Fallback: mashhur kinolar bo'lmasa, oxirgi qo'shilgan kinolarni ko'rsatamiz
    const { data: recent } = await apiService.get(`/get-movies/`)
    return recent?.results || []
  } catch (err) {
    console.error("getHomepageMovies error", err)
    return []
  }
}

export default { getHomepageMovies }
