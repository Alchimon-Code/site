export default function Loading() {
  return (
    <div role="status">
      <h1>Каталог</h1>
      <p className="mt-4 text-muted">Загрузка позиций…</p>
      <div aria-hidden className="mt-3 border border-line">
        {Array.from({ length: 12 }, (_, i) => <div key={i} className="h-9 border-b border-line odd:bg-panel" />)}
      </div>
    </div>
  );
}
