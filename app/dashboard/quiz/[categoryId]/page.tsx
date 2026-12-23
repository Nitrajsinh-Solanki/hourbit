// app/dashboard/quiz/[categoryId]/page.tsx
"use client";

import { useEffect, useState }     from "react";
import { useRouter, useParams }    from "next/navigation";
import { ChevronLeft, ChevronRight, Layers, Trophy, Lock } from "lucide-react";
import toast from "react-hot-toast";

type Subcategory = {
  _id:             string;
  name:            string;
  description:     string;
  totalLevels:     number;
  completedLevels: number;
};

export default function SubcategoryPage() {
  const router     = useRouter();
  const { categoryId } = useParams<{ categoryId: string }>();

  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [categoryName,  setCategoryName]  = useState("");

  useEffect(() => {
    if (!categoryId) return;
    fetch(`/api/quiz/subcategories?categoryId=${categoryId}`)
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          setSubcategories(d.subcategories);
          setCategoryName(d.categoryName || "");
        } else {
          toast.error(d.message);
        }
      })
      .catch(() => toast.error("Failed to load subcategories"))
      .finally(() => setLoading(false));
  }, [categoryId]);

  return (
    <div className="flex flex-col gap-6">

      {/* Back + header */}
      <div>
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-[13px] font-mono mb-4 cursor-pointer border-none bg-transparent transition-colors"
          style={{ color: "var(--muted)" }}
          onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = "var(--primary)")}
          onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = "var(--muted)")}
        >
          <ChevronLeft size={15} /> Back to Categories
        </button>

        <div className="rounded-2xl px-6 py-5"
          style={{
            background: "linear-gradient(135deg, color-mix(in srgb, var(--primary) 10%, transparent), color-mix(in srgb, var(--success) 6%, transparent))",
            border:     "1px solid color-mix(in srgb, var(--primary) 22%, transparent)",
          }}>
          <h1 className="text-[20px] font-bold" style={{ color: "var(--foreground)" }}>
            {categoryName || "Subcategories"}
          </h1>
          <p className="text-[13px] mt-1" style={{ color: "var(--muted)" }}>
            Select a subcategory to view its levels.
          </p>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1,2,3].map(i => (
            <div key={i} className="rounded-2xl h-36 animate-pulse"
              style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }} />
          ))}
        </div>
      ) : subcategories.length === 0 ? (
        <div className="rounded-2xl py-16 text-center"
          style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}>
          <p className="font-mono text-[13px]" style={{ color: "var(--muted)" }}>
            No subcategories found.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {subcategories.map(sub => {
            const pct = sub.totalLevels > 0
              ? Math.round((sub.completedLevels / sub.totalLevels) * 100)
              : 0;
            const isStarted    = sub.completedLevels > 0;
            const isFinished   = sub.completedLevels >= sub.totalLevels && sub.totalLevels > 0;

            return (
              <button
                key={sub._id}
                onClick={() => router.push(`/dashboard/quiz/${categoryId}/${sub._id}`)}
                className="rounded-2xl p-5 text-left flex flex-col gap-4 transition-all hover:-translate-y-0.5 cursor-pointer border-none"
                style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = "color-mix(in srgb, var(--primary) 40%, transparent)";
                  (e.currentTarget as HTMLElement).style.background   = "var(--soft)";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)";
                  (e.currentTarget as HTMLElement).style.background   = "var(--surface)";
                }}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-[15px]" style={{ color: "var(--foreground)" }}>
                      {sub.name}
                    </p>
                    {sub.description && (
                      <p className="text-[12px] mt-0.5" style={{ color: "var(--muted)" }}>
                        {sub.description}
                      </p>
                    )}
                  </div>
                  {isFinished ? (
                    <span className="text-[10px] font-bold px-2 py-1 rounded-lg"
                      style={{ background: "color-mix(in srgb, var(--success) 15%, transparent)", color: "var(--success)" }}>
                      DONE
                    </span>
                  ) : (
                    <ChevronRight size={16} style={{ color: "var(--muted)", marginTop: 2 }} />
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <Layers size={12} style={{ color: "var(--muted)" }} />
                    <span className="text-[11px] font-mono" style={{ color: "var(--muted)" }}>
                      {sub.totalLevels} levels
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Trophy size={12} style={{ color: "var(--muted)" }} />
                    <span className="text-[11px] font-mono" style={{ color: "var(--muted)" }}>
                      {sub.completedLevels} completed
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-[11px] font-mono" style={{ color: "var(--muted)" }}>
                      {isStarted ? "Progress" : "Not started"}
                    </span>
                    <span className="text-[11px] font-mono font-semibold"
                      style={{ color: "var(--primary)" }}>
                      {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden"
                    style={{ background: "var(--border)" }}>
                    <div className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        background: isFinished
                          ? "var(--success)"
                          : "linear-gradient(to right, var(--primary), var(--soft-foreground))",
                      }} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}