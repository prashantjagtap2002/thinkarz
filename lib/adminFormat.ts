import { formatPrice } from '@/lib/cars';

// The admin console shows the rupee sign; the public site keeps its "Rs." format.
export function rupees(price: number): string {
  return formatPrice(price).replace('Rs. ', '₹');
}

export function rupeesExact(price: number): string {
  return `₹${Math.round(price).toLocaleString('en-IN')}`;
}
