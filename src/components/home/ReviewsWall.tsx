import { Star, BadgeCheck } from "lucide-react";

const REVIEWS = [
  {
    name: "Arun Nair",
    place: "Kochi",
    bought: "Rainbow Builders 250-Piece Set",
    rating: 5,
    text: "Ordered for my son's 4th birthday. Reached Kochi in 3 days and the gift wrap was already done. He builds something new every evening.",
    tone: "bg-sun-100",
  },
  {
    name: "Sneha Menon",
    place: "Thrissur",
    bought: "Cuddle Bear Classic 45cm",
    rating: 5,
    text: "First time ordering toys online and I was worried about quality. Material is genuinely good, no sharp edges, no plastic smell.",
    tone: "bg-mint-100",
  },
  {
    name: "Muhammed Shafeeq",
    place: "Malappuram",
    bought: "Balance Bike Explorer 12\"",
    rating: 5,
    text: "Was doubtful about a bike with no pedals. Within a week she was balancing on her own, now rides a cycle with no training wheels.",
    tone: "bg-sky-100",
  },
  {
    name: "Divya Rajan",
    place: "Kozhikode",
    bought: "Magnetic Tiles Starter 60",
    rating: 4,
    text: "Screen time has genuinely dropped since this arrived. Magnets are strong and nothing has come loose in three months of daily use.",
    tone: "bg-coral-100",
  },
];

export default function ReviewsWall() {
  return (
    <section className="py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-zinc-900">Loved by 50,000+ families</h2>
            <p className="text-zinc-500 mt-1.5 text-sm sm:text-base">Reviews from verified orders across India</p>
          </div>
          <div className="flex items-center gap-3 bg-white border-2 border-zinc-100 rounded-2xl px-5 py-3 shrink-0">
            <span className="text-3xl font-extrabold text-zinc-900" style={{ fontFamily: "var(--font-baloo)" }}>4.8</span>
            <div>
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={13} className="text-sun-500 fill-sun-500" />
                ))}
              </div>
              <p className="text-[11px] text-zinc-500 font-semibold mt-0.5">2,412 reviews</p>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {REVIEWS.map((r) => (
            <figure key={r.name} className={`rounded-3xl p-5 sm:p-6 ${r.tone} flex flex-col`}>
              <div className="flex gap-0.5 mb-3">
                {[...Array(r.rating)].map((_, i) => (
                  <Star key={i} size={14} className="text-zinc-900 fill-zinc-900" />
                ))}
              </div>
              <blockquote className="text-sm text-zinc-800 leading-relaxed flex-1">&ldquo;{r.text}&rdquo;</blockquote>
              <figcaption className="mt-4 pt-4 border-t border-zinc-900/10">
                <p className="text-sm font-extrabold text-zinc-900 flex items-center gap-1.5">
                  {r.name}
                  <BadgeCheck size={14} className="text-mint-600" />
                </p>
                <p className="text-[11px] text-zinc-600 mt-0.5">{r.place} · bought {r.bought}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
