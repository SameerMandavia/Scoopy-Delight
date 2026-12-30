import useApi from '@/shared/hooks/useApi'

/** An advertised coupon as the shop has it now, or null while loading, offline, switched off, expired or used up. */
export default function useOffer(code) {
  return useApi(code ? `/coupons/${code}` : null).data
}
