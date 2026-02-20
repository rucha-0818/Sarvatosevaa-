// utils/calculateCharges.js
import PricingSlab from "../models/PricingSlab.js";

export const calculateCharges = async ({
  subtotal,
  isChronic,
  coupon,
  isPeakHour = false,
}) => {
  const slabs = await PricingSlab.find();

  const slab = slabs.find(
    s => subtotal >= s.min && subtotal < s.max
  );

  let deliveryCharge = slab?.deliveryCharge || 0;
  const handlingCharge = 3;
  

  // 🔹 Chronic patient benefit
  if (isChronic) {
    deliveryCharge = Math.max(deliveryCharge - 10, 0);
  }

  // 🔹 Peak hour surcharge (optional)
  if (isPeakHour) deliveryCharge += 5;

  // 🔹 Coupon
  if (coupon === "FREESHIP") deliveryCharge = 0;

  const total =
    subtotal + deliveryCharge + handlingCharge + tax;

  return {
    deliveryCharge,
    handlingCharge,
    tax,
    total,
    slabLabel: slab?.label,
  };
};
