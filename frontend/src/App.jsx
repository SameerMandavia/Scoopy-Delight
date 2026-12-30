import { lazy, Suspense } from 'react'
import { Navigate, Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import { CartProvider } from './features/cart/CartContext'
import { FlyProvider } from './features/cart/FlyContext'
import { ToastProvider } from './shared/context/ToastContext'
import { UIProvider } from './shared/context/UIContext'
import { LanguageProvider, useT } from './shared/context/LanguageContext'
import { NotificationProvider } from './features/notifications/NotificationContext'
import SearchModal from './features/menu/SearchModal'
import { AuthProvider, useAuth } from './features/auth/AuthContext'
import BottomNav from './components/BottomNav'
import ErrorBoundary from './components/ErrorBoundary'
import NoAdmin from './components/NoAdmin'
import RequireAuth from './components/RequireAuth'
import { SeasonProvider } from './shared/context/SeasonContext'
import SeasonFX from './features/seasons/SeasonFX'
import ChristmasLights from './features/seasons/ChristmasLights'
import RainLayer from './features/seasons/RainLayer'
import ScoopChef from './components/ScoopChef'
import { ThemeProvider } from './shared/context/ThemeContext'
import { WishlistProvider } from './features/wishlist/WishlistContext'
import { CatalogProvider, useCatalog } from './shared/context/CatalogContext'
import { SoundProvider } from './shared/context/SoundContext'
import NetworkStatus from './components/NetworkStatus'
import QuickViewModal from './features/menu/QuickViewModal'
import { QuickViewProvider } from './features/menu/QuickViewContext'
import SprinkleTrail from './components/SprinkleTrail'
import { EffectsProvider, useEffects } from './shared/context/EffectsContext'
import RouteAnnouncer from './components/RouteAnnouncer'
import MotionToggle from './components/MotionToggle'
import ToastHost from './components/ToastHost'
import CartDrawer from './features/cart/CartDrawer'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ClosedNotice from './components/ClosedNotice'
import PreviewNotice from './features/seasons/PreviewNotice'
import StaffNav, { KitchenBar, StaffNavEmpty } from './features/admin/components/StaffNav'
import { StaffLoading } from './features/admin/components/StaffHead'
import { isStaffPath } from './shared/data/adminSections'
import { StaffProvider, useStaff } from './features/admin/StaffContext'
import PageTransition from './components/PageTransition'
import { PageSkeleton } from './shared/ui/Skeleton'
import useScrollTop from './hooks/useScrollTop'

const Home = lazy(() => import('./pages/Home'))
const Menu = lazy(() => import('./features/menu/Menu'))
const ProductDetails = lazy(() => import('./features/menu/ProductDetails'))
const Cart = lazy(() => import('./features/cart/Cart'))
const Checkout = lazy(() => import('./features/checkout/Checkout'))
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const SundaeBuilder = lazy(() => import('./features/sundae/SundaeBuilder'))
const AuthPage = lazy(() => import('./features/auth/AuthPage'))
const Account = lazy(() => import('./features/account/Account'))
const Admin = lazy(() => import('./features/admin/Admin'))
const TrackOrder = lazy(() => import('./features/orders/TrackOrder'))
const Wishlist = lazy(() => import('./features/wishlist/Wishlist'))
const Kitchen = lazy(() => import('./features/admin/Kitchen'))
const PasswordPage = lazy(() => import('./features/auth/PasswordPage'))
const NotFound = lazy(() => import('./pages/NotFound'))

function MotionRoot({ children }) {
  const { reduceMotion } = useEffects()
  return <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>{children}</MotionConfig>
}

function SkipLink() {
  const { t } = useT()
  return <a href="#main" className="skip-link">{t('app.skip', 'Skip to content')}</a>
}

function ErrorBoundaryRoute({ children }) {
  const { pathname } = useLocation()
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>
}

function AnimatedRoutes() {
  const location = useLocation()
  useScrollTop()
  useCatalog() // re-draws the page when the server's prices or stock arrive
  const page = (el) => <PageTransition>{el}</PageTransition>
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={isStaffPath(location.pathname) ? 'staff' : location.pathname}>
        <Route path="/" element={page(<Home />)} />
        <Route path="/menu" element={page(<Menu />)} />
        <Route path="/menu/:id" element={page(<ProductDetails />)} />
        <Route path="/cart" element={page(<NoAdmin><Cart /></NoAdmin>)} />
        <Route path="/checkout" element={page(<NoAdmin><Checkout /></NoAdmin>)} />
        <Route path="/build" element={page(<NoAdmin><SundaeBuilder /></NoAdmin>)} />
        <Route path="/login" element={page(<AuthPage mode="login" />)} />
        <Route path="/signup" element={page(<AuthPage mode="signup" />)} />
        <Route path="/forgot-password" element={page(<PasswordPage mode="forgot" />)} />
        <Route path="/reset-password" element={page(<PasswordPage mode="reset" />)} />
        <Route path="/account" element={page(<RequireAuth><Account /></RequireAuth>)} />
        <Route path="/admin" element={page(<RequireAuth admin><Admin /></RequireAuth>)} />
        <Route path="/kitchen" element={page(<RequireAuth admin kitchen><Kitchen /></RequireAuth>)} />
        <Route path="/track" element={page(<TrackOrder />)} />
        <Route path="/track/:id" element={page(<TrackOrder />)} />
        <Route path="/wishlist" element={page(<Wishlist />)} />
        <Route path="/about" element={page(<About />)} />
        <Route path="/contact" element={page(<Contact />)} />
        <Route path="*" element={page(<NotFound />)} />
      </Routes>
    </AnimatePresence>
  )
}

