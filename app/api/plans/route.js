// app/api/plans/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { organizationPlans } from '@/lib/schema';
import { eq, desc } from 'drizzle-orm';

export async function GET() {
  try {
    const plans = await db
      .select()
      .from(organizationPlans)
      .orderBy(desc(organizationPlans.created_at));

    return NextResponse.json({ plans });
  } catch (error) {
    console.error('Get plans error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch plans' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      plan_name,
      plan_type,
      description,
      max_checkpoints,
      max_security_personnel,
      allowed_layers,
      max_monthly_visitors,
      price_monthly,
      price_yearly,
      features,
    } = body;

    if (!plan_name || !plan_type) {
      return NextResponse.json(
        { error: 'Plan name and type are required' },
        { status: 400 }
      );
    }

    const [newPlan] = await db
      .insert(organizationPlans)
      .values({
        plan_name,
        plan_type,
        description,
        max_checkpoints,
        max_security_personnel,
        allowed_layers,
        max_monthly_visitors,
        price_monthly,
        price_yearly,
        features,
      })
      .$returningId();

    return NextResponse.json(
      { success: true, id: newPlan.id },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create plan error:', error);
    return NextResponse.json(
      { error: 'Failed to create plan' },
      { status: 500 }
    );
  }
}