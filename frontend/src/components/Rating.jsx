import { FaStar } from 'react-icons/fa'

export default function Rating({ value, reviews }) {
  return (
    <span className="rating" role="img" aria-label={`Rated ${value} out of 5${reviews ? ` from ${reviews} reviews` : ''}`}>
      <FaStar aria-hidden="true" /> <strong>{value.toFixed(1)}</strong>
      {reviews != null && <span className="text-soft">({reviews})</span>}
    </span>
  )
}
