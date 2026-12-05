import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import { ContactForm } from "@/components/content/contact-form";
import { whatsappLink } from "@/lib/format";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with Mana Vizag Properties about listings, your account or partnerships.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  const phone = process.env.NEXT_PUBLIC_CONTACT_PHONE;
  const whatsapp = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP;
  const address = process.env.NEXT_PUBLIC_CONTACT_ADDRESS;
  const hasDetails = email || phone || whatsapp || address;
  return (
    <div className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_1.3fr]">
      <div>
        <p className="eyebrow mb-3">Contact</p>
        <h1 className="text-4xl font-extrabold">We&apos;d love to hear from you</h1>
        <p className="mt-3 max-w-md text-muted">
          Questions about a listing, your account, or listing several properties? Send us a message. For a specific property, use the “Contact Owner” button on its page —
          that reaches the owner or agent directly.
        </p>
        {hasDetails && (
          <ul className="mt-8 space-y-4">
            {email && (
              <li className="flex items-center gap-3">
                <Mail size={18} className="text-accent" />
                <a href={`mailto:${email}`} className="font-semibold hover:underline">
                  {email}
                </a>
              </li>
            )}
            {phone && (
              <li className="flex items-center gap-3">
                <Phone size={18} className="text-accent" />
                <a href={`tel:${phone}`} className="font-semibold hover:underline">
                  {phone}
                </a>
              </li>
            )}
            {whatsapp && (
              <li className="flex items-center gap-3">
                <MessageCircle size={18} className="text-accent" />
                <a href={whatsappLink(whatsapp, "Hi Mana Vizag Properties")} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">
                  WhatsApp us
                </a>
              </li>
            )}
            {address && (
              <li className="flex items-start gap-3">
                <MapPin size={18} className="mt-0.5 text-accent" />
                <span className="font-semibold">{address}</span>
              </li>
            )}
          </ul>
        )}
      </div>
      <ContactForm />
    </div>
  );
}
