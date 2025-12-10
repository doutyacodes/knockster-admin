// knockster-admin/app/api/visitor/scan-security/route.js - FINAL IST FIX
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { db } from "@/lib/db";
import { sql } from "drizzle-orm";

export async function POST(request) {
  try {
    const headersList = await headers();
    const authorization = headersList.get("authorization");

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authorization.substring(7);
    const payload = await verifyToken(token);

    if (!payload || payload.type !== "visitor") {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const body = await request.json();
    const { qr_data } = body;

    if (!qr_data) {
      return NextResponse.json(
        { error: "QR code data is required" },
        { status: 400 }
      );
    }

    // Parse QR code (security personnel QR)
    let qrInfo;
    try {
      qrInfo = JSON.parse(qr_data);
    } catch {
      return NextResponse.json(
        { error: "Invalid QR code format" },
        { status: 400 }
      );
    }

    const { security_id, checkpoint_id } = qrInfo;

    if (!security_id || !checkpoint_id) {
      return NextResponse.json(
        { error: "Invalid security QR code - missing required fields" },
        { status: 400 }
      );
    }

    // Fetch security / checkpoint data
    const securityResult = await db.execute(sql`
      SELECT 
        sp.id as security_id,
        sp.personnel_name as security_name,
        sc.id as checkpoint_id,
        sc.checkpoint_name,
        e.id as entity_id,
        e.entity_name,
        el.security_layer,
        el.requires_otp,
        el.requires_aadhaar,
        el.requires_visitor_otp
      FROM security_personnel sp
      INNER JOIN security_checkpoints sc ON sp.checkpoint_id = sc.id
      INNER JOIN entities e ON sc.entity_id = e.id
      INNER JOIN entity_layers el ON sc.entity_layer_id = el.id
      WHERE sp.id = ${parseInt(security_id)}
        AND sc.id = ${parseInt(checkpoint_id)}
        AND sp.is_active = 1
        AND sc.is_active = 1
      LIMIT 1
    `);

    if (!securityResult || securityResult.length === 0) {
      return NextResponse.json(
        { error: "Invalid or inactive security checkpoint" },
        { status: 404 }
      );
    }

    const security = securityResult[0][0];

    if (security.security_layer !== "L3") {
      return NextResponse.json(
        {
          success: false,
          error:
            "This checkpoint does not support visitor QR scanning. Please show your invitation QR to security personnel.",
        },
        { status: 400 }
      );
    }

    // Fetch visitor
    const visitorResult = await db.execute(sql`
      SELECT * FROM visitor_users
      WHERE id = ${payload.id}
      LIMIT 1
    `);

    if (!visitorResult || visitorResult.length === 0) {
      return NextResponse.json({ error: "Visitor not found" }, { status: 404 });
    }

    const visitor = visitorResult[0][0];

    // IST utilities
    const formatISTForMySQL = (date) =>
      new Date(date).toLocaleString("en-CA", {
        hour12: false,
        timeZone: "Asia/Kolkata",
      }).replace(",", "");

    // Current IST time
    const nowIST = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
    );

    // Today (IST)
    const todayStart = new Date(nowIST);
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date(nowIST);
    todayEnd.setHours(23, 59, 59, 999);

    const todayStartMySQL = formatISTForMySQL(todayStart);
    const todayEndMySQL = formatISTForMySQL(todayEnd);

    // Fetch today's visit
    const visitResult = await db.execute(sql`
      SELECT * FROM visit_invitations
      WHERE entity_id = ${security.entity_id}
        AND guest_phone = ${visitor.phone}
        AND expected_start_time >= ${todayStartMySQL}
        AND expected_start_time <= ${todayEndMySQL}
        AND is_deleted = 0
        AND is_cancelled = 0
      LIMIT 1
    `);

    if (!visitResult || visitResult.length === 0 || !visitResult[0][0]) {
      return NextResponse.json(
        {
          success: false,
          error: "No scheduled visit found for today at this location",
        },
        { status: 404 }
      );
    }

    const existingVisit = visitResult[0][0];

    // Parse start time (DB stores in UTC → convert to IST automatically)
    const scheduledTimeIST = new Date(existingVisit.expected_start_time + "Z");

    const earliestCheckIn = new Date(
      scheduledTimeIST.getTime() - 15 * 60 * 1000
    );
    const latestCheckIn = new Date(
      scheduledTimeIST.getTime() + 30 * 60 * 1000
    );

    // Check time window
    if (nowIST < earliestCheckIn) {
      const mins = Math.ceil((earliestCheckIn - nowIST) / 60000);
      return NextResponse.json(
        {
          success: false,
          error: `You're too early. Check-in opens in ${mins} minutes.`,
        },
        { status: 400 }
      );
    }

    if (nowIST > latestCheckIn) {
      return NextResponse.json(
        {
          success: false,
          error: `Your scheduled visit time has passed. Please contact your host: ${existingVisit.employee_name}`,
        },
        { status: 400 }
      );
    }

    // Prevent double entry
    const checkInResult = await db.execute(sql`
      SELECT * FROM visit_security_approvals
      WHERE visit_invitation_id = ${existingVisit.id}
        AND checkpoint_id = ${security.checkpoint_id}
        AND approval_status = 'APPROVED'
      LIMIT 1
    `);

    if (checkInResult && checkInResult.length > 0 && checkInResult[0][0]) {
      return NextResponse.json(
        { success: false, error: "You already checked in here" },
        { status: 400 }
      );
    }

    const currentISTMySQL = formatISTForMySQL(nowIST);

    // OTP / AUTO APPROVE
    if (security.requires_visitor_otp) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();

      await db.execute(sql`
        UPDATE visit_invitations
        SET otp_code = ${otp},
            otp_generated_at = ${currentISTMySQL},
            updated_at = ${currentISTMySQL}
        WHERE id = ${existingVisit.id}
      `);

      await db.execute(sql`
        INSERT INTO visit_security_approvals (
          visit_invitation_id, checkpoint_id, approved_by_personnel_id,
          security_layer, approval_status, scan_timestamp
        )
        VALUES (${existingVisit.id}, ${security.checkpoint_id}, ${security.security_id},
          ${security.security_layer}, 'PENDING', ${currentISTMySQL})
      `);

      return NextResponse.json({
        success: true,
        requires_visitor_otp: true,
        otp,
        visit: existingVisit,
        message: "Show this OTP to security personnel",
      });
    }

    // Auto approve if OTP not required
    await db.execute(sql`
      INSERT INTO visit_security_approvals (
        visit_invitation_id, checkpoint_id, approved_by_personnel_id,
        security_layer, approval_status, scan_timestamp, approval_timestamp
      )
      VALUES (${existingVisit.id}, ${security.checkpoint_id}, ${security.security_id},
        ${security.security_layer}, 'APPROVED', ${currentISTMySQL}, NULL)
    `);

    await db.execute(sql`
      UPDATE visit_invitations
      SET visit_status = 'ACTIVE',
          actual_checkin_time = ${currentISTMySQL},
          updated_at = ${currentISTMySQL}
      WHERE id = ${existingVisit.id}
    `);

    return NextResponse.json({
        success: true,
        requires_visitor_otp: false,
        auto_approved: true,
        visit: {
          id: existingVisit.id,
          company_name: security.entity_name,
          location: security.checkpoint_name,
          host_name: existingVisit.employee_name,
          visit_time: existingVisit.expected_start_time,
          purpose: existingVisit.purpose_of_visit,
        },
        message: "Visit approved automatically",
      });
  } catch (error) {
    console.error("Scan security QR error:", error);
    return NextResponse.json(
      { error: "Failed to process QR scan: " + error.message },
      { status: 500 }
    );
  }
}
