import Icon from './Icon.jsx'

// Mobile: sticky translucent app bar. Desktop: large inline title.
export default function PageHeader({ title, subtitle, back, action }) {
  return (
    <header className="pt-safe sticky top-0 z-20 -mx-4 mb-4 bg-neutral-950/85 px-4 backdrop-blur-lg md:static md:mx-0 md:mb-8 md:bg-transparent md:px-0 md:pt-10 md:backdrop-blur-none">
      <div className="flex h-14 items-center gap-2 md:h-auto md:gap-3">
        {back && (
          <a href={back} aria-label="Back"
            className="-ml-2 grid size-10 shrink-0 place-items-center rounded-full text-neutral-300 hover:bg-white/5 md:ml-0 md:border md:border-white/10">
            <Icon name="chevronLeft" className="size-5" strokeWidth={2} />
          </a>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold md:text-3xl md:font-bold md:tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1 hidden text-sm text-neutral-400 md:block">{subtitle}</p>}
        </div>
        {action}
      </div>
    </header>
  )
}
