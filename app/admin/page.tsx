import Link from 'next/link';
import Image from 'next/image';
import { Plus } from 'lucide-react';
import type { Car } from '@/lib/cars';
import { getAllCarsAdmin } from '@/lib/carsStore';
import AdminCarTable from '@/components/admin/AdminCarTable';
import { rupees } from '@/lib/adminFormat';

export const dynamic = 'force-dynamic';

const PRICE_BANDS = [
  { label: 'Under ₹5 Lakh', below: 500000 },
  { label: '₹5–10 Lakh', below: 1000000 },
  { label: '₹10–15 Lakh', below: 1500000 },
  { label: '₹15 Lakh and up', below: Infinity },
];

function countByBand(cars: Car[]) {
  return PRICE_BANDS.map((band, i) => {
    const from = i === 0 ? 0 : PRICE_BANDS[i - 1].below;
    return { label: band.label, count: cars.filter((c) => c.price >= from && c.price < band.below).length };
  });
}

export default async function AdminDashboardPage() {
  const cars = await getAllCarsAdmin();

  const total = cars.length;
  const stockValue = cars.reduce((sum, c) => sum + (c.price || 0), 0);
  const certified = cars.filter((c) => c.certified).length;
  const electric = cars.filter((c) => c.fuel === 'EV' || c.fuel === 'Hybrid').length;
  const bands = countByBand(cars);
  const largestBand = Math.max(1, ...bands.map((b) => b.count));

  // Mirrors the selection in app/(site)/page.tsx: starred cars, or the newest
  // four when nothing is starred.
  const starred = cars.filter((c) => c.featured);
  const onHomepage = (starred.length > 0 ? starred : cars).slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Inventory</h1>
        <Link href="/admin/cars/new" className="adm-btn adm-btn-primary">
          <Plus className="h-4 w-4" aria-hidden />
          Add a car
        </Link>
      </div>

      {total > 0 && (
        <div className="grid gap-4 xl:grid-cols-2">
          <section className="grid gap-6 rounded-2xl bg-white p-5 sm:grid-cols-2 sm:p-6">
            <div>
              <h2 className="text-sm font-semibold text-(--adm-muted)">Stock value</h2>
              <p className="mt-1 whitespace-nowrap text-3xl font-extrabold tracking-tight tabular-nums 2xl:text-4xl">
                {rupees(stockValue)}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-(--adm-muted)">
                {total} {total === 1 ? 'car' : 'cars'}, averaging {rupees(stockValue / total)}.{' '}
                {certified} certified, {electric} electric or hybrid.
              </p>
            </div>
            <dl className="hidden space-y-3 self-center sm:block">
              {bands.map((band) => (
                <div key={band.label} className="grid grid-cols-[7.25rem_1fr_1.25rem] items-center gap-3 text-xs">
                  <dt className="text-(--adm-muted)">{band.label}</dt>
                  <dd className="order-last text-right font-bold tabular-nums">{band.count}</dd>
                  <div aria-hidden className="h-2 rounded-full bg-(--adm-canvas)">
                    <div
                      className="h-full rounded-full bg-(--adm-ink)"
                      style={{ width: `${(band.count / largestBand) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-2xl bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 className="text-sm font-semibold text-(--adm-muted)">On the homepage</h2>
              <p className="text-xs text-(--adm-muted)">
                {starred.length === 0
                  ? 'Nothing starred, so the 4 newest show'
                  : starred.length > 4
                    ? `${starred.length} starred, the newest 4 show`
                    : `${starred.length} starred`}
              </p>
            </div>
            <ul className="mt-4 grid grid-cols-4 gap-2 sm:gap-3">
              {onHomepage.map((car) => (
                <li key={car.id} className="min-w-0">
                  <Link href={`/admin/cars/${car.id}/edit`} className="group block rounded-lg">
                    <span className="relative block aspect-[4/3] overflow-hidden rounded-lg bg-(--adm-canvas)">
                      {car.image && (
                        <Image
                          src={car.image}
                          alt=""
                          fill
                          sizes="(max-width: 1280px) 25vw, 160px"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                    </span>
                    <span className="mt-2 block truncate text-xs font-semibold sm:text-sm">{car.model}</span>
                    <span className="hidden text-xs tabular-nums text-(--adm-muted) sm:block">{rupees(car.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      <AdminCarTable cars={cars} />
    </div>
  );
}