/** The shop, or for an admin on a staff page the staff layout. <main> keeps its place in the tree, so a page never starts over. */
function Layout() {
  const { staff, checking, slim } = useStaff()
  const { isKitchen } = useAuth()
  const { pathname } = useLocation()
  const plain = staff || checking
  const away = isKitchen && !['/kitchen', '/forgot-password', '/reset-password'].includes(pathname) // a kitchen login has this one page
  return (
    <>
      {away && <Navigate to="/kitchen" replace />}
      <div className={plain ? `staff ${isKitchen ? 'is-kitchen' : slim ? 'is-slim' : ''}` : undefined}>
        {staff ? isKitchen ? <KitchenBar /> : <StaffNav /> : checking ? <StaffNavEmpty /> : <><PreviewNotice /><Navbar /><ClosedNotice /></>}
        <main id="main" tabIndex={-1} style={{ minHeight: '70vh' }}>
          <ErrorBoundaryRoute>
            <Suspense fallback={isStaffPath(pathname) ? <StaffLoading /> : <PageSkeleton />}>
              <AnimatedRoutes />
            </Suspense>
          </ErrorBoundaryRoute>
        </main>
      </div>
      <RouteAnnouncer />
      {!plain && <><Footer /><BottomNav /><SprinkleTrail /><ScoopChef /></>}
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
      <SeasonProvider>
      <EffectsProvider>
      <MotionRoot>
      <SoundProvider>
      <ToastProvider>
      <UIProvider>
      <AuthProvider>
      <NotificationProvider>
      <CatalogProvider>
      <WishlistProvider>
      <CartProvider>
        <FlyProvider>
        <QuickViewProvider>
          <SkipLink />
          <MotionToggle variant="skip" />
          <StaffProvider><Layout /></StaffProvider>
          <CartDrawer />
          <ToastHost />
          <NetworkStatus />
          <QuickViewModal />
          <SearchModal />
          <SeasonFX />
          <ChristmasLights />
          <RainLayer />
        </QuickViewProvider>
        </FlyProvider>
      </CartProvider>
      </WishlistProvider>
      </CatalogProvider>
      </NotificationProvider>
      </AuthProvider>
      </UIProvider>
      </ToastProvider>
      </SoundProvider>
      </MotionRoot>
      </EffectsProvider>
      </SeasonProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}
