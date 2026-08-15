"use client";

import { PolicyPage, Section, Bullets } from "@/components/PolicyPage";

export default function ReturnsPage() {
  return (
    <PolicyPage
      title="Return &amp; Refund Policy"
      intro={
        <p>
          We are committed to ensuring customer satisfaction and stand by the quality of our products. Below is our
          policy covering cancellations, refunds, returns, and replacements.
        </p>
      }
    >
      <Section heading="Order Cancellation">
        <p className="font-medium text-zinc-800">Physical Products</p>
        <Bullets
          items={[
            "Orders can be cancelled only before the item is shipped.",
            "Orders already shipped cannot be cancelled.",
          ]}
        />
      </Section>

      <Section heading="Refund Policy">
        <p className="font-medium text-zinc-800">No-Refund Policy</p>
        <p>
          We maintain a strict no-refund policy for all products. However, we may make exceptions in the following
          cases:
        </p>
        <Bullets
          items={[
            "Product not received.",
            "If the product is lost in transit.",
            "If the wrong product is delivered.",
            "If the product is damaged during shipping.",
          ]}
        />
      </Section>

      <Section heading="Refund Process (When Applicable)">
        <p>
          If any refund is approved, the amount will be credited back to the original payment method within{" "}
          <strong className="text-zinc-800">7&ndash;14 business days</strong>.
        </p>
      </Section>

      <Section heading="Eligibility for Return">
        <Bullets
          items={[
            "Returns are accepted only for defective, damaged, or incorrect products received.",
            <>
              The return request must be initiated within{" "}
              <strong className="text-zinc-800">24 hours</strong> of receiving the product.
            </>,
          ]}
        />
      </Section>

      <Section heading="Return Process">
        <Bullets
          items={[
            "If your return request is approved, the replacement process will be initiated within 2–3 business days.",
            "Once the replacement is dispatched, it is expected to be delivered within 4–7 business days.",
          ]}
        />
      </Section>

      <Section heading="Important Notes">
        <Bullets
          items={[
            "Delivery timelines may be affected by delays from the transport company, adverse weather conditions, or other unforeseen circumstances.",
            "We are not responsible for delays caused by external factors beyond our control.",
          ]}
        />
        <p>We aim to make the return and replacement process as seamless as possible.</p>
      </Section>
    </PolicyPage>
  );
}
