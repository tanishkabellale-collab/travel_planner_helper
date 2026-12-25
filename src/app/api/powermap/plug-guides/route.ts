import { fetchCountryPlugGuides } from "@/features/powermap/lib/powermap-queries";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const guides = await fetchCountryPlugGuides();

    return apiSuccess(
      {
        guides,
        count: guides.length,
      },
      {
        status: 200,
        provenance: "simulated",
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return apiError(error);
  }
}
