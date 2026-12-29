export type TripLifecycle = "upcoming" | "ongoing" | "completed";
export type ItineraryCategory =
  | "sightseeing"
  | "food"
  | "transport"
  | "accommodation"
  | "shopping"
  | "adventure"
  | "other";
export type ItineraryStatus = "planned" | "in_progress" | "completed" | "skipped";

export interface ItineraryItem {
  id: string;
  dayNumber: number;
  title: string;
  category: ItineraryCategory;
  startTime: string;
  endTime: string;
  location: string;
  estimatedCost: number;
  status: ItineraryStatus;
  sortOrder: number;
}

export interface PlannerTrip {
  id: string;
  name: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  notes: string;
  items: ItineraryItem[];
}
