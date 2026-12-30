import CarForm from '@/components/admin/CarForm';
import { BackToInventory } from '@/components/admin/BackToInventory';

export default function NewCarPage() {
  return (
    <div className="space-y-6">
      <div>
        <BackToInventory />
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Add a car</h1>
      </div>
      <CarForm />
    </div>
  );
}
