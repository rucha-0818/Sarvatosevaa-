import AdBanner from "../models/AdBanner.js";

const DEFAULT_BANNERS = [
  {
    tag: "Limited Offer",
    title: "Flat 20% off on wellness essentials",
    description: "Use code WELL20 on orders above Rs.499.",
    ctaText: "",
    ctaLink: "",
  },
  {
    tag: "Fast Delivery",
    title: "Get medicines at your doorstep in 30 mins",
    description: "Available for selected pin codes and partner pharmacies.",
    ctaText: "",
    ctaLink: "",
  },
  {
    tag: "Health Check",
    title: "Book basic tests with free expert guidance",
    description: "Includes CBC, sugar profile, and vitamin panel offers.",
    ctaText: "",
    ctaLink: "",
  },
  {
    tag: "Care Pack",
    title: "Save more on monthly refill medicines",
    description: "Get extra discounts on repeat subscriptions.",
    ctaText: "",
    ctaLink: "",
  },
];

const getDaySeed = (date = new Date()) => {
  const utcMidnight = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate()
  );
  return Math.floor(utcMidnight / 86400000);
};

const rotateDaily = (items, takeCount, seed) => {
  if (!Array.isArray(items) || items.length === 0) return [];
  if (items.length <= takeCount) return items.slice();

  const start = seed % items.length;
  const rotated = [...items.slice(start), ...items.slice(0, start)];
  return rotated.slice(0, takeCount);
};

export const getActiveAdBanners = async (req, res) => {
  try {
    const now = new Date();
    const seed = getDaySeed(now);
    const requestedCount = Number(req.query.count);
    const count = Number.isFinite(requestedCount)
      ? Math.max(1, Math.min(6, requestedCount))
      : 3;

    const activeBanners = await AdBanner.find({
      isActive: true,
      $and: [
        { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
        { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] },
      ],
    })
      .sort({ priority: -1, updatedAt: -1, _id: -1 })
      .lean();

    const source = activeBanners.length > 0 ? activeBanners : DEFAULT_BANNERS;
    const selected = rotateDaily(source, count, seed).map((banner) => ({
      id: String(banner._id || `${banner.tag}-${banner.title}`),
      tag: banner.tag,
      title: banner.title,
      description: banner.description,
      ctaText: banner.ctaText || "",
      ctaLink: banner.ctaLink || "",
    }));

    res.json({
      dateKey: now.toISOString().slice(0, 10),
      count: selected.length,
      banners: selected,
    });
  } catch (err) {
    console.error("Ad banner fetch error:", err);
    res.status(500).json({ message: "Failed to fetch ad banners" });
  }
};
