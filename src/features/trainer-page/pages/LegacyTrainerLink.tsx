import { Navigate, useLocation, useParams } from 'react-router-dom'
import { trainerLoginPath } from '../../../utils/trainerLink'

/**
 * /t/<slug> was the student access before trainers had a page. Links already
 * shared, and sign-in emails sent before the change, land here: the query and
 * the hash go along, since the email's sign-in tokens travel in them.
 */
export default function LegacyTrainerLink() {
  const { slug = '' } = useParams()
  const { search, hash } = useLocation()
  return <Navigate to={`${trainerLoginPath(slug.toLowerCase())}${search}${hash}`} replace />
}
