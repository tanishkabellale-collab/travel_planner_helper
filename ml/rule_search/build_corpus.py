"""Model 8 — Build official rule-search corpus strictly from Stage 1 data/clean/*.json."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CLEAN_DIR = ROOT / "data" / "clean"
OUT_PATH = Path(__file__).resolve().parent / "corpus.json"


def build_corpus() -> list[dict[str, object]]:
    docs: list[dict[str, object]] = []

    # 1. #15 Flights (DGCA M4, M2, AirSewa)
    flights = json.loads((CLEAN_DIR / "flights-rules-official.json").read_text(encoding="utf-8"))
    for key, meta in flights["source_meta"].items():
        docs.append(
            {
                "id": f"flight-{key}",
                "feature": "#15",
                "title": meta["citation"],
                "text": f"{meta['citation']}. {meta.get('note', '')}",
                "source_url": meta["source_url"],
                "publisher": meta["publisher"],
                "checked_at": meta.get("fetched_at"),
                "status": meta["status"],
            }
        )
    # Key exact DGCA clauses grounded in data/raw/extracted/dgca-m4.txt & dgca-m2.txt
    m4 = flights["source_meta"]["dgca_m4"]
    m2 = flights["source_meta"]["dgca_m2"]
    dgca_passages = [
        ("flight-denied-boarding-1h-24h", "Denied boarding compensation (1-24h alternate flight)", "DGCA CAR M4 Para 3.2.2(a): If boarding is denied involuntarily and alternate flight departs within 24 hours (but after 1 hour), airline must pay 200% of booked one-way basic fare plus airline fuel charge, capped at INR 10,000.", m4),
        ("flight-denied-boarding-gt24h", "Denied boarding compensation (>24h or passenger declines)", "DGCA CAR M4 Para 3.2.2(b)-(c): Alternate flight >24 hours later or passenger declines alternate flight entitles full refund (if declined) plus 400% of booked one-way basic fare plus fuel charge, capped at INR 20,000.", m4),
        ("flight-cancel-lt24h", "Cancellation <24h notice compensation", "DGCA CAR M4 Para 3.3.2: Less than 24 hours notice (or missed same-ticket connection) entitles alternate flight or full refund plus INR 5,000 (<=1h block), INR 7,500 (>1-2h), or INR 10,000 (>2h) or basic+fuel whichever is less, except force majeure (Para 3.3.4) or missing contact details (Para 3.3.3).", m4),
        ("flight-delay-meals-hotel", "Flight delay meals and hotel rules", "DGCA CAR M4 Para 3.4.1-3.4.3: Meals/refreshments at 2h (<=2.5h block), 3h (2.5-5h), or 4h (>5h). Domestic >6h delay offers alternate flight within 6h or full refund. >24h delay or >6h between 20:00 and 03:00 requires free hotel accommodation with transfers.", m4),
        ("flight-downgrade", "Involuntary class downgrade reimbursement", "DGCA CAR M4 Para 3.5.1: Domestic 75% of ticket cost including taxes; international 30% (<=1500 km), 50% (1500-3500 km), 75% (>3500 km).", m4),
        ("flight-refund-timelines", "Airline ticket refund timelines", "DGCA CAR M2 Para 3(a)-(c): Credit card refund within 7 days; cash refund immediately at office; travel agent/portal refund completed within 21 working days. Statutory taxes and UDF/ADF/PSF are always refundable even on non-refundable fares (Para 3(d)).", m2),
        ("flight-lookin-48h", "48-hour look-in option and 24-hour name correction", "DGCA CAR M2 Para 3(e) & 3(l): Free cancel/amend within 48 hours of direct airline website booking (not if departure <5d domestic or <15d international). Same-person spelling error fix free within 24 hours on direct bookings.", m2),
    ]
    for doc_id, title, text, meta in dgca_passages:
        docs.append(
            {
                "id": doc_id,
                "feature": "#15",
                "title": title,
                "text": text,
                "source_url": meta["source_url"],
                "publisher": meta["publisher"],
                "checked_at": meta.get("fetched_at"),
                "status": meta["status"],
            }
        )

    # 2. #14 Visas (curated official + MEA entries with remarks)
    curated = json.loads((CLEAN_DIR / "visas-curated-official.json").read_text(encoding="utf-8"))
    for c in curated:
        docs.append(
            {
                "id": c["id"],
                "feature": "#14",
                "title": f"Visa/Permit: {c['passport']} to {c['destination']} ({c['purpose']})",
                "text": f"{c['passport']} to {c['destination']}: Stay limit: {c['stay_limit']}. Fee: {c['fee_display']}. Documents: {'; '.join(c['documents'])}. Notes: {c['notes']}",
                "source_url": c["source_url"],
                "publisher": c["publisher"],
                "checked_at": c.get("fetched_at"),
                "status": c["status"],
            }
        )
    mea = json.loads((CLEAN_DIR / "visas-mea-outbound.json").read_text(encoding="utf-8"))
    for m in mea:
        if m["status"] == "verified_official" and m["remarks"] != "Unknown":
            docs.append(
                {
                    "id": m["id"],
                    "feature": "#14",
                    "title": f"MEA Visa Note: India to {m['destination']}",
                    "text": f"Indian ordinary passport travelling to {m['destination']} ({m['entry_type']}): {m['remarks']}",
                    "source_url": m.get("external_official_link") or m["source_url"],
                    "publisher": m["publisher"],
                    "checked_at": m.get("fetched_at"),
                    "status": m["status"],
                }
            )

    # 3. #12 Payments & Forex (LRS, banks, TCS/UPI honest status)
    pay = json.loads((CLEAN_DIR / "payments-charges-official.json").read_text(encoding="utf-8"))
    docs.append(
        {
            "id": "pay-rbi-lrs",
            "feature": "#12",
            "title": "RBI Liberalised Remittance Scheme (LRS) Limit",
            "text": f"USD {pay['lrs']['annual_limit_usd']} per financial year ({pay['lrs']['financial_year']}). {pay['lrs']['private_visits_note']}",
            "source_url": pay["lrs"]["source_url"],
            "publisher": pay["lrs"]["publisher"],
            "checked_at": pay["lrs"].get("fetched_at"),
            "status": pay["lrs"]["status"],
        }
    )
    for b in pay["bank_charges"]:
        docs.append(
            {
                "id": f"pay-{b['id']}",
                "feature": "#12",
                "title": f"{b['bank']} — {b['product']} forex & ATM fees",
                "text": f"{b['bank']} {b['product']}: Forex markup {b['forex_markup_pct']}%. {b['markup_note']} Intl ATM withdrawal: {b['intl_atm_withdrawal_note']} DCC markup: {b['dcc_note']}",
                "source_url": b["source_url"],
                "publisher": b["publisher"],
                "checked_at": b.get("fetched_at"),
                "status": b["status"],
            }
        )

    # 4. #17 Travel Insurance (3 full official wordings + Bima Bharosa)
    ins = json.loads((CLEAN_DIR / "insurance-policies-official.json").read_text(encoding="utf-8"))
    docs.append(
        {
            "id": "ins-bima-bharosa",
            "feature": "#17",
            "title": "IRDAI Bima Bharosa Grievance Portal",
            "text": ins["regulator"]["bima_bharosa_note"],
            "source_url": ins["regulator"]["bima_bharosa_url"],
            "publisher": "IRDAI",
            "checked_at": ins["regulator"].get("fetched_at"),
            "status": ins["regulator"]["status"],
        }
    )
    for p in ins["policies"]:
        docs.append(
            {
                "id": f"ins-{p['id']}",
                "feature": "#17",
                "title": f"{p['insurer']} — {p['product']} (UIN {p['uin']})",
                "text": f"{p['product']} (UIN {p['uin']}): PED lookback: {p['pre_existing_lookback']}. Free-look: {p['free_look_period']}. Covered: {'; '.join(p['covered_highlights'])}. Exclusions: {'; '.join(p['key_exclusions'])}. Grievance: {p['grievance_and_claims']}",
                "source_url": p["source_url"],
                "publisher": p["publisher"],
                "checked_at": p.get("fetched_at"),
                "status": p["status"],
            }
        )

    OUT_PATH.write_text(json.dumps(docs, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Built {len(docs)} official passages -> {OUT_PATH}")
    return docs


if __name__ == "__main__":
    build_corpus()
