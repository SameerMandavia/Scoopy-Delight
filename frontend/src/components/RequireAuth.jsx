import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { useAuth } from '../context/AuthContext'
import EmptyState from './EmptyState'

/** Wrap a page: signed-out visitors go to /login (and come back after), someone who logs out here goes home; `admin` also needs the admin role. */
export default function RequireAuth({ admin = false, children }) {
  const { user, ready, left, isAdmin } = useAuth()
  const location = useLocation()
  const [wasIn, setWasIn] = useState(false)
  if (user && !wasIn) setWasIn(true)
  if (!ready) return <Container className="py-5" role="status">Checking your session…</Container>
  if (!user && wasIn && left) return <Navigate to="/" replace />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (admin && !isAdmin) {
    return <Container className="py-5"><EmptyState as="h1" art="lock" title="Admins only" text="This area is for shop staff. Your account doesn’t have access." actionLabel="Back to home" to="/" /></Container>
  }
  return children
}
