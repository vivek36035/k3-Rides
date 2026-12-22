function computeTripBill(trip, fallbackCommissionRate = 2) {
  const distanceKm = Number(trip.distanceKm) || 320;
  const loadWeightTons = Number(trip.loadWeightTons) || 5;
  const fareAmount = Number(trip.fareAmount) || Math.round((distanceKm * 58 + loadWeightTons * 320) / 100) * 100;

  // Derive transparent itemized breakdown summing to fareAmount
  const rawWeightCharge = Math.round(loadWeightTons * 320);
  const weightCharge =
    trip.weightCharge > 0 ? Number(trip.weightCharge) : Math.min(rawWeightCharge, Math.round(fareAmount * 0.4));
  const baseDistanceCharge =
    trip.baseDistanceCharge > 0 ? Number(trip.baseDistanceCharge) : Math.max(0, fareAmount - weightCharge);

  const gstRate = trip.gstRate !== undefined ? Number(trip.gstRate) : 5;
  const gstAmount = trip.gstAmount > 0 ? Number(trip.gstAmount) : Math.round((fareAmount * gstRate) / 100);
  const totalPayable = trip.totalPayable > 0 ? Number(trip.totalPayable) : fareAmount + gstAmount;

  const commissionRate =
    trip.commissionRate !== undefined ? Number(trip.commissionRate) : Number(fallbackCommissionRate || 2);
  const commissionAmount =
    trip.commissionAmount > 0 ? Number(trip.commissionAmount) : Math.round((fareAmount * commissionRate) / 100);
  const driverPayoutAmount =
    trip.driverPayoutAmount > 0 ? Number(trip.driverPayoutAmount) : Math.max(0, fareAmount - commissionAmount);

  return {
    baseDistanceCharge,
    weightCharge,
    fareAmount,
    gstRate,
    gstAmount,
    totalPayable,
    commissionRate,
    commissionAmount,
    driverPayoutAmount,
    customerPaymentStatus: trip.customerPaymentStatus || 'pending',
    customerPaymentMethod: trip.customerPaymentMethod || '',
    customerPaidAt: trip.customerPaidAt || '',
    paymentRef: trip.paymentRef || '',
    driverPayoutStatus: trip.driverPayoutStatus || 'unpaid',
    driverPaidAt: trip.driverPaidAt || '',
    driverPayoutRef: trip.driverPayoutRef || '',
  };
}

module.exports = { computeTripBill };
