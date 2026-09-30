import type { PolicyDocReply } from '~/generated/api/consumer_bff.pb'

/**
 * 平台内置协议与政策文档（英文版及中英对照兜底）
 * 数据源：
 * - 平台隐私协议（英文）.md
 * - 平台用户协议（英文）.md
 */

export const DEFAULT_POLICIES_EN: Record<string, PolicyDocReply> = {
  terms: {
    docKey: 'terms',
    title: 'Digital Goods Platform User Agreement',
    version: '1.0',
    updatedAt: '2026-09-29',
    content: `
<div class="space-y-6">
  <div class="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-n56">
    <p class="font-medium text-white/90">Notice to Users</p>
    <p class="mt-1">Please read this Digital Goods Platform User Agreement carefully before using our services. This agreement governs your access to and use of our platform, services, and digital goods.</p>
  </div>

  <section>
    <h2 class="text-lg font-bold text-white mb-3">Part I: User Registration Agreement</h2>
    
    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">1. Acceptance of Terms</h3>
      <p>1.1 By accessing or using this Platform, you agree to be bound by these Terms. If you do not agree, you must stop using the Platform immediately.</p>
      <p>1.2 These Terms include the Terms of Use and Terms of Sale, which together constitute the entire agreement.</p>
      <p>1.3 Agreements, notices, and disclosures made electronically satisfy the legal requirement for written form.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">2. Changes to Terms</h3>
      <p>2.1 The Platform may modify these Terms at any time at its sole discretion. Changes take effect immediately upon publication.</p>
      <p>2.2 Continued use constitutes acceptance of the updated Terms. You are responsible for reviewing them periodically.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">3. User Account Registration</h3>
      <p>3.1 You must have reached the legal age of majority in your country to register. Minors may only use the Platform with the consent and supervision of a parent or guardian, who agrees to these Terms on their behalf and assumes responsibility. Purchases cannot be cancelled on the grounds of lacking such permission.</p>
      <p>3.2 You may choose to register an account for enhanced features. You are responsible for maintaining the confidentiality of your account and password, and for all activities under your account. You must notify the Platform immediately of any unauthorized use.</p>
      <p>3.3 The Platform reserves the right to refuse service or terminate accounts.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">4. User Conduct</h3>
      <p>4.1 The Platform is for personal, non-commercial use only. You shall not:</p>
      <ul class="list-disc pl-5 space-y-1 mt-1 text-n72">
        <li>Violate applicable laws, regulations, or policies</li>
        <li>Exploit or harm minors in any way</li>
        <li>Use the Platform for unauthorized commercial purposes or for the benefit of third parties</li>
        <li>Impersonate another person or engage in fraud</li>
        <li>Restrict others' use or create risk for the Platform</li>
        <li>Misrepresent your location or identity to circumvent geographic restrictions</li>
        <li>Damage, disable, or interfere with the normal operation of the Platform</li>
        <li>Use automated methods to monitor, copy, or access content</li>
        <li>Introduce viruses, Trojans, or other malicious materials</li>
        <li>Attempt unauthorized access to servers or databases</li>
        <li>Launch denial-of-service attacks or stress tests</li>
        <li>Use the Platform to develop competing products</li>
      </ul>
      <p class="mt-2">4.2 You must ensure that all information you provide is accurate, complete, and current. The Platform reserves the right to suspend or terminate access without prior notice.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">5. Intellectual Property</h3>
      <p>5.1 All content on the Platform (text, graphics, logos, images, software) is owned by the Platform or its licensors and is protected by copyright, trademark, patent, and other intellectual property laws.</p>
      <p>5.2 Without written permission, you may not copy, distribute, modify, adapt, decompile, disassemble, reverse engineer, create derivative works, publicly display, or republish.</p>
      <p>5.3 Exception: Computers and browsers may temporarily store or cache copies of materials being accessed.</p>
      <p>5.4 Trademarks (Platform name, logo, etc.) require written permission before use and must not be used in a disparaging or confusing manner.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">6. Third-Party Websites and Links</h3>
      <p>6.1 The Platform may contain links to third-party websites. The Platform makes no representations about their content; you access them at your own risk.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">7. User Feedback</h3>
      <p>7.1 Feedback you submit to the Platform is considered non-confidential and non-proprietary. You grant the Platform an unlimited, perpetual, irrevocable, non-exclusive, royalty-free right to use the feedback in any way to improve the Platform.</p>
    </div>
  </section>

  <hr class="border-white/10" />

  <section>
    <h2 class="text-lg font-bold text-white mb-3">Part II: Digital Goods Sales Terms and Declarations</h2>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">8. Digital Goods Nature Declaration (Core)</h3>
      <p>8.1 Digital goods (virtual currency, game coins, recharge codes, PINs, gift cards, etc.) have <strong>no monetary value</strong>, are non-transferable, cannot be exchanged for fiat currency, and are not legal tender. They are for use only within the corresponding game or application.</p>
      <p>8.2 You acknowledge that: (i) purchases are for personal use only; (ii) you shall not rent, lend, sell, redistribute, or sublicense; (iii) you will comply with all applicable laws and publisher rules.</p>
      <p>8.3 The Platform acts solely as an authorized distributor/operator. Publishers (game/app developers) retain ownership and operational rights to their applications and bear full responsibility for the content, performance, and operation of their applications.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">9. Orders and Payment</h3>
      <p>9.1 You place orders for digital goods through the Platform. An order is formed once confirmed by the Platform and full payment is received. The Platform reserves the right to refuse or cancel orders.</p>
      <p>9.2 All prices are as displayed at the time of viewing. The Platform may change prices at any time without prior notice. Prices do not include applicable taxes, which (if any) are itemized at checkout.</p>
      <p>9.3 Payment methods include credit cards, debit cards, third-party payments, e-wallets, etc. Available channels vary by region. Payments are processed through secure gateways; the Platform does not store full card numbers.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">10. Delivery and Redemption</h3>
      <p>10.1 Digital goods are delivered electronically: upon successful payment, the recharge code (PIN) / card key will be displayed on the page and/or sent to your registered email address.</p>
      <p>10.2 You must follow the corresponding game/application's redemption process to redeem the code/key into the target account. The Platform is not responsible for issues with the publisher's redemption process.</p>
      <p>10.3 You are responsible for confirming that the purchased digital goods are applicable to the target game/application and region before purchase. The Platform is not responsible for redemption failures due to incorrect selection.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">11. Refund and Return Policy (Digital Goods Special Provisions)</h3>
      <p>11.1 <strong>Once digital goods are delivered, refunds, returns, or exchanges are in principle not supported.</strong> Due to the instant delivery and instant consumption nature of digital goods, once the recharge code/card key is displayed or sent, it is deemed delivered.</p>
      <p>11.2 Refunds may be requested in the following exceptional circumstances: (i) the Platform failed to deliver the goods; (ii) the delivered code/key is invalid and verified by the Platform; (iii) the Platform double-charged. Refunds will be returned to the original payment account.</p>
      <p>11.3 Refunds will not be granted in the following cases: (i) the code/key has been successfully redeemed and used; (ii) the inability to use is due to user error (wrong product/region selected); (iii) the application deadline has passed.</p>
      <p>11.4 Refund requests must be submitted through customer service within <strong>7/14 days</strong> of delivery, with order number and other evidence provided. The Platform will review and process within a reasonable period.</p>
      <p>11.5 If applicable law mandates refund rights, the legal requirements shall prevail.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">12. Virtual Currency Balance and Gift Card Special Provisions</h3>
      <p>12.1 Virtual currency balances in your account (if any) have no monetary value, cannot be exchanged for fiat currency, are non-transferable, and have validity periods as announced by the Platform.</p>
      <p>12.2 Gift cards/PINs have expiration dates; expired cards become void, and the Platform has no obligation to reissue or extend them. You are responsible for safekeeping; the Platform is not liable for loss or theft.</p>
      <p>12.3 The Platform may freeze or cancel balances in accounts suspected of fraud or violation for security reasons, and cooperate with law enforcement agencies in investigations.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">13. Fraud and Money Laundering Prevention</h3>
      <p>13.1 You shall not use the Platform for fraud, money laundering, or any illegal activity. The Platform has the right to monitor abnormal transactions and report suspicious activities to relevant authorities.</p>
      <p>13.2 The Platform may require you to provide identity verification information to comply with Anti-Money Laundering (AML) and Know Your Customer (KYC) obligations.</p>
    </div>
  </section>

  <hr class="border-white/10" />

  <section>
    <h2 class="text-lg font-bold text-white mb-3">Part III: Disclaimer and Limitation of Liability</h2>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">14. "As Is" Service</h3>
      <p>14.1 The Platform and all content and services are provided "as is" and "as available." The Platform makes no express or implied warranties, including but not limited to warranties of merchantability, fitness for a particular purpose, or non-infringement.</p>
      <p>14.2 The Platform does not warrant that: (i) the service will be uninterrupted, timely, secure, or error-free; (ii) information will be accurate and reliable; (iii) third-party products/services will meet expectations.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">15. Limitation of Liability</h3>
      <p>15.1 To the maximum extent permitted by applicable law, the Platform and its affiliates, directors, employees, and agents shall not be liable for any direct, indirect, incidental, special, or consequential damages (including loss of profits and data loss) arising from the use of or inability to use the service.</p>
      <p>15.2 The Platform's total liability to you is limited to the amount you actually paid to the Platform for the transaction giving rise to the claim.</p>
      <p>15.3 The above limitations do not apply to liabilities that cannot be limited by law (e.g., personal injury, death caused by negligence, fraudulent misrepresentation, etc.).</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">16. Indemnification</h3>
      <p>16.1 You agree to indemnify and hold the Platform and its affiliates, directors, employees, and agents harmless from any claims, damages, losses, and expenses (including reasonable attorney fees) arising from your breach of these Terms or use of the service.</p>
    </div>
  </section>

  <hr class="border-white/10" />

  <section>
    <h2 class="text-lg font-bold text-white mb-3">Part IV: Other Provisions</h2>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">17. Force Majeure</h3>
      <p>17.1 The Platform is not responsible for service interruptions or delays caused by events beyond reasonable control (natural disasters, war, government actions, cyberattacks, infrastructure failures, etc.).</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">18. Dispute Resolution and Governing Law</h3>
      <p>18.1 These Terms are governed by and interpreted in accordance with the laws of the Platform's place of registration.</p>
      <p>18.2 Disputes arising from these Terms or the service shall first be resolved through amicable negotiation. If negotiation fails, the dispute shall be submitted to arbitration or litigation before a competent arbitral body or court in the Platform's place of registration.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">19. Severability</h3>
      <p>19.1 If any provision of these Terms is found to be invalid or unenforceable, the remaining provisions shall remain in full force, and the parties shall substitute a valid provision in its place.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">20. Entire Agreement</h3>
      <p>20.1 These Terms constitute the entire agreement between the parties regarding the use of the service, superseding all prior oral or written communications. Section headings are for reference only.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">21. Contact Information</h3>
      <p>21.1 If you have any questions about these Terms, please contact us at: Email <a href="mailto:legal@giftumo.com" class="text-accent underline">legal@giftumo.com</a> or visit our Customer Service page.</p>
    </div>
  </section>
</div>
    `.trim(),
  },

  privacy: {
    docKey: 'privacy',
    title: 'Digital Goods Platform Privacy Policy',
    version: '1.0',
    updatedAt: '2026-09-29',
    content: `
<div class="space-y-6">
  <div class="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-n56">
    <p class="font-medium text-white/90">Privacy Commitment</p>
    <p class="mt-1">This Privacy Policy describes how we collect, use, process, and safeguard your personal information when you use our website, products, and services.</p>
  </div>

  <section>
    <h2 class="text-lg font-bold text-white mb-3">Part I: Privacy Policy</h2>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">1. Information We Collect</h3>
      <p>1.1 <strong>Information you actively provide</strong>: Name, email address, password, and phone number provided when registering an account; payment information and delivery information provided when completing purchases; information provided when contacting customer service.</p>
      <p>1.2 <strong>Automatically collected information</strong>: Device information (model, operating system, browser version), IP address, access logs, browsing behavior data collected via Cookies and similar technologies, location information (based on IP).</p>
      <p>1.3 <strong>Transaction information</strong>: Order details, purchase records, payment methods (excluding full card numbers), recharge code redemption records.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">2. How We Use Information</h3>
      <p>2.1 The information collected by the Platform is used to: (i) provide and maintain services; (ii) process transactions and payments; (iii) send service notifications and important announcements; (iv) provide customer support; (v) security and fraud detection; (vi) comply with legal obligations.</p>
      <p>2.2 <strong>Marketing purposes</strong>: To the extent permitted by law, the Platform may use your contact information to send promotional messages. You may unsubscribe at any time via the unsubscribe link or account settings.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">3. Information Sharing</h3>
      <p>3.1 The Platform does not sell your personal information to third parties. Information may be shared in the following circumstances:</p>
      <ul class="list-disc pl-5 space-y-1.5 mt-1 text-n72">
        <li><strong>Service Providers</strong>: Payment gateways, cloud hosting, data analytics partners (subject to confidentiality obligations)</li>
        <li><strong>Publishers</strong>: To complete redemption, necessary information may be transmitted to the corresponding game/application publisher</li>
        <li><strong>Legal Requirements</strong>: In response to legal proceedings, court orders, or government agency requests</li>
        <li><strong>Security / Fraud</strong>: To prevent fraud and protect the Platform and its users</li>
        <li><strong>Business Transfers</strong>: In the event of a merger, acquisition, or asset sale</li>
      </ul>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">4. Cookies and Similar Technologies</h3>
      <p>4.1 The Platform uses Cookies, Web Beacons, pixel tags, and other technologies to record browsing behavior, remember preferences, and analyze traffic. You may manage or disable Cookies through your browser settings, but some features may be limited.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">5. Data Security</h3>
      <p>5.1 The Platform takes reasonable technical and organizational measures to protect the security of personal information, including SSL encrypted transmission, access controls, and regular security assessments. However, internet transmission is not 100% secure, and the Platform cannot guarantee absolute security.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">6. Data Retention</h3>
      <p>6.1 The Platform retains information only for the period necessary to fulfill the purposes of collection or as required by law. After account cancellation, some data will be deleted or anonymized, except for records that must be retained by law.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">7. Your Rights</h3>
      <p>7.1 Under applicable law, you may have the following rights:</p>
      <ul class="list-disc pl-5 space-y-1.5 mt-1 text-n72">
        <li><strong>Right of Access</strong>: Obtain a copy of your personal information</li>
        <li><strong>Right to Rectification</strong>: Correct inaccurate or incomplete information</li>
        <li><strong>Right to Erasure</strong>: Request deletion of your personal information (except where retention is required by law)</li>
        <li><strong>Right to Restrict Processing</strong>: Restrict processing in specific circumstances</li>
        <li><strong>Right to Data Portability</strong>: Receive your data in a structured format</li>
        <li><strong>Right to Object</strong>: Object to specific processing purposes</li>
      </ul>
      <p class="mt-2">7.2 You may exercise these rights through your account settings or by contacting customer service. The Platform will respond within a reasonable period.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">8. Children's Privacy</h3>
      <p>8.1 The Platform is not directed at individuals below the legal age of majority. If the Platform discovers that it has collected information from minors without guardian consent, it will delete the relevant information.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">9. International Data Transfers</h3>
      <p>9.1 Your information may be processed outside your country/region of residence. The Platform will take reasonable measures to ensure that cross-border transfers comply with applicable legal requirements.</p>
    </div>
  </section>

  <hr class="border-white/10" />

  <section>
    <h2 class="text-lg font-bold text-white mb-3">Part II: Contact Information</h2>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">10. Contact Information</h3>
      <p>10.1 If you have any questions about this Privacy Policy, please contact us at: Email <a href="mailto:legal@giftumo.com" class="text-accent underline">legal@giftumo.com</a> or visit our Customer Service page.</p>
    </div>
  </section>
</div>
    `.trim(),
  },

  refund: {
    docKey: 'refund',
    title: 'Digital Goods Platform Refund Policy',
    version: '1.0',
    updatedAt: '2026-09-29',
    content: `
<div class="space-y-6">
  <div class="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-n56">
    <p class="font-medium text-white/90">Refund & Return Guidelines</p>
    <p class="mt-1">Due to the special instant-delivery nature of digital goods (codes, PINs, top-ups), please read this policy carefully before completing any transaction.</p>
  </div>

  <section>
    <h2 class="text-lg font-bold text-white mb-3">Digital Goods Refund & Return Policy</h2>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">1. General Principle</h3>
      <p><strong>Once digital goods are delivered, refunds, returns, or exchanges are in principle not supported.</strong> Due to the instant delivery and instant consumption nature of digital goods, once the recharge code/card key is displayed or sent, it is deemed delivered.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">2. Exceptional Circumstances for Refund</h3>
      <p>Refunds may be requested in the following exceptional circumstances:</p>
      <ul class="list-disc pl-5 space-y-1.5 mt-1 text-n72">
        <li>The Platform failed to deliver the goods within the promised timeframe.</li>
        <li>The delivered code/key is invalid or already redeemed prior to delivery, verified by the Platform and publisher.</li>
        <li>The Platform double-charged for the same transaction order.</li>
      </ul>
      <p class="mt-2">Approved refunds will be returned to the original payment method or credited to your account balance as agreed.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">3. Non-Refundable Scenarios</h3>
      <p>Refunds will NOT be granted in the following cases:</p>
      <ul class="list-disc pl-5 space-y-1.5 mt-1 text-n72">
        <li>The code/key has been successfully redeemed and used.</li>
        <li>The inability to use is due to user error (e.g. wrong product, wrong server, or wrong region selected).</li>
        <li>The application deadline or dispute window has passed.</li>
        <li>Purchases made by unauthorized minors without parental consent where credentials were shared voluntarily.</li>
      </ul>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">4. Submission Timeframe and Process</h3>
      <p>Refund requests must be submitted through customer service within <strong>7 to 14 days</strong> of delivery, with order number and necessary supporting evidence provided. The Platform will review and process requests within a reasonable period.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">5. Statutory Rights</h3>
      <p>If applicable mandatory consumer protection laws in your jurisdiction mandate refund rights that cannot be excluded by agreement, such legal requirements shall prevail.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">6. Contact for Disputes</h3>
      <p>For any refund or after-sale requests, please submit an issue via our <a href="/after-sale" class="text-accent underline">After-Sale Support</a> or email <a href="mailto:support@giftumo.com" class="text-accent underline">support@giftumo.com</a>.</p>
    </div>
  </section>
</div>
    `.trim(),
  },

  cookie: {
    docKey: 'cookie',
    title: 'Digital Goods Platform Cookie Policy',
    version: '1.0',
    updatedAt: '2026-09-29',
    content: `
<div class="space-y-6">
  <div class="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-n56">
    <p class="font-medium text-white/90">Cookie & Tracking Policy</p>
    <p class="mt-1">This policy explains how our Platform uses cookies and similar technologies to improve your experience and keep our platform secure.</p>
  </div>

  <section>
    <h2 class="text-lg font-bold text-white mb-3">Cookies and Similar Technologies</h2>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">1. What Are Cookies?</h3>
      <p>Cookies are small text files placed on your device by websites you visit. They are widely used to make websites work efficiently, remember user preferences, and provide analytical reporting.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">2. How We Use Cookies</h3>
      <p>The Platform uses Cookies, Web Beacons, pixel tags, and other technologies to:</p>
      <ul class="list-disc pl-5 space-y-1.5 mt-1 text-n72">
        <li><strong>Essential Operations</strong>: Maintain session login state, secure checkout, and prevent fraudulent transactions.</li>
        <li><strong>Preferences & Settings</strong>: Remember your selected language, currency, and regional preferences.</li>
        <li><strong>Performance & Analytics</strong>: Analyze page traffic, error rates, and user journeys to optimize service responsiveness.</li>
      </ul>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">3. Managing and Disabling Cookies</h3>
      <p>You may manage, block, or delete Cookies through your web browser settings. Please note that disabling essential Cookies may impair core functionalities of the Platform, such as keeping you logged in or completing checkout.</p>
    </div>

    <div class="mb-4">
      <h3 class="text-sm font-bold text-white mb-1.5">4. Contact Us</h3>
      <p>If you have questions about our Cookie Policy, please contact us at <a href="mailto:legal@giftumo.com" class="text-accent underline">legal@giftumo.com</a>.</p>
    </div>
  </section>
</div>
    `.trim(),
  },
}

/**
 * 根据文档标识和当前语言获取政策文档
 */
export function getFallbackPolicy(docKey: string, _locale?: string): PolicyDocReply | null {
  return DEFAULT_POLICIES_EN[docKey] ?? null
}
