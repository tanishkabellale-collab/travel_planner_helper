export interface TripCostInput {
  days: number;
  travellers: number;
  stayPerNight: number;
  foodPerPersonDay: number;
  transportPerDay: number;
  activitiesPerPersonDay: number;
  bufferPercent: number;
}

export interface TripCostBreakdown {
  stayTotal: number;
  foodTotal: number;
  transportTotal: number;
  activitiesTotal: number;
  subtotal: number;
  bufferAmount: number;
  grandTotal: number;
  perPersonTotal: number;
  perDayTotal: number;
}

export function calculateTripCost(input: TripCostInput): TripCostBreakdown {
  const days = Math.max(1, Math.floor(input.days));
  const travellers = Math.max(1, Math.floor(input.travellers));
  const stayNights = Math.max(0, days - 1);
  const bufferPct = Math.max(0, Math.min(100, input.bufferPercent));

  const stayTotal = stayNights * Math.max(0, input.stayPerNight);
  const foodTotal = days * travellers * Math.max(0, input.foodPerPersonDay);
  const transportTotal = days * Math.max(0, input.transportPerDay);
  const activitiesTotal =
    days * travellers * Math.max(0, input.activitiesPerPersonDay);

  const subtotal = stayTotal + foodTotal + transportTotal + activitiesTotal;
  const bufferAmount = Math.round((subtotal * bufferPct) / 100);
  const grandTotal = subtotal + bufferAmount;

  return {
    stayTotal,
    foodTotal,
    transportTotal,
    activitiesTotal,
    subtotal,
    bufferAmount,
    grandTotal,
    perPersonTotal: Math.round(grandTotal / travellers),
    perDayTotal: Math.round(grandTotal / days),
  };
}
