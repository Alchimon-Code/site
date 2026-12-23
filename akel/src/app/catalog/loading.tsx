export default function Loading() {
  return (
    <div role="status" className="shell py-8 lg:py-10">
      <h1>Каталог</h1>
      <p className="mt-2 text-muted">Загрузка позиций…</p>
      <div aria-hidden className="mt-8 grid gap-10 lg:grid-cols-[15.5rem_minmax(0,1fr)]">
        <div className="hidden content-start gap-3 lg:grid">{Array.from({ length: 9 }, (_, i) => <span key={i} className="h-8 rounded-md bg-panel" />)}</div>
        <div className="grid content-start gap-3">{Array.from({ length: 8 }, (_, i) => <span key={i} className="h-14 rounded-md bg-panel" />)}</div>
      </div>
    </div>
  );
}
