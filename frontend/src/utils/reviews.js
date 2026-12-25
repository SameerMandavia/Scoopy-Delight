import { api } from './api'

export const reviewsPath = (flavourId) => `/flavours/${encodeURIComponent(flavourId)}/reviews`
export const postReview = (flavourId, { rating, text }) => api(reviewsPath(flavourId), { method: 'POST', body: { rating, text: text.trim() } })
export const deleteReview = (id) => api(`/reviews/${id}`, { method: 'DELETE' })
