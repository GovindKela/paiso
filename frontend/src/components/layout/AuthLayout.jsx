import BrandLogo from '../BrandLogo.jsx'

/** Split screen for logged-out pages (log in, sign up): brand panel on wide screens, form on the right. */
export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between bg-brand-700 p-12 text-white lg:flex">
        <BrandLogo inverted />
        <div className="max-w-md">
          <h2 className="text-4xl leading-tight font-bold">Money made simple, for every age.</h2>
          <p className="mt-4 text-lg text-white/80">
            Track spending, save for what matters and learn good money habits, all in one safe place.
          </p>
        </div>
        <p className="text-sm text-white/75">For kids, students, families and grandparents alike.</p>
      </aside>

      <main className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden">
            <BrandLogo />
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}
