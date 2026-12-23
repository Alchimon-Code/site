import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell py-16 lg:py-24">
      <h1>Страница не найдена</h1>
      <p className="mt-4 max-w-[60ch] text-lg text-muted">Проверьте адрес. Если вы искали изделие, его кода может не быть в базе: найдите серию в общем списке или добавьте позицию в заявку.</p>
      <div className="mt-8 flex flex-wrap gap-2"><Link className="btn btn-ink" href="/catalog">Каталог</Link><Link className="btn" href="/">Все серии</Link><Link className="btn" href="/rfq">Заявка</Link></div>
    </div>
  );
}
