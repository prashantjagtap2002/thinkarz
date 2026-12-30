'use client';

import { FormEvent, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, ExternalLink, ImagePlus, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import type { Car } from '@/lib/cars';
import { formatKms, formatPrice, validatePrice, MAX_CAR_PRICE, MIN_CAR_PRICE } from '@/lib/cars';
import { rupees, rupeesExact } from '@/lib/adminFormat';
import { Field, Notice, Panel, Switch } from '@/components/admin/ui';

type FormState = {
  make: string;
  model: string;
  variant: string;
  year: string;
  fuel: string;
  kms: string;
  price: string;
  image: string;
  images: string[];
  certified: boolean;
  transmission: Car['transmission'];
  bodyType: string;
  owners: string;
  city: string;
  sellerType: string;
  regNumber: string;
  color: string;
  seats: string;
  engine: string;
  power: string; // stored as a bare number; the "bhp" unit is appended on save
  mileageValue: string;
  mileageUnit: string;
  insuranceValidTill: string; // stored as "YYYY-MM" for the month picker
  features: string;
  description: string;
  featured: boolean;
};

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

// "118.36 bhp" -> "118.36". Keeps the form numeric-only while the stored value
// keeps its human-readable unit.
function numericPart(value?: string): string {
  if (!value) return '';
  const match = value.replace(/,/g, '').match(/-?\d+(\.\d+)?/);
  return match ? match[0] : '';
}

const MILEAGE_UNITS = ['kmpl', 'km/kg', 'km'] as const;

function mileageUnitOf(value: string | undefined, fuel: string | undefined): string {
  const lower = (value ?? '').toLowerCase();
  if (lower.includes('kmpl')) return 'kmpl';
  if (lower.includes('km/kg')) return 'km/kg';
  if (lower.includes('km')) return 'km';
  // Sensible default for a brand new listing.
  if (fuel === 'EV') return 'km';
  if (fuel === 'CNG') return 'km/kg';
  return 'kmpl';
}

// "Dec 2028" <-> "2028-12" so <input type="month"> can drive the value while
// the database keeps the display format the rest of the site already renders.
function toMonthInput(value?: string): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}$/.test(trimmed)) return trimmed;

  const match = trimmed.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (match) {
    const index = MONTHS.findIndex((m) => m.toLowerCase() === match[1].slice(0, 3).toLowerCase());
    if (index >= 0) return `${match[2]}-${String(index + 1).padStart(2, '0')}`;
  }
  return '';
}

function fromMonthInput(value: string): string {
  const match = value.match(/^(\d{4})-(\d{2})$/);
  if (!match) return '';
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return '';
  return `${MONTHS[monthIndex]} ${match[1]}`;
}

function carToFormState(car?: Car): FormState {
  return {
    make: car?.make ?? '',
    model: car?.model ?? '',
    variant: car?.variant ?? '',
    year: car ? String(car.year) : String(new Date().getFullYear()),
    fuel: car?.fuel ?? 'Petrol',
    kms: car ? String(car.kms) : '',
    price: car ? String(car.price) : '',
    image: car?.image ?? '',
    images: car?.images ?? [],
    certified: car?.certified ?? false,
    transmission: car?.transmission ?? 'Automatic',
    bodyType: car?.bodyType ?? 'SUV',
    owners: car ? String(car.owners) : '1',
    city: car?.city ?? 'Mumbai',
    sellerType: car?.sellerType ?? 'Dealer',
    regNumber: car?.regNumber ?? '',
    color: car?.color ?? '',
    seats: car ? String(car.seats) : '5',
    engine: car?.engine ?? '',
    power: numericPart(car?.power),
    mileageValue: numericPart(car?.mileage),
    mileageUnit: mileageUnitOf(car?.mileage, car?.fuel),
    insuranceValidTill: toMonthInput(car?.insuranceValidTill),
    features: car?.features?.join('\n') ?? '',
    description: car?.description ?? '',
    featured: car?.featured ?? false,
  };
}

