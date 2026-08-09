import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding loyalty configuration...');

  // Create default loyalty configuration
  await prisma.loyaltyConfig.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      // Tier thresholds
      seedThreshold: 0,
      seedlingThreshold: 100,
      saplingThreshold: 300,
      plantThreshold: 600,
      youngTreeThreshold: 1000,
      treeThreshold: 1500,
      matureTreeThreshold: 2500,
      forestThreshold: 5000,
      // Points rules
      pointsPerRupee: 1.0,
      reviewPoints: 25,
      referralPoints: 100,
      birthdayPoints: 50,
      // Redemption rules
      minRedemption: 100,
      redemptionValue: 0.1,
      // Referral rules
      referralExpiryDays: 30,
      // Tier multipliers
      seedMultiplier: 1.0,
      seedlingMultiplier: 1.1,
      saplingMultiplier: 1.2,
      plantMultiplier: 1.3,
      youngTreeMultiplier: 1.5,
      treeMultiplier: 1.8,
      matureTreeMultiplier: 2.0,
      forestMultiplier: 2.5,
      // Benefits
      seedBenefits: ['Welcome discount 5%', 'Exclusive organic tips', 'Early sale access'],
      seedlingBenefits: ['10% off first order', 'Birthday bonus', 'Free delivery on ₹300+'],
      saplingBenefits: ['15% store credit monthly', 'Early access new products', 'Free delivery on all orders'],
      plantBenefits: ['20% off any order', 'Monthly free gift', 'Priority customer support'],
      youngTreeBenefits: ['25% store credit', 'Free eco-friendly tote', 'Invite-only product drops'],
      treeBenefits: ['30% off everything', 'Free weekly subscription box', 'Name in supporter wall'],
      matureTreeBenefits: ['35% off everything', 'Personal shopper', 'Exclusive farm visits'],
      forestBenefits: ['40% off everything', 'VIP events access', 'Plant a tree in your name'],
    },
  });

  console.log('✅ Default loyalty configuration seeded!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
