import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-[65ch] py-8">
      <h1>Страница не найдена</h1>
      <p className="mt-2">Проверьте адрес. Если вы искали изделие, его кода может не быть в базе: найдите серию в общем списке или добавьте позицию в заявку.</p>
      <div className="mt-4 flex flex-wrap gap-2"><Link className="btn" href="/catalog">Каталог</Link><Link className="btn" href="/">Все серии</Link><Link className="btn" href="/rfq">Заявка</Link></div>
    </div>
  );
}
