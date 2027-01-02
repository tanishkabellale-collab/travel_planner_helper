/**
 * Feature #8 — Scam Intelligence Analytics with Honest Sample-Size & Confidence Limitations.
 */

export interface ScamGuideSummaryInput {
  category?: string;
  country?: string;
  city?: string;
  risk_level?: string;
  verification_status?: string;
  is_demo?: boolean;
}

export interface ScamAnalyticsSummary {
  totalAdvisories: number;
  verifiedCount: number;
  communityUnverifiedCount: number;
  demoCount: number;
  riskDistribution: Record<'low' | 'medium' | 'high' | 'critical', number>;
  topCategories: Array<{ category: string; count: number; sharePct: number }>;
  topLocations: Array<{ location: string; count: number }>;
  confidenceNotice: string;
}

export function computeScamAnalytics(
  guides: ReadonlyArray<ScamGuideSummaryInput> = [],
  communityReports: ReadonlyArray<{ category?: string; country?: string; city?: string; moderation_status?: string }> = []
): ScamAnalyticsSummary {
  const riskDistribution: Record<'low' | 'medium' | 'high' | 'critical', number> = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  };
  const categoryCounts = new Map<string, number>();
  const locationCounts = new Map<string, number>();

  let verifiedCount = 0;
  let communityUnverifiedCount = communityReports.filter(
    (r) => r.moderation_status !== 'approved' && r.moderation_status !== 'verified'
  ).length;
  let demoCount = 0;

  for (const g of guides) {
    const level = g.risk_level;
    if (level === 'low' || level === 'medium' || level === 'high' || level === 'critical') {
      riskDistribution[level] += 1;
    }
    if (g.verification_status === 'verified_report') verifiedCount += 1;
    if (g.is_demo) demoCount += 1;

    const cat = String(g.category || 'other');
    categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);

    const loc = g.city && g.city !== 'All Cities' ? `${g.city}, ${g.country || ''}`.trim() : String(g.country || 'Global');
    locationCounts.set(loc, (locationCounts.get(loc) || 0) + 1);
  }

  for (const r of communityReports) {
    const cat = String(r.category || 'other');
    categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
  }

  const totalCombined = guides.length + communityReports.length;
  const topCategories = [...categoryCounts.entries()]
    .map(([category, count]) => ({
      category,
      count,
      sharePct: totalCombined > 0 ? Math.round((count / totalCombined) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const topLocations = [...locationCounts.entries()]
    .map(([location, count]) => ({ location, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const confidenceNotice =
    totalCombined === 0
      ? 'No records available yet — sample size is zero.'
      : demoCount > 0 && verifiedCount === 0
        ? `Low statistical confidence: sample size is ${totalCombined} record(s), including ${demoCount} demonstration advisory record(s) and 0 field-verified incidents.`
        : `Moderate sample: ${totalCombined} record(s) (${verifiedCount} verified advisory, ${communityUnverifiedCount} unverified community submission(s)). Trends reflect reported patterns, not complete local crime rates.`;

  return {
    totalAdvisories: guides.length,
    verifiedCount,
    communityUnverifiedCount,
    demoCount,
    riskDistribution,
    topCategories,
    topLocations,
    confidenceNotice,
  };
}
