// app/api/auth/me/route.ts

import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { requireAuth } from "@/app/lib/authGuard";
import User from "@/app/models/User";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, message: auth.message },
      { status: auth.status }
    );
  }

  try {
    await connectDB();
    const user = await User.findById(auth.payload.userId)
      .select("fullName email role companyName")
      .lean();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        companyName: user.companyName,
      },
    });
  } catch (error) {
    console.error("AUTH ME ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load current user" },
      { status: 500 }
    );
  }
}
