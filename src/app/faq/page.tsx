"use client";

import Link from "next/link";
import { useSettings } from "@/context/SettingsContext";

export default function FAQPage() {
  const { settings, formatPrice } = useSettings();

const faqSections = [
  {
    title: "Orders & Shipping",
    faqs: [
      { q: "How do I track my order?", a: "Once your order ships, you'll receive a tracking link via SMS or WhatsApp. You can also check your order status on our Track Order page." },
      { q: "How long does shipping take?", a: "We deliver across India within 5-7 business days. Metro cities usually receive orders in 3-5 days." },
      { q: "Do you offer free shipping?", a: `Yes! All orders over ${formatPrice(settings.freeShippingThreshold)} qualify for free shipping across India.` },
      { q: "Can you gift wrap my order?", a: "Yes, and it's free. Add a note at checkout or message us on WhatsApp with your order number and we'll wrap it and leave the invoice out of the box." },
      { q: "Do you deliver outside India?", a: "Currently we only deliver within India. We're working on expanding to international shipping in the future." },
    ],
  },
  {
    title: "Safety & Age Suitability",
    faqs: [
      { q: "How do I know a toy is safe for my child's age?", a: "Every product page lists an age grade, and the age is based on developmental suitability as well as small-part safety. If a toy contains pieces small enough to be a choking hazard, it is marked 3+ and we say so clearly on the page." },
      { q: "What materials do you use?", a: "Plastics are BPA and phthalate free, wooden toys use water-based saliva-safe paint, and plush toys use hypoallergenic fill with embroidered eyes rather than plastic ones. Material details are listed under Features on each product page." },
      { q: "Are your toys safety tested?", a: "Our suppliers test to EN71 and BIS toy-safety expectations, covering mechanical hazards, flammability and heavy-metal content in paint. We also physically check each new product for sharp edges and loose parts before listing it." },
      { q: "My child has an allergy — can you help?", a: "Message us on WhatsApp before ordering with the specific allergy. We'll tell you exactly what a toy is made of, including fill, dyes and any latex or wool content." },
    ],
  },
  {
    title: "Warranty & Replacements",
    faqs: [
      { q: "What is your warranty policy?", a: "All toys come with a 30-day warranty against manufacturing defects. If something arrives broken, missing pieces, or falls apart from normal play, contact us within 30 days for a free replacement." },
      { q: "How do I claim warranty?", a: "Contact our support team via WhatsApp or email with your order number and photos of the issue. We'll process your claim within 24 hours." },
      { q: "A few pieces are missing from a set. What now?", a: "Message us on WhatsApp with your order number and we'll post the missing pieces out to you at no cost. You don't need to return the set." },
      { q: "What does the warranty not cover?", a: "It doesn't cover normal wear and tear, deliberate damage, or a toy used well outside its age grade. Batteries in battery-operated toys are not covered." },
    ],
  },
  {
    title: "Payment & Security",
    faqs: [
      { q: "What payment methods do you accept?", a: "We accept UPI, debit/credit cards, net banking, and Cash on Delivery (COD). Online payments are processed securely through Razorpay." },
      { q: "Is my payment information secure?", a: "Yes. All payments are processed through Razorpay with industry-standard encryption. We never store your card details." },
      { q: "Is Cash on Delivery available?", a: "Yes, COD is available for most toys across India. Some large or high-value items may be prepaid only — this will be mentioned on the product page." },
    ],
  },
];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold text-zinc-900">Frequently Asked Questions</h1>
        <p className="text-zinc-500 mt-2">Safety, sizing, shipping and everything else parents ask us.</p>
      </div>

      <div className="space-y-10">
        {faqSections.map((section) => (
          <div key={section.title}>
            <h2 className="text-xl font-semibold text-zinc-900 mb-4">{section.title}</h2>
            <div className="space-y-3">
              {section.faqs.map((faq) => (
                <details key={faq.q} className="group border border-zinc-200 rounded-lg">
                  <summary className="flex items-center justify-between p-4 cursor-pointer text-sm font-medium text-zinc-900 hover:bg-zinc-50 rounded-lg">
                    {faq.q}
                    <span className="text-zinc-400 group-open:rotate-45 transition-transform text-lg shrink-0 ml-4">+</span>
                  </summary>
                  <p className="px-4 pb-4 text-sm text-zinc-600 leading-relaxed">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-16 p-8 bg-zinc-50 rounded-xl text-center">
        <h3 className="text-lg font-semibold text-zinc-900">Still have questions?</h3>
        <p className="text-sm text-zinc-500 mt-2">Our support team is here to help.</p>
        <div className="flex flex-wrap justify-center gap-4 mt-6">
          <Link href="/contact" className="px-6 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 transition-colors">
            Contact Us
          </Link>
          <button className="px-6 py-2.5 border border-zinc-300 text-zinc-700 text-sm font-medium rounded-lg hover:bg-zinc-50 transition-colors">
            Live Chat
          </button>
        </div>
      </div>
    </div>
  );
}
