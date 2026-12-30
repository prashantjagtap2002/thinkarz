import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { getCarByIdAdmin } from '@/lib/carsStore';
import CarForm from '@/components/admin/CarForm';
import { BackToInventory } from '@/components/admin/BackToInventory';
import { NumberPlate } from '@/components/admin/ui';

export const dynamic = 'force-dynamic';

export default async function EditCarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const car = await getCarByIdAdmin(id);

  if (!car) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <BackToInventory />
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {car.make} {car.model}
            </h1>
            {car.regNumber && <NumberPlate number={car.regNumber} fuel={car.fuel} />}
          </div>
        </div>
        <Link
          href={`/pre-owned-cars/${car.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="adm-btn adm-btn-quiet self-start sm:self-auto"
        >
          View on website
          <ExternalLink className="h-4 w-4 text-(--adm-muted)" aria-hidden />
        </Link>
      </div>
      <CarForm car={car} />
    </div>
  );
}
