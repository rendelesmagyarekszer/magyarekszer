import { Coupon, Product } from './data';

export interface ActiveCouponDeal {
    coupon: Coupon;
    originalPrice: number;
    discountedPrice: number;
    discountAmount: number;
    badgeLabel: string;
}

export function isGiftVoucherProduct(product: Pick<Product, 'id' | 'name' | 'category'>): boolean {
    const idStr = String(product.id || '').toLowerCase();
    const catStr = String(product.category || '').toLowerCase();
    const nameStr = String(product.name || '').toLowerCase();
    return (
        idStr.includes('gift-voucher') ||
        catStr.includes('utalvany') ||
        catStr.includes('utalvány') ||
        catStr.includes('voucher') ||
        nameStr.includes('utalvány') ||
        nameStr.includes('utalvany') ||
        nameStr.includes('gift voucher')
    );
}

export function isChainProduct(product: Pick<Product, 'category'>): boolean {
    const catStr = String(product.category || '').toLowerCase();
    return catStr === 'noi-lancok' || catStr === 'nyaklancok' || catStr === 'lancok';
}

export function getActiveCouponDiscount(
    product: Pick<Product, 'id' | 'name' | 'category' | 'isGoldOnly' | 'isGoldEngagementRing'>,
    price: number,
    coupons: Coupon[]
): ActiveCouponDeal | null {
    if (!price || price <= 0) return null;
    if (product.isGoldOnly || product.isGoldEngagementRing) return null;
    if (isGiftVoucherProduct(product)) return null;
    if (isChainProduct(product)) return null;
    if (!Array.isArray(coupons) || coupons.length === 0) return null;

    const now = new Date();
    let bestDeal: ActiveCouponDeal | null = null;

    for (const coupon of coupons) {
        if (!coupon.isActive) continue;
        if (coupon.startDate && new Date(`${coupon.startDate}T00:00:00`) > now) continue;
        if (coupon.expiryDate && new Date(`${coupon.expiryDate}T23:59:59`) < now) continue;

        const hasCategoryFilter = Array.isArray(coupon.categories) && coupon.categories.length > 0;
        if (hasCategoryFilter) {
            if (!product.category || !coupon.categories!.includes(product.category)) continue;
        }

        const discountAmount = coupon.discountType === 'percentage'
            ? Math.round(price * (coupon.value / 100))
            : Math.min(price, coupon.value);

        if (discountAmount <= 0) continue;

        const discountedPrice = Math.max(0, price - discountAmount);
        const badgeLabel = coupon.discountType === 'percentage'
            ? `-${coupon.value}%`
            : `-${coupon.value.toLocaleString('hu-HU')} Ft`;

        if (!bestDeal || discountAmount > bestDeal.discountAmount) {
            bestDeal = {
                coupon,
                originalPrice: price,
                discountedPrice,
                discountAmount,
                badgeLabel,
            };
        }
    }

    return bestDeal;
}
