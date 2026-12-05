import { redirect } from "next/navigation";

// The wishlist lives in the dashboard so it shares navigation with enquiries and visits.
export default function WishlistPage() {
  redirect("/dashboard/saved");
}
