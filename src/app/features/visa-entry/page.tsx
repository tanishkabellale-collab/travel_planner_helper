import { redirect } from "next/navigation";

export default function VisaEntryLegacyRedirectPage() {
  redirect("/features/visa-checker");
}
