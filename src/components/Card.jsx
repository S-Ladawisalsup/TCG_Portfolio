export default function Card({ title, subtitle, value }) {
  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition active:scale-[0.98] md:hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="aspect-[5/7] bg-gradient-to-br from-indigo-400 to-fuchsia-500" />
      <div className="p-3">
        <h3 className="truncate text-sm font-semibold sm:text-base">{title}</h3>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        <p className="mt-1 text-sm font-medium text-indigo-600 dark:text-indigo-400">${value}</p>
      </div>
    </article>
  )
}
