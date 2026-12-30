import { Container } from 'react-bootstrap'
import ProductCard from '@/features/menu/ProductCard'
import EmptyState from '@/shared/ui/EmptyState'
import { useWishlist } from '../context/WishlistContext'
import { FLAVOURS } from '@/shared/data/flavours'
import { useT } from '@/shared/context/LanguageContext'

export default function Wishlist() {
  const { ids } = useWishlist()
  const { t } = useT()
  const items = ids.map((id) => FLAVOURS.find((f) => f.id === id)).filter(Boolean)
  return (
    <Container className="py-4 py-lg-5">
      <h1 className="display-6 mb-4">{t('nav.favourites', 'Your Favourites')}</h1>
      {items.length === 0 ? (
        <EmptyState art="heart" title={t('fav.none', 'No favourites yet')} text={t('fav.noneText', 'Tap the heart on any flavour to save it here.')} actionLabel={t('hero.menu', 'See the menu')} to="/menu" />
      ) : (
        <>
        <h2 className="visually-hidden">{t('fav.saved', 'Saved flavours')}</h2>
        <div className="flavour-grid">
          {items.map((f) => <ProductCard key={f.id} flavour={f} />)}
        </div>
        </>
      )}
    </Container>
  )
}
