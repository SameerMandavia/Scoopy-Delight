import { Container } from 'react-bootstrap'
import { useAuth } from '@/features/auth/AuthContext'
import EmptyState from '@/shared/ui/EmptyState'

/** Shopping pages (cart, checkout, builder) are for customers; admins are pointed back to the dashboard. */
export default function NoAdmin({ children }) {
  const { isAdmin } = useAuth()
  if (!isAdmin) return children
  return (
    <Container className="py-5">
      <EmptyState as="h1" art="chef" title="Staff accounts don’t place orders" text="You’re signed in as shop staff. Manage orders and the menu from the dashboard, or log out to shop as a customer." actionLabel="Go to dashboard" to="/admin" />
    </Container>
  )
}
