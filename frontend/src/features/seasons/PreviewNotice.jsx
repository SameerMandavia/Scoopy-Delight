import { Link } from 'react-router-dom'
import { getSeason } from '@/shared/data/seasons'
import { useSeason } from '@/shared/context/SeasonContext'

/** On the shop while the admin tries a theme that is not live, so nobody forgets that it is on. */
export default function PreviewNotice() {
  const { previewing, preview } = useSeason()
  if (!previewing) return null
  return (
    <div className="preview-notice" role="status">
      <span>You are previewing {getSeason(previewing).label}. Only you see it.</span>
      <Link to="/admin?tab=themes">Back to Themes</Link>
      <button type="button" onClick={() => preview(null)}>Stop preview</button>
    </div>
  )
}
