# 🌳 Slick Loyalty Engine

A tree-growth loyalty system built with NestJS, Prisma, and PostgreSQL.

Customers grow from **Seed** 🌱 to **Forest** 🌲🌳🌴 by earning points!

---

## 🌲 Tiers

| Tier | Points | Multiplier |
|------|--------|------------|
| 🌱 Seed | 0 | 1.0x |
| 🌿 Seedling | 100 | 1.1x |
| 🌲 Sapling | 300 | 1.2x |
| 🌳 Plant | 600 | 1.3x |
| 🌴 Young Tree | 1,000 | 1.5x |
| 🌲 Tree | 1,500 | 1.8x |
| 🌳 Mature Tree | 2,500 | 2.0x |
| 🌲🌳🌴 Forest | 5,000 | 2.5x |

---

## 🚀 Setup

```bash
npm install
npx prisma migrate dev --name init
npm run start:dev
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/loyalty/me` | Get points, tier, progress |
| GET | `/loyalty/tiers` | List all tiers |
| GET | `/loyalty/balance` | Get points balance |
| GET | `/loyalty/ledger` | Points history |
| POST | `/loyalty/redeem` | Redeem points |
| GET | `/loyalty/referrals` | Get referral stats |
| POST | `/loyalty/referrals/validate` | Validate referral code |

---

## ⚙️ Config

Edit `src/shared/config.ts` to customize tiers, points rules, and benefits.

---

**Built by Slick**
