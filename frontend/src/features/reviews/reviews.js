import { api } from '@/shared/utils/api'

export const reviewsPath = (flavourId) => `/flavours/${encodeURIComponent(flavourId)}/reviews`
export const postReview = (flavourId, { rating, text }) => api(reviewsPath(flavourId), { method: 'POST', body: { rating, text: text.trim() } })
export const deleteReview = (id) => api(`/reviews/${id}`, { method: 'DELETE' })
/** "Asha Rao" -> "Asha R.": enough to feel real without showing a full name on the home page. */
export const shortName = (name) => {
  const [first, ...rest] = name.trim().split(/\s+/)
  return rest.length ? `${first} ${[...rest.at(-1)][0]}.` : first
}
