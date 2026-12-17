import { useEffect } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import NotFoundPage from '../../../app/NotFoundPage'
import ErrorState from '../../../components/ErrorState'
import { isTrainerSlug } from '../../../lib/constants'
import { trainerPageKeys } from '../../../lib/queryKeys'
import { trainerLoginPath } from '../../../utils/trainerLink'
import { getPublicPage } from '../api/trainerPage.api'
import PageRenderer from '../components/PageRenderer'

/** traineros.com.ar/<slug>: the trainer's page, or their student access if they have none. */
export default function TrainerPublicPage() {
  const { slug: rawSlug = '' } = useParams()
  const slug = rawSlug.toLowerCase()
  const valid = isTrainerSlug(slug)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: trainerPageKeys.public(slug),
    queryFn: () => getPublicPage(slug),
    enabled: valid,
    staleTime: 60_000,
  })

  const name = data?.trainerName ?? ''
  useEffect(() => {
    if (!name || !data?.page) return
    const previous = document.title
    document.title = `${name} | Entrenamiento personalizado`
    return () => { document.title = previous }
  }, [name, data?.page])

  if (!valid) return <NotFoundPage />
  if (isLoading) return <div className="tp-loading" aria-busy="true" />
  if (error) return <ErrorState message="No se pudo cargar la página. Revisá tu conexión." onRetry={() => refetch()} />
  if (!data) return <NotFoundPage />
  // No page yet: the link keeps working as the student access, as before
  if (!data.page) return <Navigate to={trainerLoginPath(slug)} replace />

  return <PageRenderer doc={data.page} slug={slug} trainerName={name} />
}
