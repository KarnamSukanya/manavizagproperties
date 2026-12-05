import type { Metadata } from "next";
import { LegalPage } from "@/components/content/legal-page";

export const metadata: Metadata = { title: "Disclaimer", alternates: { canonical: "/disclaimer" } };

export default function DisclaimerPage() {
  return (
    <LegalPage title="Disclaimer" updated="4 December 2026">
      <p>
        Property information on Mana Vizag Properties — including prices, areas, photos, amenities, availability and locations — is provided by owners, agents and builders.
        While listings are reviewed before publication, we do not guarantee that any information is complete, accurate or current.
      </p>
      <h2>No advice</h2>
      <p>Nothing on this website is legal, financial, tax or investment advice. Consult qualified professionals before buying, selling, renting or leasing property.</p>
      <h2>Verify before you pay</h2>
      <p>
        Always inspect the property, verify the identity of the owner or agent, check ownership and approval documents, and confirm the RERA registration of new projects where
        applicable, before paying any amount. Never pay token money to anyone you have not verified.
      </p>
      <h2>Maps and nearby places</h2>
      <p>
        Map data and nearby places are sourced from OpenStreetMap contributors and may be incomplete. Distances are straight-line estimates. Locality boundaries are shown only
        where boundary data is available.
      </p>
      <h2>Sample data</h2>
      <p>Listings labelled “Sample listing” are demonstration data used for testing. They are not real offers and use stock photography.</p>
    </LegalPage>
  );
}
