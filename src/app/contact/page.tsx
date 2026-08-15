"use client";

import { Mail, Phone, MapPin } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

export default function ContactPage() {
  const { settings } = useSettings();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold text-zinc-900">Contact Us</h1>
        <p className="text-zinc-500 mt-2">We&apos;d love to hear from you. Get in touch with our team.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 mb-12">
        {[
          { icon: Mail, title: "Email", info: settings.storeEmail, sub: "We reply within 24 hours" },
          { icon: Phone, title: "Phone", info: settings.footerPhone || settings.whatsappNumber, sub: "Mon-Sat 10am-8pm IST" },
          { icon: MapPin, title: "Address", info: settings.footerAddress, sub: "" },
        ].map((item) => (
          <div key={item.title} className="text-center p-6 bg-zinc-50 rounded-xl">
            <div className="w-12 h-12 bg-zinc-900 rounded-lg flex items-center justify-center mx-auto mb-4">
              <item.icon size={20} className="text-white" />
            </div>
            <h3 className="font-semibold text-zinc-900">{item.title}</h3>
            <p className="text-sm text-zinc-700 mt-1">{item.info}</p>
            <p className="text-xs text-zinc-500">{item.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-12">
        {/* Contact Form */}
        <div>
          <h2 className="text-xl font-semibold text-zinc-900 mb-6">Send us a message</h2>
          <form className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <input type="text" placeholder="First name" className="px-4 py-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
              <input type="text" placeholder="Last name" className="px-4 py-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
            <input type="email" placeholder="Email" className="w-full px-4 py-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            <select className="w-full px-4 py-3 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900 text-zinc-500">
              <option>Select a topic</option>
              <option>Order Status</option>
              <option>Warranty Claim</option>
              <option>Product Question</option>
              <option>Shipping Info</option>
              <option>Other</option>
            </select>
            <textarea rows={5} placeholder="Your message..." className="w-full px-4 py-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none" />
            <button type="submit" className="w-full py-3.5 bg-zinc-900 text-white font-semibold rounded-lg hover:bg-zinc-800 transition-colors">
              Send Message
            </button>
          </form>
        </div>

        {/* FAQ Quick Links */}
        <div>
          <h2 className="text-xl font-semibold text-zinc-900 mb-6">Frequently Asked</h2>
          <div className="space-y-4">
            {[
              { q: "How long does shipping take?", a: "We deliver across India in 5-7 business days. Metro cities usually get orders in 3-5 days." },
              { q: "What is your warranty policy?", a: "All products come with a 30-day warranty against manufacturing defects. Contact us for a free replacement." },
              { q: "Do you accept COD?", a: "Yes, Cash on Delivery is available for most products across India." },
              { q: "Do you deliver outside India?", a: "Currently we only deliver within India. International shipping coming soon." },
            ].map((faq) => (
              <details key={faq.q} className="group border border-zinc-200 rounded-lg">
                <summary className="flex items-center justify-between p-4 cursor-pointer text-sm font-medium text-zinc-900">
                  {faq.q}
                  <span className="text-zinc-400 group-open:rotate-45 transition-transform text-lg">+</span>
                </summary>
                <p className="px-4 pb-4 text-sm text-zinc-600">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
