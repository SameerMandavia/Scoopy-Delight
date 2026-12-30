/** The server already blends customers' reviews into each flavour's rating. */
const ratingOf = (flavour) => ({ value: flavour.rating, count: flavour.reviews })
export const useReviews = () => ({ ratingOf })
