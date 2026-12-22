// app/api/expenses/categories/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import ExpenseCategory from "@/app/models/ExpenseCategory";
import { requireAuth } from "@/app/lib/authGuard";

const DEFAULT_CATEGORIES = [
  "Food",
  "Travel",
  "Petrol",
  "Shopping",
  "Bills",
  "Health",
  "Entertainment",
  "Rent",
  "Recharge",
  "Groceries",
  "Miscellaneous",
];

export async function GET() {
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }

    const userId = authResult.payload.userId;
    await connectDB();

    const savedCategories = await ExpenseCategory.find({ userId }).sort({ name: 1 }).lean();
    const hiddenDefaults = new Set(
      savedCategories.filter((category) => category.isHidden).map((category) => category.name.toLowerCase())
    );
    const customCategories = savedCategories
      .filter((category) => !category.isHidden)
      .map((category) => category.name);
    const visibleDefaults = DEFAULT_CATEGORIES.filter((name) => !hiddenDefaults.has(name.toLowerCase()));

    return NextResponse.json({
      success: true,
      categories: [...visibleDefaults, ...customCategories],
      defaultCategories: visibleDefaults,
      customCategories,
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

    if (DEFAULT_CATEGORIES.some((category) => category.toLowerCase() === trimmedName.toLowerCase())) {
      return NextResponse.json({ error: "This category already exists as a default category" }, { status: 400 });
    }

    await connectDB();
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
    const defaultName = DEFAULT_CATEGORIES.find((category) => category.toLowerCase() === name.toLowerCase());
    if (defaultName) {
      await ExpenseCategory.findOneAndUpdate(
        { userId, name: defaultName },
        { $set: { isHidden: true }, $setOnInsert: { userId, name: defaultName } },
        { upsert: true, new: true, runValidators: true }
      );
    } else {
      await ExpenseCategory.deleteOne({ userId, name: { $regex: new RegExp("^" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i") } });
    }

    return NextResponse.json({ success: true, message: "Category removed" });
  } catch (error) {
    console.error("Error removing category:", error);
    return NextResponse.json({ error: "Failed to remove category" }, { status: 500 });
  }
}
