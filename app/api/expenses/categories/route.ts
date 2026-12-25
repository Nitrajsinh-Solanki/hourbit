// app/api/expenses/categories/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import ExpenseCategory from "@/app/models/ExpenseCategory";
import { requireAuth } from "@/app/lib/authGuard";

export async function GET() {
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }

    const userId = authResult.payload.userId;
    await connectDB();

    const categories = await ExpenseCategory.find({
      userId,
      isHidden: { $ne: true },
    }).sort({ name: 1 }).lean();

    return NextResponse.json({
      success: true,
      categories: categories.map((category) => category.name),
    });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }

    const userId = authResult.payload.userId;
    const body = await request.json();
    const { name } = body;

    if (typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json({ error: "Category name is required" }, { status: 400 });
    }

    const trimmedName = name.trim();
    if (trimmedName.length > 50) {
      return NextResponse.json({ error: "Category name must be 50 characters or fewer" }, { status: 400 });
    }

    await connectDB();

    // A legacy category may be hidden from the old default-category system.
    // It becomes a regular user category only when the user explicitly adds it.
    const existingCategory = await ExpenseCategory.findOne({
      userId,
      name: trimmedName,
    }).collation({ locale: "en", strength: 2 });

    if (existingCategory) {
      if (!existingCategory.isHidden) {
        return NextResponse.json({ error: "This category already exists" }, { status: 400 });
      }

      existingCategory.isHidden = false;
      await existingCategory.save();

      return NextResponse.json({
        success: true,
        message: "Category added successfully",
        category: existingCategory.name,
      });
    }

    try {
      const category = await ExpenseCategory.create({ userId, name: trimmedName, isHidden: false });
      return NextResponse.json({
        success: true,
        message: "Category created successfully",
        category: category.name,
      });
    } catch (error: any) {
      if (error.code === 11000) {
        return NextResponse.json({ error: "This category already exists" }, { status: 400 });
      }
      throw error;
    }
  } catch (error) {
    console.error("Error creating category:", error);
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }

    const userId = authResult.payload.userId;
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 50) {
      return NextResponse.json({ error: "A valid category name is required" }, { status: 400 });
    }

    await connectDB();
    const result = await ExpenseCategory.deleteOne({ userId, name }).collation({
      locale: "en",
      strength: 2,
    });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Category removed" });
  } catch (error) {
    console.error("Error removing category:", error);
    return NextResponse.json({ error: "Failed to remove category" }, { status: 500 });
  }
}
