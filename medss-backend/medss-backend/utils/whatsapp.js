export const buildWhatsAppLink = ({
  phone,
  address,
  lat,
  lng,
  cart = [],
}) => {
  const cartText =
    cart.length > 0
      ? cart.map((i) => `• ${i.name} x ${i.quantity}`).join("\n")
      : "—";

  const message = `
Hello Medss Team 👋

My location is currently out of service.

📍 Address:
${address}

🧭 Coordinates:
Lat: ${lat}, Lng: ${lng}

🛒 Cart:
${cartText}
  `.trim();

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
};
