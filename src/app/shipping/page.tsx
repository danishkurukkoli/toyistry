"use client";

import Link from "next/link";
import { PolicyPage, Section } from "@/components/PolicyPage";

export default function ShippingPage() {
  return (
    <PolicyPage
      title="Shipping Policy"
      intro={<p>How long orders take to prepare, how long delivery takes, and how to track your shipment.</p>}
    >
      <Section heading="Processing Time">
        <p>
          All orders are processed within <strong className="text-zinc-800">1&ndash;2 business days</strong>. During
          peak periods such as festival season, processing may take longer, but we will make every effort to ship your
          order as quickly as possible.
        </p>
      </Section>

      <Section heading="Delivery Time">
        <p>
          Delivery times may vary depending on your location. Typically, orders are delivered within{" "}
          <strong className="text-zinc-800">3&ndash;7 business days</strong>. Please note that delays may occur due to
          high demand during the festive season or unforeseen circumstances like weather conditions.
        </p>
      </Section>

      <Section heading="Order Tracking">
        <p>
          Once your order is shipped, you will receive a tracking number, allowing you to track your shipment in real
          time. You can also check the status any time on our{" "}
          <Link href="/track" className="font-medium text-zinc-900 underline">
            Track Order
          </Link>{" "}
          page.
        </p>
      </Section>
    </PolicyPage>
  );
}
