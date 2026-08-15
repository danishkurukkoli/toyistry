import { ShieldCheck, Truck, RefreshCw, Gift } from "lucide-react";

const ITEMS = [
  {
    icon: ShieldCheck,
    tone: "bg-mint-100 text-mint-700",
    title: "Safety tested, always",
    body: "Age-graded, non-toxic, no loose small parts where they don't belong. Checked against EN71 and BIS before it reaches the shelf.",
  },
  {
    icon: Truck,
    tone: "bg-sky-100 text-sky-700",
    title: "Across India in 3–5 days",
    body: "Free shipping over ₹999. Tracked end to end, with a WhatsApp link the moment it leaves us.",
  },
  {
    icon: RefreshCw,
    tone: "bg-coral-100 text-coral-700",
    title: "30-day replacements",
    body: "Arrived broken or missing pieces? Send a photo on WhatsApp and we'll post a replacement — no return trip needed.",
  },
  {
    icon: Gift,
    tone: "bg-sun-100 text-sun-700",
    title: "Free gift wrap",
    body: "Ask at checkout and we'll wrap it, add your message and keep the invoice out of the box.",
  },
];

export default function WhyParents() {
  return (
    <section className="bg-white border-y-2 border-zinc-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-zinc-900">Why parents keep coming back</h2>
          <p className="text-zinc-500 mt-1.5 text-sm sm:text-base">No fine print, no surprises at checkout</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {ITEMS.map((item) => (
            <div key={item.title} className="rounded-3xl border-2 border-zinc-100 p-5 sm:p-6 hover:border-zinc-900/10 transition-colors">
              <span className={`w-12 h-12 rounded-2xl grid place-items-center ${item.tone}`}>
                <item.icon size={22} />
              </span>
              <h3 className="text-base font-extrabold text-zinc-900 mt-4">{item.title}</h3>
              <p className="text-sm text-zinc-500 leading-relaxed mt-2">{item.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
