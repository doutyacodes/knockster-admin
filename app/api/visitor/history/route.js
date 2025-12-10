// knockster-admin/app/api/visitor/history/route.js
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import {
  visitInvitations,
  entities,
  securityCheckpoints,
  entityLayers,
} from '@/lib/schema';
import { eq, and, desc } from 'drizzle-orm';

export async function GET(request) {
  try {
    const headersList = await headers();
    const authorization = headersList.get('authorization');

    if (!authorization || !authorization.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authorization.substring(7);
    const payload = await verifyToken(token);

    if (!payload || payload.type !== 'visitor') {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    // Get visitor's phone
    const visitorPhone = payload.phone;

    // Fetch visit history
    const visits = await db
      .select({
        id: visitInvitations.id,
        company_name: entities.entity_name,
        location: securityCheckpoints.checkpoint_name,
        host_name: visitInvitations.employee_name,
        visit_time: visitInvitations.actual_checkin_time,
        visit_status: visitInvitations.visit_status,
        purpose: visitInvitations.purpose_of_visit,
        security_layer: entityLayers.security_layer,
      })
      .from(visitInvitations)
      .innerJoin(entities, eq(visitInvitations.entity_id, entities.id))
      .leftJoin(
        securityCheckpoints,
        eq(visitInvitations.entity_id, securityCheckpoints.entity_id)
      )
      .leftJoin(
        entityLayers,
        eq(securityCheckpoints.entity_layer_id, entityLayers.id)
      )
      .where(
        and(
          eq(visitInvitations.guest_phone, visitorPhone),
          eq(visitInvitations.is_deleted, false)
        )
      )
      .orderBy(desc(visitInvitations.created_at))
      .limit(limit)
      .offset(offset);

    return NextResponse.json({
      success: true,
      visits,
      page,
      limit,
      hasMore: visits.length === limit,
    });
  } catch (error) {
    console.error('Get visit history error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch visit history' },
      { status: 500 }
    );
  }
}