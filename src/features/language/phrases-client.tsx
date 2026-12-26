"use client";

import { useState } from "react";
import { Languages, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

interface PhraseCard {
  id: string;
  category: string;
  english: string;
  marathi: string;
  hindi: string;
  pronunciation: string;
}

// Draft translations — explicitly marked for human review before public launch.
const PHRASES: readonly PhraseCard[] = [
  {
    id: "help",
    category: "Safety",
    english: "Please help me. I need assistance.",
    marathi: "कृपया मला मदत करा.",
    hindi: "कृपया मेरी मदद कीजिए।",
    pronunciation: "Krpya mala madat kara (MR) · Krpya meri madad kijiye (HI)",
  },
  {
    id: "hospital",
    category: "Medical",
    english: "Please take me to the nearest hospital.",
    marathi: "कृपया मला जवळच्या रुग्णालयात न्या.",
    hindi: "कृपया मुझे सबसे नज़दीकी अस्पताल ले चलिए।",
    pronunciation: "Javalchya rugnalayat nya (MR) · Nazdeeki aspatal le chaliye (HI)",
  },
  {
    id: "allergy",
    category: "Food",
    english: "I have a food allergy. Does this contain peanuts or dairy?",
    marathi: "मला अन्नाची अ‍ॅलर्जी आहे. यात शेंगदाणे किंवा दूध आहे का?",
    hindi: "मुझे खाने से एलर्जी है। क्या इसमें मूंगफली या दूध है?",
    pronunciation: "Shengdane kinva doodh ahe ka? (MR)",
  },
  {
    id: "meter",
    category: "Transport",
    english: "Please go by the meter.",
    marathi: "कृपया मीटर प्रमाणे चला.",
    hindi: "कृपया मीटर से चलिए।",
    pronunciation: "Meter pramane chala (MR) · Meter se chaliye (HI)",
  },
  {
    id: "water",
    category: "Essentials",
    english: "Where can I find clean drinking water?",
    marathi: "पिण्याचे स्वच्छ पाणी कुठे मिळेल?",
    hindi: "पीने का साफ़ पानी कहाँ मिलेगा?",
    pronunciation: "Pinyache swachha pani kuthe milel? (MR)",
  },
];

export function PhrasesClient() {
  const [active, setActive] = useState<PhraseCard | null>(null);

  return (
    <div className="mx-auto max-w-[920px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Languages className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold leading-tight text-[var(--maroon)]">
              Offline Phrase Cards
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Cached offline after one visit. Tap{" "}
              <strong>Show to a local</strong> for large, easy-to-read text.
              Marathi &amp; Hindi drafts are marked for native speaker review.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {PHRASES.map((p) => (
          <article
            key={p.id}
            className="gold-ornament-border flex flex-col rounded-[16px] bg-[var(--card)] p-5"
          >
            <p className="text-[12px] font-bold uppercase tracking-wide text-[var(--ink-muted)]">
              {p.category} · Needs human review
            </p>
            <h2 className="mt-1 text-[19px] font-bold text-[var(--ink)]">
              {p.english}
            </h2>
            <p className="mt-3 text-[20px] font-semibold text-[var(--maroon)]">
              {p.marathi}
            </p>
            <p className="mt-1 text-[18px] text-[var(--green)]">{p.hindi}</p>
            <p className="mt-2 text-[13px] text-[var(--ink-muted)]">
              {p.pronunciation}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4 self-start"
              onClick={() => setActive(p)}
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
              Show to a local
            </Button>
          </article>
        ))}
      </div>

      <Dialog
        open={Boolean(active)}
        onOpenChange={(open) => {
          if (!open) setActive(null);
        }}
      >
        <DialogContent className="max-w-[640px] text-center">
          <DialogTitle>{active?.english}</DialogTitle>
          <DialogDescription>
            Large display card — hold screen toward a local helper.
          </DialogDescription>
          {active ? (
            <div className="mt-6 space-y-6 rounded-[12px] border border-[var(--border)] bg-[var(--cream)] p-6">
              <div>
                <p className="text-[12px] font-bold uppercase text-[var(--ink-muted)]">
                  Marathi (Draft — needs human review)
                </p>
                <p className="mt-1 text-[30px] font-bold leading-snug text-[var(--maroon)]">
                  {active.marathi}
                </p>
              </div>
              <div className="border-t border-[var(--border-subtle)] pt-4">
                <p className="text-[12px] font-bold uppercase text-[var(--ink-muted)]">
                  Hindi (Draft — needs human review)
                </p>
                <p className="mt-1 text-[28px] font-bold leading-snug text-[var(--green)]">
                  {active.hindi}
                </p>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
