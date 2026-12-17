import Link from "next/link";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-black/5 bg-white/80 backdrop-blur-md">
      <nav className="flex items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-2xl bg-blue-600 text-lg font-bold text-white shadow-sm">
            M
          </span>
          <span className="font-display text-xl font-extrabold text-gray-800">
            Marketplace
          </span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/sell"
            className="rounded-full px-4 py-2.5 text-sm font-bold text-blue-700 transition-colors hover:bg-blue-50"
          >
            Sell &amp; get paid
          </Link>
          <Link
            href="/create"
            className="rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-200 transition-colors hover:bg-blue-700"
          >
            + Create listing
          </Link>
        </div>
      </nav>
    </header>
  );
}
