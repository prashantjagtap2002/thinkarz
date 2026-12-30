'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Car as CarIcon, ExternalLink, Pencil, Search, ShieldCheck, Star, Trash2, X } from 'lucide-react';
import type { Car } from '@/lib/cars';
import { formatKms } from '@/lib/cars';
import { rupees, rupeesExact } from '@/lib/adminFormat';
import { Dialog, Notice, NumberPlate } from '@/components/admin/ui';

type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'year-desc' | 'kms-asc';

export default function AdminCarTable({ cars: initialCars }: { cars: Car[] }) {
  const router = useRouter();
  const [cars, setCars] = useState<Car[]>(initialCars);
  const [lastServerCars, setLastServerCars] = useState<Car[]>(initialCars);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFuel, setSelectedFuel] = useState<string>('All');
  const [onlyCertified, setOnlyCertified] = useState(false);
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Delete modal state
  const [deleteCar, setDeleteCar] = useState<Car | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');
  const [deleteError, setDeleteError] = useState('');

  // Re-sync when the server sends a fresh list (after router.refresh()).
  if (lastServerCars !== initialCars) {
    setLastServerCars(initialCars);
    setCars(initialCars);
  }

  // Fuel options
  const fuelOptions = useMemo(() => {
    const set = new Set(cars.map((c) => c.fuel));
    return ['All', ...Array.from(set)];
  }, [cars]);

  // Filtered and sorted cars
  const filteredCars = useMemo(() => {
    return cars
      .filter((car) => {
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = `${car.make} ${car.model} ${car.variant}`.toLowerCase().includes(q);
          const matchReg = car.regNumber?.toLowerCase().includes(q);
          const matchCity = car.city?.toLowerCase().includes(q);
          if (!matchName && !matchReg && !matchCity) return false;
        }
        // Fuel filter
        if (selectedFuel !== 'All' && car.fuel !== selectedFuel) {
          return false;
        }
        // Certified filter
        if (onlyCertified && !car.certified) {
          return false;
        }
        // Featured filter
        if (onlyFeatured && !car.featured) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'year-desc') return b.year - a.year;
        if (sortBy === 'kms-asc') return a.kms - b.kms;
        return 0; // default order
      });
  }, [cars, searchQuery, selectedFuel, onlyCertified, onlyFeatured, sortBy]);

  // Inline homepage-feature toggle, so the "Featured Cars" strip can be curated
  // without opening each vehicle's edit form.
  async function toggleFeatured(car: Car) {
    setError('');
    setTogglingId(car.id);
    try {
      const res = await fetch(`/api/admin/cars/${car.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featured: !car.featured }),
      });
      const data = await res.json();
      setTogglingId(null);

      if (!res.ok) {
        setError(data.error || 'The homepage star could not be changed. Please try again.');
        return;
      }

      setCars((prev) => prev.map((c) => (c.id === car.id ? data.car : c)));
      router.refresh();
    } catch {
      setTogglingId(null);
      setError('The homepage star could not be changed. Please try again.');
    }
  }

  async function confirmDelete() {
    if (!deleteCar) return;

    setDeleteError('');
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/cars/${deleteCar.id}`, { method: 'DELETE' });
      setIsDeleting(false);

      if (!res.ok) {
        setDeleteError('The car could not be deleted. Please try again.');
        return;
      }

      setCars((prev) => prev.filter((c) => c.id !== deleteCar.id));
      setDeleteCar(null);
      router.refresh();
    } catch {
      setIsDeleting(false);
      setDeleteError('The car could not be deleted. Check your connection and try again.');
    }
  }

  const isFiltered = Boolean(searchQuery.trim()) || selectedFuel !== 'All' || onlyCertified || onlyFeatured;

  function clearFilters() {
    setSearchQuery('');
    setSelectedFuel('All');
    setOnlyCertified(false);
    setOnlyFeatured(false);
  }

  function askToDelete(car: Car) {
    setDeleteError('');
    setDeleteCar(car);
  }

  const chip = (on: boolean) =>
    `inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
      on
        ? 'border-(--adm-ink) bg-(--adm-ink) text-white'
        : 'border-(--adm-line-strong) bg-white text-(--adm-text) hover:border-(--adm-muted)'
    }`;

  return (
    <section aria-label="Cars" className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="relative xl:w-64 2xl:w-80">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-(--adm-muted)"
            aria-hidden
          />
          <input
            type="text"
            aria-label="Search cars"
            placeholder="Name, plate or city"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="adm-input"
            style={{ paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-(--adm-muted) hover:text-(--adm-text)"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="scrollbar-hide -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:flex-wrap sm:px-0">
          {fuelOptions.map((fuel) => (
            <button
              key={fuel}
              type="button"
              aria-pressed={selectedFuel === fuel}
              onClick={() => setSelectedFuel(fuel)}
              className={chip(selectedFuel === fuel)}
            >
              {fuel}
              <span className="tabular-nums opacity-60">
                {fuel === 'All' ? cars.length : cars.filter((c) => c.fuel === fuel).length}
              </span>
            </button>
          ))}
          <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-(--adm-line-strong)" />
          <button
            type="button"
            aria-pressed={onlyCertified}
            onClick={() => setOnlyCertified(!onlyCertified)}
            className={chip(onlyCertified)}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden />
            Certified
          </button>
          <button
            type="button"
            aria-pressed={onlyFeatured}
            onClick={() => setOnlyFeatured(!onlyFeatured)}
            className={chip(onlyFeatured)}
          >
            <Star className="h-4 w-4" aria-hidden />
            Starred
          </button>
        </div>

        <select
          aria-label="Sort cars"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          className="adm-input xl:ml-auto xl:w-44 2xl:w-52"
        >
          <option value="newest">Newest first</option>
          <option value="price-desc">Price, high to low</option>
          <option value="price-asc">Price, low to high</option>
          <option value="year-desc">Model year, newest</option>
          <option value="kms-asc">Fewest kilometres</option>
        </select>
      </div>

      {error && <Notice tone="error" messages={[error]} onDismiss={() => setError('')} />}

      {filteredCars.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl bg-white px-6 py-16 text-center">
          <CarIcon className="h-8 w-8 text-(--adm-muted)" aria-hidden />
          <h2 className="mt-4 text-base font-bold">{isFiltered ? 'No cars match' : 'No cars yet'}</h2>
          <p className="mt-1 max-w-sm text-sm text-(--adm-muted)">
            {isFiltered
              ? 'Try a different search, or clear the filters to see everything.'
              : 'Add your first car and it will appear here and on the website.'}
          </p>
          {isFiltered ? (
            <button type="button" onClick={clearFilters} className="adm-btn adm-btn-quiet mt-5">
              Clear filters
            </button>
          ) : (
            <Link href="/admin/cars/new" className="adm-btn adm-btn-primary mt-5">
              Add a car
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Wide screens: table */}
          <div className="hidden overflow-hidden rounded-2xl bg-white xl:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-(--adm-line) text-xs text-(--adm-muted)">
                <tr>
                  <th className="py-3 pl-5 pr-3 font-semibold">Car</th>
                  <th className="px-3 py-3 2xl:px-4 whitespace-nowrap font-semibold">Year and use</th>
                  <th className="px-3 py-3 2xl:px-4 font-semibold">Fuel</th>
                  <th className="px-3 py-3 2xl:px-4 text-right font-semibold">Price</th>
                  <th className="px-3 py-3 2xl:px-4 text-center font-semibold">Homepage</th>
                  <th className="py-3 pl-1 pr-5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--adm-line)">
                {filteredCars.map((car) => (
                  <tr key={car.id} className="group transition-colors hover:bg-[#f8f9fb]">
                    <td className="py-3 pl-5 pr-3">
                      <div className="flex items-center gap-4">
                        <CarPhoto car={car} sizes="128px" className="h-[4.75rem] w-28 2xl:h-[5.25rem] 2xl:w-32 shrink-0 rounded-lg" />
                        <div className="min-w-0">
                          <Link
                            href={`/admin/cars/${car.id}/edit`}
                            className="rounded text-[0.9375rem] font-bold hover:text-(--adm-red)"
                          >
                            {car.make} {car.model}
                          </Link>
                          <p className="mb-2 text-xs text-(--adm-muted)">{car.variant}</p>
                          <div className="flex items-center gap-2.5">
                            {car.regNumber && <NumberPlate number={car.regNumber} fuel={car.fuel} />}
                            {car.certified && <Certified />}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 2xl:px-4 tabular-nums">
                      <p className="font-semibold">{car.year}</p>
                      <p className="text-xs text-(--adm-muted)">{formatKms(car.kms)}</p>
                      <p className="text-xs text-(--adm-muted)">{ownersLabel(car.owners)}</p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 2xl:px-4">
                      <p className="font-semibold">{car.fuel === 'EV' ? 'Electric' : car.fuel}</p>
                      <p className="text-xs text-(--adm-muted)">{car.transmission}</p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 2xl:px-4 text-right tabular-nums">
                      <p className="text-base font-extrabold tracking-tight">{rupees(car.price)}</p>
                      <p className="text-xs text-(--adm-muted)">{rupeesExact(car.price)}</p>
                    </td>
                    <td className="px-3 py-3 2xl:px-4 text-center">
                      <StarButton car={car} busy={togglingId === car.id} onToggle={toggleFeatured} />
                    </td>
                    <td className="py-3 pl-1 pr-5">
                      <div className="flex items-center justify-end gap-1">
                        <ViewLink car={car} />
                        <DeleteButton car={car} onDelete={askToDelete} />
                        <Link href={`/admin/cars/${car.id}/edit`} className="adm-btn adm-btn-quiet ml-1">
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phones and tablets: photo cards */}
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:hidden">
            {filteredCars.map((car) => (
              <li key={car.id} className="flex flex-col overflow-hidden rounded-2xl bg-white">
                <Link href={`/admin/cars/${car.id}/edit`} className="relative block" tabIndex={-1} aria-hidden>
                  <CarPhoto
                    car={car}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="aspect-[16/10] w-full"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/admin/cars/${car.id}/edit`} className="rounded text-base font-bold">
                        {car.make} {car.model}
                      </Link>
                      <p className="truncate text-xs text-(--adm-muted)">{car.variant}</p>
                    </div>
                    <p className="shrink-0 text-base font-extrabold tracking-tight tabular-nums">{rupees(car.price)}</p>
                  </div>
                  <p className="mt-2 text-sm tabular-nums text-(--adm-muted)">
                    {car.year}, {formatKms(car.kms)}, {car.fuel === 'EV' ? 'electric' : car.fuel.toLowerCase()},{' '}
                    {car.transmission.toLowerCase()}
                  </p>
                  <div className="mb-3 mt-3 flex flex-wrap items-center gap-2.5">
                    {car.regNumber && <NumberPlate number={car.regNumber} fuel={car.fuel} />}
                    {car.certified && <Certified />}
                  </div>
                  <div className="mt-auto flex items-center gap-1 border-t border-(--adm-line) pt-3">
                    <Link href={`/admin/cars/${car.id}/edit`} className="adm-btn adm-btn-quiet mr-auto">
                      <Pencil className="h-3.5 w-3.5" aria-hidden />
                      Edit
                    </Link>
                    <StarButton car={car} busy={togglingId === car.id} onToggle={toggleFeatured} />
                    <ViewLink car={car} />
                    <DeleteButton car={car} onDelete={askToDelete} />
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {isFiltered && (
            <p className="text-sm text-(--adm-muted)" role="status">
              Showing {filteredCars.length} of {cars.length} cars.{' '}
              <button
                type="button"
                onClick={clearFilters}
                className="cursor-pointer rounded font-semibold text-(--adm-text) underline underline-offset-2"
              >
                Clear filters
              </button>
            </p>
          )}
        </>
      )}

      {deleteCar && (
        <Dialog title="Delete this car?" busy={isDeleting} onClose={() => setDeleteCar(null)}>
          <div className="mt-4 flex items-center gap-4">
            <CarPhoto car={deleteCar} sizes="112px" className="h-[4.5rem] w-28 shrink-0 rounded-lg" />
            <div className="min-w-0">
              <p className="font-bold">
                {deleteCar.make} {deleteCar.model}
              </p>
              <p className="mb-2 truncate text-xs text-(--adm-muted)">{deleteCar.variant}</p>
              {deleteCar.regNumber && <NumberPlate number={deleteCar.regNumber} fuel={deleteCar.fuel} />}
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-(--adm-muted)">
            It will be removed from the website and from this list. You can&rsquo;t undo this.
          </p>
          {deleteError && (
            <div className="mt-4">
              <Notice tone="error" messages={[deleteError]} />
            </div>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteCar(null)}
              disabled={isDeleting}
              className="adm-btn adm-btn-quiet"
            >
              Keep car
            </button>
            <button type="button" onClick={confirmDelete} disabled={isDeleting} className="adm-btn adm-btn-primary">
              {isDeleting ? 'Deleting…' : 'Delete car'}
            </button>
          </div>
        </Dialog>
      )}
    </section>
  );
}

function ownersLabel(owners: number) {
  return `${owners} ${owners === 1 ? 'owner' : 'owners'}`;
}

function CarPhoto({ car, sizes, className }: { car: Car; sizes: string; className: string }) {
  return (
    <span className={`relative flex items-center justify-center overflow-hidden bg-(--adm-canvas) ${className}`}>
      {car.image ? (
        <Image src={car.image} alt="" fill sizes={sizes} className="object-cover" />
      ) : (
        <CarIcon className="h-6 w-6 text-(--adm-muted)" aria-hidden />
      )}
    </span>
  );
}

function Certified() {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0a6b34]">
      <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
      Certified
    </span>
  );
}

function StarButton({ car, busy, onToggle }: { car: Car; busy: boolean; onToggle: (car: Car) => void }) {
  return (
    <button
      type="button"
      onClick={() => onToggle(car)}
      disabled={busy}
      aria-pressed={Boolean(car.featured)}
      aria-label={`Star ${car.make} ${car.model} for the homepage`}
      title={car.featured ? 'Starred: shows on the homepage' : 'Star to show on the homepage'}
      className="adm-icon-btn"
    >
      <Star className={`h-5 w-5 ${car.featured ? 'fill-[#f5a300] text-[#f5a300]' : ''}`} />
    </button>
  );
}

function ViewLink({ car }: { car: Car }) {
  return (
    <Link
      href={`/pre-owned-cars/${car.id}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`View ${car.make} ${car.model} on the website`}
      title="View on the website"
      className="adm-icon-btn"
    >
      <ExternalLink className="h-4 w-4" />
    </Link>
  );
}

function DeleteButton({ car, onDelete }: { car: Car; onDelete: (car: Car) => void }) {
  return (
    <button
      type="button"
      onClick={() => onDelete(car)}
      aria-label={`Delete ${car.make} ${car.model}`}
      title="Delete"
      className="adm-icon-btn adm-icon-btn-danger"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
