// app/api/dashboard/stats/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { organizations, entities, organizationPlans } from '@/lib/schema';
import { eq, and, count } from 'drizzle-orm';

export async function GET() {
  try {
    // Count organizations
    const [orgCount] = await db
      .select({ count: count() })
      .from(organizations)
      .where(
        and(
          eq(organizations.is_active, true),
          eq(organizations.is_deleted, false)
        )
      );

    // Count entities
    const [entityCount] = await db
      .select({ count: count() })
      .from(entities)
      .where(
        and(eq(entities.is_active, true), eq(entities.is_deleted, false))
      );

    // Count plans
    const [planCount] = await db
      .select({ count: count() })
      .from(organizationPlans)
      .where(eq(organizationPlans.is_active, true));

    // Get plan distribution
    const planEntities = await db
      .select({
        planType: organizationPlans.plan_type,
        count: count(),
      })
      .from(entities)
      .leftJoin(
        organizationPlans,
        eq(entities.plan_id, organizationPlans.id)
      )
      .where(eq(entities.is_active, true))
      .groupBy(organizationPlans.plan_type);

    // Calculate revenue
    const revenueData = await db
      .select({
        total: organizationPlans.price_monthly,
      })
      .from(entities)
      .leftJoin(
        organizationPlans,
        eq(entities.plan_id, organizationPlans.id)
      )
      .where(
        and(
          eq(entities.is_active, true),
          eq(entities.is_subscription_active, true)
        )
      );

    const totalRevenue = revenueData.reduce(
      (sum, item) => sum + (item.total || 0),
      0
    );

    const planDist = {
      base: 0,
      intermediate: 0,
      pro: 0,
    };

    planEntities.forEach((item) => {
      if (item.planType === 'BASE') planDist.base = item.count;
      if (item.planType === 'INTERMEDIATE')
        planDist.intermediate = item.count;
      if (item.planType === 'PRO') planDist.pro = item.count;
    });

    return NextResponse.json({
      organizations: orgCount.count,
      entities: entityCount.count,
      totalPlans: planCount.count,
      revenue: totalRevenue,
      plans: planDist,
    });
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}