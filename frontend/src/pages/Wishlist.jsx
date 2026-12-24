import { Container, Row, Col } from 'react-bootstrap'
import ProductCard from '../components/ProductCard'
import EmptyState from '../components/EmptyState'
import { useWishlist } from '../context/WishlistContext'
import { FLAVOURS } from '../data/flavours'

export default function Wishlist() {
  const { ids } = useWishlist()
  const items = ids.map((id) => FLAVOURS.find((f) => f.id === id)).filter(Boolean)
  return (
    <Container className="py-4 py-lg-5">
      <h1 className="display-6 mb-4">Your Favourites</h1>
      {items.length === 0 ? (
        <EmptyState art="heart" title="No favourites yet" text="Tap the heart on any flavour to save it here." actionLabel="Explore the menu" to="/menu" />
      ) : (
        <>
        <h2 className="visually-hidden">Saved flavours</h2>
        <Row className="g-4 row-cols-1 row-cols-md-2 row-cols-lg-3 row-cols-xxl-4">
          {items.map((f) => <Col key={f.id}><ProductCard flavour={f} /></Col>)}
        </Row>
        </>
      )}
    </Container>
  )
}
