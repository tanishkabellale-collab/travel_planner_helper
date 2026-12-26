import { notFound } from "next/navigation";

/**
 * All navigation routes are now implemented as explicit App Router pages.
 * Keeping this clean catch-all guarantees unknown URLs return a real 404.
 */
export default function UnmatchedRoutePage() {
  notFound();
}
