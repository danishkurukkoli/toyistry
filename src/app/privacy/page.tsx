"use client";

import { PolicyPage, Section, Bullets } from "@/components/PolicyPage";

export default function PrivacyPage() {
  return (
    <PolicyPage
      title="Privacy Policy"
      intro={
        <p>
          This policy explains what information we collect when you shop with us, how we use it, and the choices you
          have. By using this website you agree to the practices described below.
        </p>
      }
    >
      <Section heading="Information We Collect">
        <Bullets
          items={[
            <>
              <strong className="text-zinc-800">Personal Information:</strong> We collect personal details such as your
              name, email address, shipping address, phone number, and payment information when you make a purchase,
              create an account, or contact us.
            </>,
            <>
              <strong className="text-zinc-800">Non-Personal Information:</strong> We may collect non-personal data such
              as browser type, operating system, and browsing behavior to improve our website and services.
            </>,
          ]}
        />
      </Section>

      <Section heading="How We Use Your Information">
        <Bullets
          items={[
            <>
              <strong className="text-zinc-800">To Process Orders:</strong> We use your personal information to process
              and fulfill your orders.
            </>,
            <>
              <strong className="text-zinc-800">To Communicate:</strong> We use your contact information to send you
              updates about your order, respond to inquiries, and send promotional materials if you have opted in.
            </>,
            <>
              <strong className="text-zinc-800">To Improve Our Services:</strong> We analyze non-personal information to
              understand user behavior and enhance our website&rsquo;s performance.
            </>,
          ]}
        />
      </Section>

      <Section heading="Information Sharing">
        <Bullets
          items={[
            <>
              <strong className="text-zinc-800">Third-Party Service Providers:</strong> We may share your information
              with third-party service providers who assist us in operating our website, processing payments, and
              delivering orders.
            </>,
            <>
              <strong className="text-zinc-800">Legal Requirements:</strong> We may disclose your information if
              required by law or to protect our rights.
            </>,
          ]}
        />
      </Section>

      <Section heading="Data Security">
        <p>
          We implement appropriate security measures to protect your personal information from unauthorized access,
          alteration, disclosure, or destruction.
        </p>
      </Section>

      <Section heading="Your Rights">
        <Bullets
          items={[
            <>
              <strong className="text-zinc-800">Access and Correction:</strong> You have the right to access and correct
              your personal information. You can update your account details through our website.
            </>,
            <>
              <strong className="text-zinc-800">Opt-Out:</strong> You can opt out of receiving promotional emails by
              following the unsubscribe instructions in the emails.
            </>,
          ]}
        />
      </Section>

      <Section heading="Changes to This Policy">
        <p>
          We may update this Privacy Policy from time to time. Any changes will be posted on this page, and the revised
          date will be indicated at the top of the policy.
        </p>
      </Section>
    </PolicyPage>
  );
}
