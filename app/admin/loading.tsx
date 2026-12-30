export default function AdminLoading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-6">
      <div className="adm-skeleton h-9 w-48" />
      <div className="adm-skeleton h-52" />
      <div className="adm-skeleton h-96" />
    </div>
  );
}
