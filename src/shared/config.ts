// ============================================================
// Slick Loyalty Engine - Configuration
// ============================================================

export const LOYALTY_CONFIG = {
  // ─── Tree-Growth Tiers ─────────────────────────────────────────────────────
  // Each tier has a name, emoji, color, and point threshold
  // Points are based on rolling 12-month earned total
  tiers: [
    {
      id: 'SEED',
      name: 'Seed',
      emoji: '🌱',
      color: '#8B9D7B',
      pointsNeeded: 0,
      multiplier: 1.0,
      benefits: [
        'Welcome discount 5%',
        'Exclusive organic tips',
        'Early sale access',
      ],
    },
    {
      id: 'SEEDLING',
      name: 'Seedling',
      emoji: '🌿',
      color: '#7A9E6D',
      pointsNeeded: 100,
      multiplier: 1.1,
      benefits: [
        '10% off first order',
        'Birthday bonus',
        'Free delivery on ₹300+',
      ],
    },
    {
      id: 'SAPLING',
      name: 'Sapling',
      emoji: '🌲',
      color: '#5C8A4D',
      pointsNeeded: 300,
      multiplier: 1.2,
      benefits: [
        '15% store credit monthly',
        'Early access new products',
        'Free delivery on all orders',
      ],
    },
    {
      id: 'PLANT',
      name: 'Plant',
      emoji: '🌳',
      color: '#4A7C3A',
      pointsNeeded: 600,
      multiplier: 1.3,
      benefits: [
        '20% off any order',
        'Monthly free gift',
        'Priority customer support',
      ],
    },
    {
      id: 'YOUNG_TREE',
      name: 'Young Tree',
      emoji: '🌴',
      color: '#3D6E2E',
      pointsNeeded: 1000,
      multiplier: 1.5,
      benefits: [
        '25% store credit',
        'Free eco-friendly tote',
        'Invite-only product drops',
      ],
    },
    {
      id: 'TREE',
      name: 'Tree',
      emoji: '🌲',
      color: '#2F5E20',
      pointsNeeded: 1500,
      multiplier: 1.8,
      benefits: [
        '30% off everything',
        'Free weekly subscription box',
        'Name in supporter wall',
      ],
    },
    {
      id: 'MATURE_TREE',
      name: 'Mature Tree',
      emoji: '🌳',
      color: '#1E4A12',
      pointsNeeded: 2500,
      multiplier: 2.0,
      benefits: [
        '35% off everything',
        'Personal shopper',
        'Exclusive farm visits',
      ],
    },
    {
      id: 'FOREST',
      name: 'Forest',
      emoji: '🌲🌳🌴',
      color: '#0C3506',
      pointsNeeded: 5000,
      multiplier: 2.5,
      benefits: [
        '40% off everything',
        'VIP events access',
        'Plant a tree in your name',
      ],
    },
  ],

  // ─── Points Earning Rules ──────────────────────────────────────────────────
  points: {
    // How many points per ₹1 spent
    perRupee: 1.0,

    // Bonus points for specific actions
    review: 25,        // Points for writing a review
    referral: 100,     // Points for successful referral (referee makes first purchase)
    birthday: 50,      // Birthday bonus points
  },

  // ─── Redemption Rules ──────────────────────────────────────────────────────
  redemption: {
    // Minimum points required to redeem
    minPoints: 100,

    // Value per point in ₹ (0.1 = 1 point = ₹0.1)
    valuePerPoint: 0.1,

    // Maximum points redeemable per order (% of order total)
    maxPercentOfOrder: 50,
  },

  // ─── Referral Rules ────────────────────────────────────────────────────────
  referral: {
    // Days the referred user has to make first purchase
    expiryDays: 30,

    // Points awarded to referrer
    rewardPoints: 100,

    // Code prefix
    codePrefix: 'REF',

    // Code length (excluding prefix)
    codeLength: 6,
  },

  // ─── RFM Segmentation ──────────────────────────────────────────────────────
  rfm: {
    // Recency scoring (days since last purchase)
    recency: [
      { maxDays: 7, score: 5 },
      { maxDays: 30, score: 4 },
      { maxDays: 90, score: 3 },
      { maxDays: 180, score: 2 },
      { maxDays: Infinity, score: 1 },
    ],

    // Frequency scoring (total purchases)
    frequency: [
      { minPurchases: 10, score: 5 },
      { minPurchases: 6, score: 4 },
      { minPurchases: 3, score: 3 },
      { minPurchases: 2, score: 2 },
      { minPurchases: 1, score: 1 },
    ],

    // Monetary scoring (total spend in ₹)
    monetary: [
      { minSpend: 10000, score: 5 },
      { minSpend: 5000, score: 4 },
      { minSpend: 2000, score: 3 },
      { minSpend: 500, score: 2 },
      { minSpend: 0, score: 1 },
    ],

    // Segment definitions (ordered by priority - first match wins)
    segments: [
      { name: 'Champions', conditions: { r: 4, f: 4, m: 4 } },
      { name: 'Loyal Customers', conditions: { r: 3, f: 3 } },
      { name: 'Potential Loyalists', conditions: { r: 3, fMax: 2 } },
      { name: 'At Risk', conditions: { rMax: 2, f: 3 } },
      { name: 'Lost Customers', conditions: { rMax: 2, fMax: 2, mMax: 2 } },
      { name: 'New', conditions: {} }, // Fallback
    ],
  },
};

// ─── Helper Functions ────────────────────────────────────────────────────────

export function getTierByPoints(points: number) {
  const tiers = LOYALTY_CONFIG.tiers;
  for (let i = tiers.length - 1; i >= 0; i--) {
    if (points >= tiers[i].pointsNeeded) {
      return tiers[i];
    }
  }
  return tiers[0]; // Default to Seed
}

export function getNextTier(currentTierId: string) {
  const tiers = LOYALTY_CONFIG.tiers;
  const currentIndex = tiers.findIndex((t) => t.id === currentTierId);
  if (currentIndex < tiers.length - 1) {
    return tiers[currentIndex + 1];
  }
  return null; // Already at max tier
}

export function calculatePointsEarned(amount: number, tierId: string): number {
  const tier = LOYALTY_CONFIG.tiers.find((t) => t.id === tierId);
  if (!tier) return Math.floor(amount * LOYALTY_CONFIG.points.perRupee);
  return Math.floor(amount * LOYALTY_CONFIG.points.perRupee * tier.multiplier);
}

export function calculateRedemptionValue(points: number): number {
  return points * LOYALTY_CONFIG.redemption.valuePerPoint;
}
