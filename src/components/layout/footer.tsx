import Link from "next/link";
import { Logo } from "../ui/misc";

const SOCIAL: { key: string; label: string; path: string }[] = [
  { key: "NEXT_PUBLIC_SOCIAL_FACEBOOK", label: "Facebook", path: "M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v9h4v-9H17l.5-4h-4V9c0-.6.4-1 1-1z" },
  { key: "NEXT_PUBLIC_SOCIAL_INSTAGRAM", label: "Instagram", path: "M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.3-3.3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z" },
  { key: "NEXT_PUBLIC_SOCIAL_X", label: "X", path: "M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z" },
  { key: "NEXT_PUBLIC_SOCIAL_YOUTUBE", label: "YouTube", path: "M23 12s0-3.6-.5-5.3a2.8 2.8 0 0 0-2-2C18.8 4.2 12 4.2 12 4.2s-6.8 0-8.5.5a2.8 2.8 0 0 0-2 2C1 8.4 1 12 1 12s0 3.6.5 5.3a2.8 2.8 0 0 0 2 2c1.7.5 8.5.5 8.5.5s6.8 0 8.5-.5a2.8 2.8 0 0 0 2-2c.5-1.7.5-5.3.5-5.3zM9.8 15.3V8.7L15.6 12z" },
  { key: "NEXT_PUBLIC_SOCIAL_LINKEDIN", label: "LinkedIn", path: "M4.5 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM3 8.5h3V21H3zM9 8.5h2.9v1.7h.1c.4-.8 1.4-1.9 3.1-1.9 3.3 0 3.9 2.2 3.9 5V21h-3v-6.9c0-1.6 0-3.7-2.3-3.7S11.9 12.2 11.9 14V21H9z" },
];

// NEXT_PUBLIC_ variables must be referenced literally to be inlined at build time.
const socialUrls: Record<string, string | undefined> = {
  NEXT_PUBLIC_SOCIAL_FACEBOOK: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK,
  NEXT_PUBLIC_SOCIAL_INSTAGRAM: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM,
  NEXT_PUBLIC_SOCIAL_X: process.env.NEXT_PUBLIC_SOCIAL_X,
  NEXT_PUBLIC_SOCIAL_YOUTUBE: process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE,
  NEXT_PUBLIC_SOCIAL_LINKEDIN: process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN,
};

const COLUMNS = [
  {
    title: "Explore",
    links: [
      ["Buy Properties", "/buy-properties-in-vizag"],
      ["Rent Properties", "/rent-properties-in-vizag"],
      ["Lease Properties", "/lease-properties-in-vizag"],
      ["Commercial Properties", "/commercial-properties-in-vizag"],
      ["New Properties", "/new-properties-in-vizag"],
      ["Resale Properties", "/resale-properties-in-vizag"],
      ["Explore Map", "/map"],
    ],
  },
  {
    title: "Property types",
    links: [
      ["Apartments & Flats", "/apartments-in-vizag"],
      ["Independent Houses & Villas", "/independent-houses-and-villas-in-vizag"],
      ["Residential Plots", "/residential-plots-in-vizag"],
      ["Office Spaces", "/office-spaces-in-vizag"],
      ["Shops & Retail", "/shops-in-vizag"],
      ["Agricultural Land", "/agricultural-land-in-vizag"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About Mana Vizag Properties", "/about"],
      ["List Your Property", "/list-property"],
      ["Contact Us", "/contact"],
      ["FAQs", "/faqs"],
      ["Track a request", "/track"],
    ],
  },
  {
    title: "Legal",
    links: [
      ["Privacy Policy", "/privacy-policy"],
      ["Terms and Conditions", "/terms-and-conditions"],
      ["Disclaimer", "/disclaimer"],
    ],
  },
];

export function Footer() {
  const socials = SOCIAL.filter((s) => socialUrls[s.key]);
  return (
    <footer className="mt-24 border-t border-line bg-s1">
      <div className="container-page grid gap-10 py-14 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted">
            A property marketplace made for Visakhapatnam. Search, compare and visit homes, plots and commercial spaces across
            Vizag — or list your own property and connect directly with buyers and tenants.
          </p>
          {socials.length > 0 && (
            <div className="mt-5 flex gap-2">
              {socials.map((s) => (
                <a
                  key={s.key}
                  href={socialUrls[s.key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="grid size-10 place-items-center rounded-xl border border-line text-muted transition-colors hover:border-mint hover:bg-mint hover:text-on"
                >
                  <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor" aria-hidden>
                    <path d={s.path} />
                  </svg>
                </a>
              ))}
            </div>
          )}
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-subtle">{col.title}</h2>
            <ul className="space-y-2.5">
              {col.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-sm font-medium text-muted transition-colors hover:text-fg">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Mana Vizag Properties. All prices in Indian Rupees (₹).</p>
          <p className="max-w-2xl sm:text-right">
            Listings are provided by owners and agents. Enquiries and visit bookings are not purchase or rental agreements. Verify all details
            and documents independently before any transaction.
          </p>
        </div>
      </div>
    </footer>
  );
}
