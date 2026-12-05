import { Link } from 'react-router'
import BrandLogo from '../components/BrandLogo.jsx'

const CONTENT = {
  terms: {
    title: 'Terms of Use',
    points: [
      'Paiso helps you track money you enter yourself. It does not move money or give financial advice.',
      'Keep your password private. You are responsible for activity on your account.',
      'You can delete your account and data at any time from Profile.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    points: [
      'We store your name, phone number, optional email, the answers you give at sign-up, and the transactions and goals you add.',
      'Passwords are stored only as secure hashes. Your data is not sold or shared with advertisers.',
      'Deleting your account permanently removes your data from Paiso.',
    ],
  },
}

/** shortcut: placeholder legal text. Replace with reviewed Terms and Privacy Policy before launch. */
export default function LegalPage({ kind }) {
  const page = CONTENT[kind]
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <title>{`${page.title} · Paiso`}</title>
      <Link to="/login" aria-label="Paiso home">
        <BrandLogo />
      </Link>
      <h1 className="mt-10 text-3xl font-bold text-ink">{page.title}</h1>
      <p className="mt-4 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-base font-medium text-warning">
        Draft: this is a short placeholder. The full {page.title.toLowerCase()} will be published before Paiso launches.
      </p>
      <ul className="mt-6 list-disc space-y-3 pl-6 text-lg text-ink">
        {page.points.map((p) => <li key={p}>{p}</li>)}
      </ul>
    </div>
  )
}