function formStateToPayload(form: FormState) {
  return {
    make: form.make,
    model: form.model,
    variant: form.variant,
    year: Number(form.year),
    fuel: form.fuel,
    kms: Number(form.kms),
    price: Number(form.price),
    image: form.image,
    images: form.images,
    certified: form.certified,
    transmission: form.transmission,
    bodyType: form.bodyType,
    owners: Number(form.owners),
    city: form.city,
    sellerType: form.sellerType,
    regNumber: form.regNumber,
    color: form.color,
    seats: Number(form.seats),
    engine: form.engine,
    power: form.power ? `${form.power} bhp` : '',
    mileage: form.mileageValue ? `${form.mileageValue} ${form.mileageUnit}` : '',
    insuranceValidTill: fromMonthInput(form.insuranceValidTill),
    features: form.features
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean),
    description: form.description,
    featured: form.featured,
  };
}

export default function CarForm({ car }: { car?: Car }) {
  const router = useRouter();
  const isEdit = Boolean(car);
  const [form, setForm] = useState<FormState>(carToFormState(car));
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [showDirectUrl, setShowDirectUrl] = useState(false);
  const [newFeatureInput, setNewFeatureInput] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  /** Uploads one file to R2 and returns its public path, or null on failure. */
  async function uploadOne(file: File): Promise<string | null> {
    if (!file.type.match(/^image\/(jpeg|png|webp)$/)) {
      setErrors(['Please upload a valid JPG, PNG, or WEBP image.']);
      return null;
    }
    if (file.size > 8 * 1024 * 1024) {
      setErrors([`"${file.name}" is over 8MB. Please compress it and try again.`]);
      return null;
    }

    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body });
      const data = await res.json();

      if (!res.ok) {
        setErrors([data.error || 'Failed to upload the photo. Please try again.']);
        return null;
      }
      return data.path as string;
    } catch {
      setErrors(['Network error while uploading the photo.']);
      return null;
    }
  }

  async function handleImageUpload(file: File) {
    setIsUploading(true);
    setErrors([]);
    const path = await uploadOne(file);
    setIsUploading(false);
    if (path) set('image', path);
  }

  async function handleGalleryUpload(files: FileList | File[]) {
    const list = Array.from(files);
    if (list.length === 0) return;

    setIsUploadingGallery(true);
    setErrors([]);

    const uploaded: string[] = [];
    // Sequential rather than parallel: the R2 route handles one file per
    // request, and this keeps the order the admin picked.
    for (const file of list) {
      const path = await uploadOne(file);
      if (path) uploaded.push(path);
    }

    setIsUploadingGallery(false);
    if (uploaded.length > 0) {
      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploaded] }));
    }
  }

  function removeGalleryImage(index: number) {
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
  }

  function moveGalleryImage(index: number, delta: number) {
    setForm((prev) => {
      const next = [...prev.images];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, images: next };
    });
  }

  function handleDrop(e: React.DragEvent<HTMLElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleImageUpload(file);
  }

  function addFeature() {
    if (!newFeatureInput.trim()) return;
    const current = form.features ? form.features.split('\n').filter(Boolean) : [];
    if (!current.includes(newFeatureInput.trim())) {
      const updated = [...current, newFeatureInput.trim()].join('\n');
      set('features', updated);
    }
    setNewFeatureInput('');
  }

  function removeFeature(index: number) {
    const current = form.features.split('\n').filter(Boolean);
    current.splice(index, 1);
    set('features', current.join('\n'));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    const validationErrors: string[] = [];

    if (!form.image) {
      validationErrors.push('Please upload or provide a vehicle photo.');
    }

    const priceValue = Number(form.price);
    const priceMessage = validatePrice(priceValue);
    if (priceMessage) validationErrors.push(priceMessage);

    if (!form.power || Number(form.power) <= 0) {
      validationErrors.push('Max power must be a number greater than zero.');
    }

    if (!form.mileageValue || Number(form.mileageValue) <= 0) {
      validationErrors.push('Mileage / range must be a number greater than zero.');
    }

    if (!fromMonthInput(form.insuranceValidTill)) {
      validationErrors.push('Please choose the month and year the insurance is valid till.');
    }

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setErrors([]);
    setIsSaving(true);

    const url = isEdit ? `/api/admin/cars/${car!.id}` : '/api/admin/cars';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formStateToPayload(form)),
      });
      const data = await res.json();
      setIsSaving(false);

      if (!res.ok) {
        setErrors(data.errors || [data.error || 'Something went wrong']);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      router.push('/admin');
      router.refresh();
    } catch {
      setIsSaving(false);
      setErrors(['The car could not be saved. Please try again.']);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const featureList = form.features.split('\n').map((f) => f.trim()).filter(Boolean);
  const priceError = form.price === '' ? null : validatePrice(Number(form.price));

  const currentYear = new Date().getFullYear();

  const saveButton = (
    <button type="submit" disabled={isSaving || isUploading || isUploadingGallery} className="adm-btn adm-btn-primary flex-1">
      {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Add to showroom'}
    </button>
  );
  const cancelButton = (
    <button type="button" onClick={() => router.push('/admin')} className="adm-btn adm-btn-quiet">
      Cancel
    </button>
  );

  return (
    <form onSubmit={handleSubmit} className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-4">
        <Notice tone="error" messages={errors} onDismiss={() => setErrors([])} />

        <Panel title="Photos" aside="JPG, PNG or WEBP, up to 8 MB each">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImageUpload(file);
              e.target.value = '';
            }}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              if (e.target.files) handleGalleryUpload(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div className="grid gap-6 md:grid-cols-[1.35fr_1fr]">
            <div>
              <h3 className="adm-label">Cover photo</h3>
              {form.image ? (
                <>
                  <div className="aspect-[4/3] overflow-hidden rounded-xl bg-(--adm-canvas)">
                    <Photo src={form.image} alt="Cover photo" />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="adm-btn adm-btn-quiet"
                    >
                      <RefreshCw className={`h-4 w-4 ${isUploading ? 'animate-spin' : ''}`} aria-hidden />
                      {isUploading ? 'Uploading…' : 'Replace'}
                    </button>
                    <a
                      href={form.image}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open full-size photo"
                      title="Open full size"
                      className="adm-icon-btn"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => set('image', '')}
                      disabled={isUploading}
                      aria-label="Remove cover photo"
                      title="Remove"
                      className="adm-icon-btn adm-icon-btn-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className={`flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 text-center transition-colors ${
                    isDragging
                      ? 'border-(--adm-red) bg-[#fdf1f1]'
                      : 'border-(--adm-line-strong) bg-[#f8f9fb] hover:border-(--adm-muted)'
                  }`}
                >
                  <ImagePlus className="h-8 w-8 text-(--adm-muted)" aria-hidden />
                  <span className="mt-3 text-sm font-semibold" aria-live="polite">
                    {isUploading ? 'Uploading…' : 'Drop a photo here, or click to choose'}
                  </span>
                  <span className="mt-1 text-xs text-(--adm-muted)">This is the first photo buyers see</span>
                </button>
              )}
            </div>

            <div>
              <h3 className="adm-label">
                More photos
                {form.images.length > 0 && (
                  <span className="ml-1.5 font-normal text-(--adm-muted)">{form.images.length}</span>
                )}
              </h3>
              <ul className="grid grid-cols-2 gap-3">
                {form.images.map((src, i) => (
                  <li key={src + i} className="overflow-hidden rounded-xl bg-(--adm-canvas)">
                    <div className="aspect-[4/3]">
                      <Photo src={src} alt={`Photo ${i + 2}`} />
                    </div>
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={() => moveGalleryImage(i, -1)}
                        disabled={i === 0}
                        aria-label={`Move photo ${i + 2} earlier`}
                        className="adm-icon-btn"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveGalleryImage(i, 1)}
                        disabled={i === form.images.length - 1}
                        aria-label={`Move photo ${i + 2} later`}
                        className="adm-icon-btn"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeGalleryImage(i)}
                        aria-label={`Remove photo ${i + 2}`}
                        className="adm-icon-btn adm-icon-btn-danger ml-auto"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    disabled={isUploadingGallery}
                    className="flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-(--adm-line-strong) bg-[#f8f9fb] text-sm font-semibold transition-colors hover:border-(--adm-muted)"
                  >
                    <Plus className="h-5 w-5 text-(--adm-muted)" aria-hidden />
                    <span aria-live="polite">{isUploadingGallery ? 'Uploading…' : 'Add photos'}</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={() => setShowDirectUrl(!showDirectUrl)}
              aria-expanded={showDirectUrl}
              className="cursor-pointer rounded text-sm font-semibold text-(--adm-muted) underline underline-offset-2 hover:text-(--adm-text)"
            >
              {showDirectUrl ? 'Hide cover photo link' : 'Use a photo link instead'}
            </button>
            {showDirectUrl && (
              <input
                aria-label="Cover photo link"
                className="adm-input mt-3"
                value={form.image}
                onChange={(e) => set('image', e.target.value)}
                placeholder="https://"
              />
            )}
          </div>
        </Panel>

        <Panel title="The car">
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field id="make" label="Make">
              <input
                id="make"
                className="adm-input"
                value={form.make}
                onChange={(e) => set('make', e.target.value)}
                placeholder="Kia"
                required
              />
            </Field>
            <Field id="model" label="Model">
              <input
                id="model"
                className="adm-input"
                value={form.model}
                onChange={(e) => set('model', e.target.value)}
                placeholder="Sonet"
                required
              />
            </Field>
            <Field id="variant" label="Variant">
              <input
                id="variant"
                className="adm-input"
                value={form.variant}
                onChange={(e) => set('variant', e.target.value)}
                placeholder="GTX Plus"
                required
              />
            </Field>
            <Field id="regNumber" label="Registration number">
              <input
                id="regNumber"
                className="adm-input font-semibold uppercase tracking-wide"
                value={form.regNumber}
                onChange={(e) => set('regNumber', e.target.value.toUpperCase())}
                placeholder="MH02 GE 6125"
                required
              />
            </Field>
            <Field id="year" label="Year">
              <input
                id="year"
                type="number"
                className="adm-input"
                value={form.year}
                onChange={(e) => set('year', e.target.value)}
                min="2000"
                max={currentYear + 1}
                required
              />
            </Field>
            <Field id="bodyType" label="Body type">
              <select
                id="bodyType"
                className="adm-input"
                value={form.bodyType}
                onChange={(e) => set('bodyType', e.target.value)}
                required
              >
                <option value="SUV">SUV</option>
                <option value="Sedan">Sedan</option>
                <option value="Hatchback">Hatchback</option>
                <option value="MUV">MUV / MPV</option>
                <option value="Coupe">Coupe</option>
                <option value="Luxury">Luxury</option>
              </select>
            </Field>
            <Field id="color" label="Colour">
              <input
                id="color"
                className="adm-input"
                value={form.color}
                onChange={(e) => set('color', e.target.value)}
                placeholder="Polar White"
                required
              />
            </Field>
            <Field id="seats" label="Seats">
              <input
                id="seats"
                type="number"
                className="adm-input"
                value={form.seats}
                onChange={(e) => set('seats', e.target.value)}
                min="2"
                max="9"
                required
              />
            </Field>
            <Field id="city" label="City">
              <input
                id="city"
                className="adm-input"
                value={form.city}
                onChange={(e) => set('city', e.target.value)}
                placeholder="Mumbai"
                required
              />
            </Field>
          </div>
        </Panel>

        <Panel title="Price and history">
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field
              id="price"
              label="Price"
              hint={
                form.price === '' ? (
                  'In rupees, without commas'
                ) : priceError ? (
                  <span className="font-semibold text-[#b4161b]">{priceError}</span>
                ) : (
                  <>
                    <span className="font-semibold text-(--adm-text)">{rupees(Number(form.price))}</span>,{' '}
                    {rupeesExact(Number(form.price))}
                  </>
                )
              }
            >
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-(--adm-muted)">
                  ₹
                </span>
                <input
                  id="price"
                  type="number"
                  inputMode="numeric"
                  className="adm-input"
                  style={{ paddingLeft: '1.875rem' }}
                  value={form.price}
                  onChange={(e) => set('price', e.target.value)}
                  placeholder="1375000"
                  min={MIN_CAR_PRICE}
                  max={MAX_CAR_PRICE}
                  step="1"
                  required
                />
              </div>
            </Field>
            <Field
              id="kms"
              label="Kilometres driven"
              hint={form.kms && !isNaN(Number(form.kms)) ? formatKms(Number(form.kms)) : undefined}
            >
              <input
                id="kms"
                type="number"
                inputMode="numeric"
                className="adm-input"
                value={form.kms}
                onChange={(e) => set('kms', e.target.value)}
                placeholder="14500"
                min="0"
                max="1000000"
                step="1"
                required
              />
            </Field>
            <Field id="owners" label="Owners so far">
              <select
                id="owners"
                className="adm-input"
                value={form.owners}
                onChange={(e) => set('owners', e.target.value)}
                required
              >
                <option value="1">1st owner</option>
                <option value="2">2nd owner</option>
                <option value="3">3rd owner</option>
                <option value="4">4th owner or more</option>
              </select>
            </Field>
            <Field id="sellerType" label="Sold by">
              <select
                id="sellerType"
                className="adm-input"
                value={form.sellerType}
                onChange={(e) => set('sellerType', e.target.value)}
                required
              >
                <option value="Dealer">Dealer</option>
                <option value="Individual">Individual</option>
              </select>
            </Field>
            <Field
              id="insuranceValidTill"
              label="Insurance valid till"
              hint={
                form.insuranceValidTill
                  ? `Shown on the website as ${fromMonthInput(form.insuranceValidTill)}`
                  : 'Pick the month and year'
              }
            >
              <input
                id="insuranceValidTill"
                type="month"
                className="adm-input"
                value={form.insuranceValidTill}
                onChange={(e) => set('insuranceValidTill', e.target.value)}
                min={`${currentYear - 1}-01`}
                max={`${currentYear + 15}-12`}
                required
              />
            </Field>
          </div>
        </Panel>

        <Panel title="Engine and performance">
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field id="fuel" label="Fuel">
              <select
                id="fuel"
                className="adm-input"
                value={form.fuel}
                onChange={(e) => set('fuel', e.target.value)}
                required
              >
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="EV">Electric (EV)</option>
                <option value="Hybrid">Hybrid</option>
                <option value="CNG">CNG</option>
              </select>
            </Field>
            <Field id="transmission" label="Transmission">
              <select
                id="transmission"
                className="adm-input"
                value={form.transmission}
                onChange={(e) => set('transmission', e.target.value as Car['transmission'])}
                required
              >
                <option value="Automatic">Automatic</option>
                <option value="Manual">Manual</option>
              </select>
            </Field>
            <Field id="engine" label={form.fuel === 'EV' ? 'Battery' : 'Engine'}>
              <input
                id="engine"
                className="adm-input"
                value={form.engine}
                onChange={(e) => set('engine', e.target.value)}
                placeholder={form.fuel === 'EV' ? '50.3 kWh battery' : '998 cc Turbo'}
                required
              />
            </Field>
            <Field id="power" label="Max power">
              <div className="relative">
                <input
                  id="power"
                  type="number"
                  inputMode="decimal"
                  className="adm-input"
                  style={{ paddingRight: '3.25rem' }}
                  value={form.power}
                  onChange={(e) => set('power', e.target.value)}
                  placeholder="118.36"
                  min="1"
                  max="2000"
                  step="0.01"
                  required
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-(--adm-muted)">
                  bhp
                </span>
              </div>
            </Field>
            <Field id="mileageValue" label={form.fuel === 'EV' ? 'Range on a full charge' : 'Mileage'}>
              <div className="flex gap-2">
                <input
                  id="mileageValue"
                  type="number"
                  inputMode="decimal"
                  className="adm-input min-w-0"
                  value={form.mileageValue}
                  onChange={(e) => set('mileageValue', e.target.value)}
                  placeholder={form.fuel === 'EV' ? '461' : '18.4'}
                  min="0"
                  max="2000"
                  step="0.1"
                  required
                />
                <div className="w-28 shrink-0">
                  <select
                    className="adm-input"
                    value={form.mileageUnit}
                    onChange={(e) => set('mileageUnit', e.target.value)}
                    aria-label="Mileage unit"
                  >
                    {MILEAGE_UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </Field>
          </div>
        </Panel>

        <Panel title="Description and features">
          <Field id="description" label="Description (optional)">
            <textarea
              id="description"
              className="adm-input min-h-32 leading-relaxed"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Condition, service history, warranty, anything a buyer would ask about"
            />
          </Field>

          <Field id="newFeature" label="Features" className="mt-5">
            <div className="flex gap-2">
              <input
                id="newFeature"
                type="text"
                className="adm-input"
                value={newFeatureInput}
                onChange={(e) => setNewFeatureInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addFeature();
                  }
                }}
                placeholder="Panoramic sunroof"
              />
              <button type="button" onClick={addFeature} className="adm-btn adm-btn-ink min-h-11!">
                Add
              </button>
            </div>
          </Field>
          {featureList.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {featureList.map((feature, i) => (
                <li
                  key={feature + i}
                  className="inline-flex items-center rounded-full bg-(--adm-canvas) py-0.5 pl-3 pr-1 text-sm"
                >
                  {feature}
                  <button
                    type="button"
                    onClick={() => removeFeature(i)}
                    aria-label={`Remove ${feature}`}
                    className="ml-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-(--adm-muted) transition-colors hover:bg-white hover:text-[#b4161b]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-8">
        <div className="hidden xl:block">
          <h2 className="mb-3 text-sm font-semibold text-(--adm-muted)">What buyers will see</h2>
          <BuyerPreview form={form} />
        </div>
        <div className="divide-y divide-(--adm-line) rounded-2xl bg-white px-5 py-2">
          <Switch
            checked={form.certified}
            onChange={(next) => set('certified', next)}
            label="140-point certified"
            description="Adds the Certified badge to the listing."
          />
          <Switch
            checked={form.featured}
            onChange={(next) => set('featured', next)}
            label="Star for the homepage"
            description="The newest 4 starred cars show on the homepage."
          />
        </div>
        <div className="hidden gap-2 xl:flex">
          {cancelButton}
          {saveButton}
        </div>
      </aside>

      <div className="sticky bottom-0 z-20 -mx-4 flex gap-2 border-t border-(--adm-line) bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 xl:hidden">
        {cancelButton}
        {saveButton}
      </div>
    </form>
  );
}

/** Plain <img>: a pasted link can be any host, which next/image would reject. */
function Photo({ src, alt }: { src: string; alt: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className="h-full w-full object-cover" />;
}

/** Mirrors components/CarCard.tsx, but tolerates a half-filled form. */
function BuyerPreview({ form }: { form: FormState }) {
  const name = [form.make, form.model].filter(Boolean).join(' - ');
  const details = [
    form.year,
    form.fuel,
    form.kms ? formatKms(Number(form.kms)) : '',
    form.color,
  ].filter(Boolean);

  return (
    <div className="overflow-hidden rounded-xl border border-(--adm-line) bg-white text-center">
      <div className="relative aspect-[4/3] bg-[#e6e8ed]">
        {form.image ? (
          <Photo src={form.image} alt="" />
        ) : (
          <span className="flex h-full items-center justify-center text-sm text-(--adm-muted)">No photo yet</span>
        )}
        {form.certified && (
          <span className="absolute left-3 top-3 rounded-full bg-(--adm-red) px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
            Certified
          </span>
        )}
      </div>
      <div className="p-4">
        <p className="truncate text-sm font-bold uppercase">{name || 'Make - Model'}</p>
        <p className="mt-1 truncate text-xs font-semibold text-(--adm-muted)">{form.variant || 'Variant'}</p>
        <p className="mt-1 text-xs text-(--adm-muted)">{details.join(' · ')}</p>
        <p className="mt-3 border-t border-(--adm-line) pt-3 text-lg font-extrabold">
          {form.price ? formatPrice(Number(form.price)) : 'Price'}
        </p>
      </div>
    </div>
  );
}
