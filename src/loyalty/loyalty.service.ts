import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LOYALTY_CONFIG, getTierByPoints, getNextTier, calculatePointsEarned } from '../shared/config';

@Injectable()
export class LoyaltyService {
  constructor(private prisma: PrismaService) {}

  // ─── Points Operations ─────────────────────────────────────────────────────

  /**
   * Get user's current points balance and tier info
   */
  async getLoyaltyStatus(userId: string) {
    const metrics = await this.prisma.userMetrics.findUnique({
      where: { userId },
    });

    if (!metrics) {
      // Create default metrics for new user
      return this.createDefaultMetrics(userId);
    }

    const currentTier = getTierByPoints(metrics.tierPointsEarned);
    const nextTier = getNextTier(currentTier.id);
    const progressToNext = nextTier
      ? (metrics.tierPointsEarned - currentTier.pointsNeeded) /
        (nextTier.pointsNeeded - currentTier.pointsNeeded)
      : 1;

    return {
      pointsBalance: metrics.pointsBalance,
      tier: currentTier,
      nextTier,
      progressToNext: Math.min(Math.max(progressToNext, 0), 1),
      tierPointsEarned: metrics.tierPointsEarned,
      rfmSegment: metrics.rfmSegment,
      purchaseCount: metrics.purchaseCount,
      totalSpend: metrics.totalSpend,
    };
  }

  /**
   * Award points for a purchase
   */
  async awardPurchasePoints(userId: string, purchaseId: string, amount: number) {
    const metrics = await this.getOrCreateMetrics(userId);
    const currentTier = getTierByPoints(metrics.tierPointsEarned);
    const pointsEarned = calculatePointsEarned(amount, currentTier.id);
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 12); // Points valid for 12 months

    // Create ledger entry and update balance atomically
    await this.prisma.$transaction([
      this.prisma.pointsLedger.create({
        data: {
          userId,
          points: pointsEarned,
          transactionType: 'PURCHASE_REWARD',
          sourceId: purchaseId,
          description: `Purchase reward: ₹${amount}`,
          expiresAt,
        },
      }),
      this.prisma.userMetrics.update({
        where: { userId },
        data: {
          pointsBalance: { increment: pointsEarned },
          tierPointsEarned: { increment: pointsEarned },
        },
      }),
    ]);

    // Check for tier upgrade
    await this.recalculateTier(userId);

    return { pointsEarned, totalBalance: metrics.pointsBalance + pointsEarned };
  }

  /**
   * Award points for a review
   */
  async awardReviewPoints(userId: string, productId: string) {
    const points = LOYALTY_CONFIG.points.review;
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 12);

    await this.prisma.$transaction([
      this.prisma.pointsLedger.create({
        data: {
          userId,
          points,
          transactionType: 'REVIEW_REWARD',
          sourceId: productId,
          description: 'Review reward',
          expiresAt,
        },
      }),
      this.prisma.userMetrics.update({
        where: { userId },
        data: { pointsBalance: { increment: points } },
      }),
    ]);

    return { pointsEarned: points };
  }

  /**
   * Award birthday bonus points
   */
  async awardBirthdayPoints(userId: string) {
    const points = LOYALTY_CONFIG.points.birthday;
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 12);

    await this.prisma.$transaction([
      this.prisma.pointsLedger.create({
        data: {
          userId,
          points,
          transactionType: 'BIRTHDAY_BONUS',
          description: 'Birthday bonus',
          expiresAt,
        },
      }),
      this.prisma.userMetrics.update({
        where: { userId },
        data: { pointsBalance: { increment: points } },
      }),
    ]);

    return { pointsEarned: points };
  }

  /**
   * Redeem points
   */
  async redeemPoints(userId: string, points: number) {
    if (points < LOYALTY_CONFIG.redemption.minPoints) {
      throw new BadRequestException(
        `Minimum redemption is ${LOYALTY_CONFIG.redemption.minPoints} points`,
      );
    }

    const metrics = await this.getOrCreateMetrics(userId);
    if (metrics.pointsBalance < points) {
      throw new BadRequestException('Insufficient points balance');
    }

    const expiresAt = new Date('2099-12-31'); // Far future for redemption entries

    await this.prisma.$transaction([
      this.prisma.pointsLedger.create({
        data: {
          userId,
          points: -points, // Negative for redemption
          transactionType: 'REDEMPTION',
          description: `Redeemed ${points} points`,
          expiresAt,
        },
      }),
      this.prisma.userMetrics.update({
        where: { userId },
        data: { pointsBalance: { decrement: points } },
      }),
    ]);

    const redemptionValue = points * LOYALTY_CONFIG.redemption.valuePerPoint;
    return { pointsRedeemed: points, valueInRupees: redemptionValue };
  }

  /**
   * Get points ledger history
   */
  async getLedger(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [entries, total] = await Promise.all([
      this.prisma.pointsLedger.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.pointsLedger.count({
        where: { userId },
      }),
    ]);

    return {
      entries,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ─── Tier Operations ───────────────────────────────────────────────────────

  /**
   * Recalculate user's tier based on rolling 12-month points
   */
  async recalculateTier(userId: string) {
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    // Sum points earned in last 12 months
    const result = await this.prisma.pointsLedger.aggregate({
      where: {
        userId,
        createdAt: { gte: twelveMonthsAgo },
        points: { gt: 0 }, // Only earned points, not redemptions
      },
      _sum: { points: true },
    });

    const tierPointsEarned = result._sum.points || 0;
    const newTier = getTierByPoints(tierPointsEarned);

    // Update tier if changed
    await this.prisma.userMetrics.update({
      where: { userId },
      data: {
        tier: newTier.id as any,
        tierPointsEarned,
        tierEvaluatedAt: new Date(),
      },
    });

    return { tier: newTier, tierPointsEarned };
  }

  // ─── Helper Methods ────────────────────────────────────────────────────────

  private async getOrCreateMetrics(userId: string) {
    let metrics = await this.prisma.userMetrics.findUnique({
      where: { userId },
    });

    if (!metrics) {
      metrics = await this.createDefaultMetrics(userId);
    }

    return metrics;
  }

  private async createDefaultMetrics(userId: string) {
    return this.prisma.userMetrics.create({
      data: {
        userId,
        pointsBalance: 0,
        tier: 'SEED',
        tierPointsEarned: 0,
        rfmSegment: 'New',
      },
    });
  }
}
