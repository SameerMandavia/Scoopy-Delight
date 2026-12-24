import { lazy, Suspense } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import { CartProvider } from './context/CartContext'
import { FlyProvider } from './context/FlyContext'
import { ToastProvider } from './context/ToastContext'
import { UIProvider } from './context/UIContext'
import { LanguageProvider } from './context/LanguageContext'
import { NotificationProvider } from './context/NotificationContext'
import SearchModal from './components/SearchModal'
import { AuthProvider } from './context/AuthContext'
import BottomNav from './components/BottomNav'
import ErrorBoundary from './components/ErrorBoundary'
import NoAdmin from './components/NoAdmin'
import RequireAuth from './components/RequireAuth'
import { SeasonProvider } from './context/SeasonContext'
import SeasonFX from './components/SeasonFX'
import ChristmasLights from './components/ChristmasLights'
import RainLayer from './components/RainLayer'
import SplashScreen from './components/SplashScreen'
import ScoopChef from './components/ScoopChef'
import { ThemeProvider } from './context/ThemeContext'
import { WishlistProvider } from './context/WishlistContext'
import { ReviewsProvider } from './context/ReviewsContext'
import { CatalogProvider, useCatalog } from './context/CatalogContext'
import { SoundProvider } from './context/SoundContext'
import NetworkStatus from './components/NetworkStatus'
import RouteWipe from './components/RouteWipe'
import QuickViewModal from './components/QuickViewModal'
import { QuickViewProvider } from './context/QuickViewContext'
import SprinkleTrail from './components/SprinkleTrail'
import { EffectsProvider, useEffects } from './context/EffectsContext'
import RouteAnnouncer from './components/RouteAnnouncer'
import MotionToggle from './components/MotionToggle'
import ToastHost from './components/ToastHost'
import CartDrawer from './components/CartDrawer'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import PageTransition from './components/PageTransition'
import { PageSkeleton } from './components/Skeleton'
import useScrollTop from './hooks/useScrollTop'

const Home = lazy(() => import('./pages/Home'))
const Menu = lazy(() => import('./pages/Menu'))
const ProductDetails = lazy(() => import('./pages/ProductDetails'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const SundaeBuilder = lazy(() => import('./pages/SundaeBuilder'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const Account = lazy(() => import('./pages/Account'))
const Admin = lazy(() => import('./pages/Admin'))
const TrackOrder = lazy(() => import('./pages/TrackOrder'))
const Wishlist = lazy(() => import('./pages/Wishlist'))
const NotFound = lazy(() => import('./pages/NotFound'))

function MotionRoot({ children }) {
  const { reduceMotion } = useEffects()
  return <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>{children}</MotionConfig>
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
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={page(<Home />)} />
        <Route path="/menu" element={page(<Menu />)} />
        <Route path="/menu/:id" element={page(<ProductDetails />)} />
        <Route path="/cart" element={page(<NoAdmin><Cart /></NoAdmin>)} />
        <Route path="/checkout" element={page(<NoAdmin><Checkout /></NoAdmin>)} />
        <Route path="/build" element={page(<NoAdmin><SundaeBuilder /></NoAdmin>)} />
        <Route path="/login" element={page(<AuthPage mode="login" />)} />
        <Route path="/signup" element={page(<AuthPage mode="signup" />)} />
        <Route path="/account" element={page(<RequireAuth><Account /></RequireAuth>)} />
        <Route path="/admin" element={page(<RequireAuth admin><Admin /></RequireAuth>)} />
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

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
      <SeasonProvider>
      <EffectsProvider>
      <MotionRoot>
      <SoundProvider>
      <ToastProvider>
      <ReviewsProvider>
      <UIProvider>
      <AuthProvider>
      <NotificationProvider>
      <CatalogProvider>
      <WishlistProvider>
      <CartProvider>
        <FlyProvider>
        <QuickViewProvider>
          <a href="#main" className="skip-link">Skip to content</a>
          <MotionToggle variant="skip" />
          <Navbar />
          <main id="main" tabIndex={-1} style={{ minHeight: '70vh' }}>
            <ErrorBoundaryRoute>
              <Suspense fallback={<PageSkeleton />}>
                <AnimatedRoutes />
              </Suspense>
            </ErrorBoundaryRoute>
          </main>
          <RouteAnnouncer />
          <Footer />
          <BottomNav />
          <CartDrawer />
          <ToastHost />
          <NetworkStatus />
          <RouteWipe />
          <QuickViewModal />
          <SearchModal />
          <SprinkleTrail />
          <SeasonFX />
          <ChristmasLights />
          <RainLayer />
          <ScoopChef />
          <SplashScreen />
        </QuickViewProvider>
        </FlyProvider>
      </CartProvider>
      </WishlistProvider>
      </CatalogProvider>
      </NotificationProvider>
      </AuthProvider>
      </UIProvider>
      </ReviewsProvider>
      </ToastProvider>
      </SoundProvider>
      </MotionRoot>
      </EffectsProvider>
      </SeasonProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}
