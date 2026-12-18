import apiService from './apiService';

export interface CourseCommentUser {
  id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
  avatar?: string | null;
}

export interface CourseCommentItem {
  id: number;
  text: string;
  rating?: number | null;
  created_at?: string;
  user?: CourseCommentUser | null;
  replies?: CourseCommentItem[];
}

export interface CourseCommentsResponse {
  results: CourseCommentItem[];
  count: number;
  next: string | null;
  average_rating?: number;
  user_rating?: number | null;
}

export const getCourseComments = async (
  courseId: number | string,
  nextUrl?: string | null,
): Promise<CourseCommentsResponse> => {
  try {
    const endpoint = nextUrl || `/courses/${courseId}/comments/`;
    const res = await apiService.get(endpoint, {
      validateStatus: (status) => status < 500,
    });
    if (res.status >= 400) {
      return { results: [], count: 0, next: null };
    }
    const raw = res.data;
    if (Array.isArray(raw)) {
      return { results: raw as CourseCommentItem[], count: raw.length, next: null };
    }
    const obj = (raw || {}) as {
      results?: CourseCommentItem[];
      comments?: CourseCommentItem[];
      count?: number;
      next?: string | null;
      average_rating?: number;
      user_rating?: number | null;
    };
    const results = Array.isArray(obj.results)
      ? obj.results
      : Array.isArray(obj.comments)
        ? obj.comments
        : [];
    return {
      results,
      count: typeof obj.count === 'number' ? obj.count : results.length,
      next: obj.next ?? null,
      average_rating: obj.average_rating,
      user_rating: obj.user_rating,
    };
  } catch (error) {
    console.warn('Error fetching course comments:', error);
    return { results: [], count: 0, next: null };
  }
};

export const postCourseComment = async (
  courseId: number | string,
  payload: { text: string; rating?: number; parent_id?: number },
): Promise<{ success: boolean; data?: CourseCommentItem; error?: string }> => {
  try {
    const res = await apiService.post(`/courses/${courseId}/comments/`, payload, {
      validateStatus: (status) => status < 500,
    });
    if (res.status >= 200 && res.status < 300) {
      return { success: true, data: res.data as CourseCommentItem };
    }
    const err =
      (res.data as { error?: string; detail?: string })?.error ||
      (res.data as { error?: string; detail?: string })?.detail ||
      "Sharh yuborib bo'lmadi";
    return { success: false, error: err };
  } catch (error) {
    console.warn('Error posting course comment:', error);
    return { success: false, error: "Server bilan aloqa xatoligi" };
  }
};

export const rateCourse = async (
  courseId: number | string,
  value: number,
): Promise<{ success: boolean; average_rating?: number; error?: string }> => {
  try {
    const res = await apiService.post(
      `/courses/${courseId}/rating/`,
      { value },
      { validateStatus: (status) => status < 500 },
    );
    if (res.status >= 200 && res.status < 300) {
      const data = res.data as { average_rating?: number; rating?: number };
      return {
        success: true,
        average_rating: data?.average_rating ?? data?.rating ?? value,
      };
    }
    const err =
      (res.data as { error?: string; detail?: string })?.error ||
      (res.data as { error?: string; detail?: string })?.detail ||
      "Baholab bo'lmadi";
    return { success: false, error: err };
  } catch (error) {
    console.warn('Error rating course:', error);
    return { success: false, error: "Server bilan aloqa xatoligi" };
  }
};

export const getVideoComments = async (
  videoId: number | string,
): Promise<CourseCommentsResponse> => {
  try {
    const res = await apiService.get(`/course-video/${videoId}/comments/`, {
      validateStatus: (status) => status < 500,
    });
    if (res.status >= 400) {
      return { results: [], count: 0, next: null };
    }
    const raw = res.data;
    if (Array.isArray(raw)) {
      return { results: raw as CourseCommentItem[], count: raw.length, next: null };
    }
    const obj = (raw || {}) as {
      results?: CourseCommentItem[];
      comments?: CourseCommentItem[];
      count?: number;
      next?: string | null;
    };
    const results = Array.isArray(obj.results)
      ? obj.results
      : Array.isArray(obj.comments)
        ? obj.comments
        : [];
    return {
      results,
      count: typeof obj.count === 'number' ? obj.count : results.length,
      next: obj.next ?? null,
    };
  } catch (error) {
    console.warn('Error fetching video comments:', error);
    return { results: [], count: 0, next: null };
  }
};

export const postVideoComment = async (
  videoId: number | string,
  payload: { text: string; rating?: number; parent_id?: number },
): Promise<{ success: boolean; data?: CourseCommentItem; error?: string }> => {
  try {
    const res = await apiService.post(`/course-video/${videoId}/comments/`, payload, {
      validateStatus: (status) => status < 500,
    });
    if (res.status >= 200 && res.status < 300) {
      return { success: true, data: res.data as CourseCommentItem };
    }
    const err =
      (res.data as { error?: string; detail?: string })?.error ||
      (res.data as { error?: string; detail?: string })?.detail ||
      "Izoh yuborib bo'lmadi";
    return { success: false, error: err };
  } catch (error) {
    console.warn('Error posting video comment:', error);
    return { success: false, error: "Server bilan aloqa xatoligi" };
  }
};
