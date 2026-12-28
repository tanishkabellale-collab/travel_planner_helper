import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PlaceDetail } from '@/components/place-detail'
import { formatUpdated } from '@/lib/accessibility'
import { ALL_PLACES, getPlaceBySlug } from '@/lib/data/places'

export function generateStaticParams() {
  return ALL_PLACES.map((place) => ({ slug: place.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const place = getPlaceBySlug(slug)
  if (!place) return { title: 'Place not found' }
  return {
    title: `${place.name} — accessibility details`,
    description: `${place.tagline} Sample accessibility record for ${place.name}, ${place.area}, updated ${formatUpdated(place.updated)}. Demonstration data only.`,
    openGraph: {
      title: `${place.name} · Travelerly`,
      description: place.tagline,
      images: [place.images[0].src],
    },
  }
}

export default async function PlacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const place = getPlaceBySlug(slug)
  if (!place) notFound()
  return <PlaceDetail place={place} />
}
