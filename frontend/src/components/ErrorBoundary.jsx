import { Component } from 'react'

/** Catches render errors and failed page-chunk loads so visitors see a friendly screen, not a blank page. `resetKey` (the route) clears it on navigation. */
export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidUpdate(prev) { if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null }) }
  componentDidCatch(error) { console.error('Page error:', error) } // eslint-disable-line no-console
  render() {
    if (!this.state.error) return this.props.children
    const chunk = /dynamically imported|Loading chunk|Failed to fetch/i.test(String(this.state.error?.message))
    return (
      <div className="container py-5 text-center" role="alert" style={{ maxWidth: 560 }}>
        <div style={{ fontSize: '4rem' }} aria-hidden="true">🍦</div>
        <h1 className="display-6">Oops, that scoop melted</h1>
        <p className="text-soft">{chunk ? 'We couldn’t load this page. Check your connection and try again.' : 'Something went wrong on this page. Your cart is safe.'}</p>
        <div className="d-flex gap-2 justify-content-center flex-wrap">
          <button type="button" className="btn btn-scoop" onClick={() => window.location.reload()}>Reload page</button>
          <a href="/" className="btn btn-outline-scoop">Go home</a>
        </div>
      </div>
    )
  }
}
