import type { Metadata } from "next";
import { LegalPage } from "@/components/content/legal-page";

export const metadata: Metadata = { title: "Terms and Conditions", alternates: { canonical: "/terms-and-conditions" } };

export default function TermsPage() {
  return (
    <LegalPage title="Terms and Conditions" updated="4 December 2026">
      <p>By using Mana Vizag Properties you agree to these terms. If you do not agree, please do not use the platform.</p>
      <h2>1. The service</h2>
      <p>
        Mana Vizag Properties is an online platform for discovering and listing real estate in and around Visakhapatnam. We are not a party to any transaction between users,
        and we do not act as a broker, agent or escrow unless expressly agreed in writing.
      </p>
      <h2>2. Enquiries and visits are not agreements</h2>
      <p>
        Sending an enquiry or requesting a visit does not create a purchase, sale, rental or lease agreement, reservation or obligation. Any transaction is solely between the
        parties concerned. We do not collect token amounts or payments for properties through the platform.
      </p>
      <h2>3. Listings</h2>
      <ul>
        <li>You may list only properties you own or are authorised to market, and you must keep prices and availability accurate.</li>
        <li>Listings are reviewed before publication and may be edited, rejected, unpublished or removed if they are inaccurate, duplicated, misleading or unlawful.</li>
        <li>You grant us a licence to display the content you submit (photos, descriptions, location) for the purpose of operating the platform.</li>
        <li>Mark properties as sold, rented or leased promptly so they leave search results.</li>
      </ul>
      <h2>4. Verification</h2>
      <p>
        A “Verified” badge means our team checked certain listing details. It is not a guarantee of title, legal compliance or condition. Buyers and tenants must carry out their
        own due diligence, including inspecting documents and the property.
      </p>
      <h2>5. Acceptable use</h2>
      <ul>
        <li>No fraudulent, misleading or duplicate listings; no harassment or spam of other users.</li>
        <li>No scraping, automated bulk access or attempts to bypass security.</li>
        <li>Use contact details obtained through the platform only for the property concerned.</li>
      </ul>
      <h2>6. Accounts</h2>
      <p>You are responsible for activity on your account. We may suspend or block accounts that breach these terms.</p>
      <h2>7. Liability</h2>
      <p>
        The platform is provided “as is”. To the extent permitted by law, we are not liable for losses arising from transactions between users or from reliance on listing
        content provided by others.
      </p>
      <h2>8. Governing law</h2>
      <p>These terms are governed by the laws of India. Courts at Visakhapatnam, Andhra Pradesh shall have jurisdiction, subject to applicable law.</p>
    </LegalPage>
  );
}
