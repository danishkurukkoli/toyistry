"use client";

import { PolicyPage, Section } from "@/components/PolicyPage";

const CLAUSES: { heading: string; body: string }[] = [
  {
    heading: "1. Accuracy of Information",
    body: "To access and use the Services, you agree to provide true, accurate, and complete information to us during and after registration, and you shall be responsible for all acts done through the use of your registered account on the Platform.",
  },
  {
    heading: "2. No Warranty",
    body: "Neither we nor any third parties provide any warranty or guarantee as to the accuracy, timeliness, performance, completeness, or suitability of the information and materials offered on this website or through the Services for any specific purpose. You acknowledge that such information and materials may contain inaccuracies or errors, and we expressly exclude liability for any such inaccuracies or errors to the fullest extent permitted by law.",
  },
  {
    heading: "3. At Your Own Risk",
    body: "Your use of our Services and the Platform is solely and entirely at your own risk and discretion, for which we shall not be liable to you in any manner. You are required to independently assess and ensure that the Services meet your requirements.",
  },
  {
    heading: "4. Intellectual Property",
    body: "The contents of the Platform and the Services are proprietary to us and licensed to us. You will not have any authority to claim any intellectual property rights, title, or interest in its contents. The content includes, but is not limited to, the design, layout, look, and graphics.",
  },
  {
    heading: "5. Unauthorized Use",
    body: "You acknowledge that unauthorized use of the Platform and/or the Services may lead to action against you as per these Terms of Use and/or applicable laws.",
  },
  {
    heading: "6. Service Charges",
    body: "You agree to pay us the charges associated with availing the Services.",
  },
  {
    heading: "7. Lawful Use",
    body: "You agree not to use the Platform and/or Services for any purpose that is unlawful, illegal, or forbidden by these Terms, or by Indian or local laws that might apply to you.",
  },
  {
    heading: "8. Third-Party Links",
    body: "You acknowledge that the website and Services may contain links to third-party websites. Upon accessing these links, you will be governed by the terms of use, privacy policy, and other policies of such third-party websites. These links are provided for your convenience to provide further information.",
  },
  {
    heading: "9. Legally Binding Contract",
    body: "You understand that upon initiating a transaction for availing the Services, you are entering into a legally binding and enforceable contract with the Platform Owner for the Services.",
  },
  {
    heading: "10. Indemnity",
    body: "You shall indemnify and hold harmless the Platform Owner, its affiliates, group companies (as applicable), and their respective officers, directors, agents, and employees, from any claim or demand, or actions including reasonable attorneys’ fees, made by any third party or penalty imposed due to or arising out of your breach of these Terms of Use, Privacy Policy, and other Policies, or your violation of any law, rules, or regulations or the rights (including infringement of intellectual property rights) of a third party.",
  },
  {
    heading: "11. Limitation of Liability",
    body: "In no event will the Platform Owner be liable for any indirect, consequential, incidental, special, or punitive damages, including without limitation, damages for loss of profits or revenues, business interruption, loss of business opportunities, loss of data, or loss of other economic interests, whether in contract, negligence, tort, or otherwise, arising from the use of or inability to use the Services. However, the Platform Owner's liability will not exceed the amount paid by you for using the Services giving rise to the cause of action or Rupees One Hundred (Rs. 100), whichever is less.",
  },
  {
    heading: "12. Force Majeure",
    body: "Notwithstanding anything contained in these Terms of Use, the parties shall not be liable for any failure to perform an obligation under these Terms if performance is prevented or delayed by a force majeure event.",
  },
  {
    heading: "13. Governing Law and Jurisdiction",
    body: "These Terms and any dispute or claim relating to them, or their enforceability, shall be governed by and construed in accordance with the laws of India. All disputes arising out of or in connection with these Terms shall be subject to the exclusive jurisdiction of the courts in Kerala.",
  },
  {
    heading: "14. Contact Information",
    body: "All concerns or communications relating to these Terms must be communicated to us using the contact information provided on this website.",
  },
];

export default function TermsPage() {
  return (
    <PolicyPage
      title="Terms & Conditions"
      intro={
        <>
          <p>
            This document is an electronic record in terms of the Information Technology Act, 2000, and rules
            thereunder as applicable, and the amended provisions pertaining to electronic records in various statutes
            as amended by the Information Technology Act, 2000. This electronic record is generated by a computer
            system and does not require any physical or digital signatures.
          </p>
          <p>
            This document is published in accordance with the provisions of Rule 3 (1) of the Information Technology
            (Intermediaries guidelines) Rules, 2011, that require publishing the rules and regulations, privacy policy,
            and Terms of Use for access or usage of the domain name toyistry.com (&ldquo;Website&rdquo;), including
            the related mobile site and mobile application (hereinafter referred to as &ldquo;Platform&rdquo;).
          </p>
          <p>
            The Platform is owned by TOYISTRY, a company incorporated under the Companies Act, 1956, owned by
            Danish Mohammed K, with its registered office at Building no 18-369, Kurukkol, Tirur,
            Malappuram, Kerala (hereinafter referred to as &quot;Platform Owner,&quot; &ldquo;we,&rdquo;
            &ldquo;us,&rdquo; or &ldquo;our&rdquo;).
          </p>
          <p>
            Your use of the Platform, services, and tools are governed by the following terms and conditions
            (&quot;Terms of Use&quot;) as applicable to the Platform, including the applicable policies which are
            incorporated herein by way of reference. If you transact on the Platform, you shall be subject to the
            policies that are applicable for such transactions. By mere use of the Platform, you shall be contracting
            with the Platform Owner, and these terms and conditions, including the policies, constitute your binding
            obligations with the Platform Owner.
          </p>
          <p>
            These Terms of Use relate to your use of our website, goods (as applicable), or services (as applicable)
            (collectively, &ldquo;Services&rdquo;). Any terms and conditions proposed by you which are in addition to
            or which conflict with these Terms of Use are expressly rejected by the Platform Owner and shall be of no
            force or effect. These Terms of Use can be modified at any time without assigning any reason. It is your
            responsibility to periodically review these Terms of Use to stay informed of updates.
          </p>
          <p>
            For the purpose of these Terms of Use, wherever the context so requires, &quot;you&quot;,
            &ldquo;your,&rdquo; or &quot;user&quot; shall mean any natural or legal person who has agreed to become a
            user/buyer on the Platform.
          </p>
          <p className="font-semibold text-zinc-800 uppercase text-xs tracking-wide leading-relaxed border-l-2 border-zinc-300 pl-3">
            Accessing, browsing, or otherwise using the Platform indicates your agreement to all the terms and
            conditions under these Terms of Use, so please read them carefully before proceeding.
          </p>
          <p>The use of the Platform and/or availing of our Services is subject to the following Terms of Use:</p>
        </>
      }
    >
      {CLAUSES.map((c) => (
        <Section key={c.heading} heading={c.heading}>
          <p>{c.body}</p>
        </Section>
      ))}
    </PolicyPage>
  );
}
