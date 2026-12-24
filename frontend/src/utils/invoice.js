/** Opens the print dialog for the on-page receipt. Choosing "Save as PDF" there downloads the invoice; the tab title becomes the file name. */
export function downloadInvoice(order) {
  const old = document.title
  document.title = `Scoopy-Delight-Invoice-${order.id}`
  const restore = () => { document.title = old; window.removeEventListener('afterprint', restore) }
  window.addEventListener('afterprint', restore)
  window.print()
}
