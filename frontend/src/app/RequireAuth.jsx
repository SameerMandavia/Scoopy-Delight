import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { useAuth } from '@/features/auth/AuthContext'
import { useT } from '@/shared/context/LanguageContext'
import EmptyState from '@/shared/ui/EmptyState'
import { StaffLoading } from '@/features/admin/components/StaffHead'

/** Wrap a page: signed-out visitors go to /login (and come back after), someone who logs out here goes home; `admin` also needs the admin role, and `kitchen` lets a kitchen login in too. */
export default function RequireAuth({ admin = false, kitchen = false, children }) {
  const { user, ready, left, isAdmin, isKitchen } = useAuth()
  const location = useLocation()
  const { t } = useT()
  const [wasIn, setWasIn] = useState(false)
  if (user && !wasIn) setWasIn(true)
  if (!ready && admin) return <StaffLoading />
  if (!ready) return <Container className="py-5" role="status">{t('auth.checking', 'Checking your session…')}</Container>
  if (!user && wasIn && left) return <Navigate to="/" replace />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (admin && !isAdmin && !(kitchen && isKitchen)) {
    return <Container className="py-5"><EmptyState as="h1" art="lock" title={t('auth.staff', 'Admins only')} text={t('auth.staffText', 'This area is for shop staff. Your account doesn’t have access.')} actionLabel={t('nav.back', 'Back to home')} to="/" /></Container>
  }
  return children
}
