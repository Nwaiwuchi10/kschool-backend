import { Controller, Get, Header } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('privacy-policy')
  @Header('Content-Type', 'text/html; charset=utf-8')
  getPrivacyPolicy(): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KSCHOOLMATE Privacy Policy</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.65; color: #1f2937; background: #f9fafb; margin: 0; padding: 24px 16px; }
    .container { max-width: 780px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px; padding: 32px; }
    h1 { color: #111827; font-size: 28px; margin-top: 0; margin-bottom: 12px; }
    h2 { color: #111827; font-size: 18px; margin-top: 28px; margin-bottom: 8px; }
    p, li { color: #4b5563; font-size: 15px; }
    .badge { display: inline-block; background: #ccfbef; color: #0f766e; border: 1px solid #a7f3d0; font-weight: 700; font-size: 12px; padding: 5px 12px; border-radius: 999px; margin-bottom: 16px; }
    .summary { background: #f3f4f6; border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; margin-bottom: 24px; }
    a { color: #0f766e; font-weight: 600; }
    .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 13px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <h1>KSCHOOLMATE Privacy Policy</h1>
    <div class="badge">KSCHOOLMATE Educational Services</div>
    <div class="summary">
      <p style="margin:0;">This privacy policy describes how KSCHOOLMATE collects, uses, and safeguards information when you use our mobile application and educational services.</p>
    </div>

    <h2>1. Introduction</h2>
    <p>KSCHOOLMATE is an educational technology platform providing digital lessons, revision tests, exercises, and interactive learning tools. Our mission is to make quality foundational education accessible, engaging, and measurable for every student.</p>
    <p>This Privacy Policy describes how we collect, use, store, and protect information when you access or use our mobile applications, websites, services, and related educational platforms (collectively, the "Services").</p>

    <h2>2. Who This Policy Covers</h2>
    <p>This Privacy Policy applies to all individuals who access or use our Services, including:</p>
    <ul>
      <li>Learners and students using the app to study, complete exercises, and take quizzes.</li>
      <li>Parents and guardians managing learning subscriptions and monitoring progress.</li>
      <li>Schools and partner educators utilizing school-managed accounts.</li>
    </ul>

    <h2>3. Information We Collect</h2>
    <p><strong>Information You Provide:</strong> When registering an account, you or your parent/school may provide personal details such as your full name, email address, phone number, school name, profile photo, and current grade or class level.</p>
    <p><strong>Learning &amp; Usage Information:</strong> As you engage with KSCHOOLMATE, we collect details about your learning activity, completed lessons, exercise and quiz attempts, scores, and learning progress.</p>
    <p><strong>Device and Technical Information:</strong> We collect basic technical information including device model, operating system version, app version, and crash diagnostics to ensure app stability and fix technical issues.</p>

    <h2>4. How We Use Information and Our Lawful Bases</h2>
    <p>We use the information we collect strictly to deliver, maintain, personalize, and improve your educational experience on KSCHOOLMATE—including providing access to curriculum-aligned lessons, recording quiz scores, generating progress analytics, verifying subscriptions, providing customer support, and complying with applicable legal obligations.</p>

    <h2>5. Children's Privacy and Parent or Guardian Involvement</h2>
    <p>KSCHOOLMATE is designed for learners, including young students. We adhere strictly to applicable child data protection standards. Where a student is under the age of digital consent, parental or guardian consent should be provided before creating an account. Parents and guardians may review, update, or request the deletion of their child's personal information at any time by contacting <a href="mailto:support@kschoolmate.com">support@kschoolmate.com</a>.</p>

    <h2>6. School-Managed Accounts</h2>
    <p>When an account is created or provided by a participating school or educational institution, KSCHOOLMATE processes student data as an authorized educational service provider under the school's direction.</p>

    <h2>7. Sharing Personal Information</h2>
    <p>We do <strong>NOT</strong> sell, rent, or trade student personal information to third parties or advertisers under any circumstances. We share data solely with trusted infrastructure providers (such as secure cloud hosting, media storage, and payment processors) bound by strict confidentiality obligations.</p>

    <h2>8. Subscriptions and Payments</h2>
    <p>Payments for KSCHOOLMATE premium subscriptions are processed via authorized, PCI-compliant payment providers. KSCHOOLMATE does not store full payment card numbers or banking PINs on its servers.</p>

    <h2>9. Data Retention and Account Closure</h2>
    <p>We retain your personal information only for as long as your account remains active or as needed to provide educational services. You may delete your account directly inside the KSCHOOLMATE app (<strong>Settings &rarr; Delete Account</strong>) or via our <a href="/account-deletion">Account Deletion page</a>. Upon closure, we permanently delete your personal profile and learning data, subject only to minimal transaction records required by law.</p>

    <h2>10. Security</h2>
    <p>We use encryption in transit (HTTPS/TLS), hashed passwords, and access controls to safeguard your personal data against unauthorized access, loss, alteration, or disclosure.</p>

    <h2>11. International Data Transfers</h2>
    <p>Your information may be stored and processed on secure cloud servers. Where cross-border transfers occur, we apply appropriate technical and contractual safeguards.</p>

    <h2>12. Your Privacy Rights and Choices</h2>
    <p>Depending on applicable law, you have the right to access, correct, or delete your personal information, or object to specific processing. To exercise these rights, use the in-app settings or email <a href="mailto:support@kschoolmate.com">support@kschoolmate.com</a>.</p>

    <h2>13. Cookies, Analytics and Communications</h2>
    <p>We use only essential technical storage and diagnostics to keep you signed in and improve reliability. We do not serve third-party behavioral advertisements.</p>

    <h2>14. Changes to This Policy</h2>
    <p>We may update this Privacy Policy periodically to reflect improvements or legal changes. Significant updates will be communicated through the app or via email.</p>

    <h2>15. Contact Us</h2>
    <p>If you have questions or requests regarding this Privacy Policy or your personal data, please contact us:</p>
    <p><strong>Email:</strong> <a href="mailto:support@kschoolmate.com">support@kschoolmate.com</a><br/>
    <strong>Data Protection Team:</strong> KSCHOOLMATE Educational Services</p>

    <div class="footer">&copy; 2026 KSCHOOLMATE. All rights reserved.</div>
  </div>
</body>
</html>`;
  }

  @Get('account-deletion')
  @Header('Content-Type', 'text/html; charset=utf-8')
  getAccountDeletion(): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KSCHOOLMATE Account &amp; Data Deletion</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.65; color: #1f2937; background: #f9fafb; margin: 0; padding: 24px 16px; }
    .container { max-width: 720px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px; padding: 32px; }
    h1 { color: #111827; font-size: 26px; margin-top: 0; }
    h2 { color: #111827; font-size: 18px; margin-top: 24px; }
    p, li { color: #4b5563; font-size: 15px; }
    .card { background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; padding: 16px 20px; margin: 20px 0; }
    a { color: #0f766e; font-weight: 600; }
    .footer { margin-top: 28px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 13px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <h1>KSCHOOLMATE Account &amp; Data Deletion</h1>
    <p>You can permanently delete your KSCHOOLMATE account and associated personal data at any time using either of the options below.</p>

    <h2>Option 1: Delete Directly Inside the App (Immediate)</h2>
    <ol>
      <li>Open the <strong>KSCHOOLMATE</strong> mobile app and sign in to your account.</li>
      <li>Tap the <strong>Settings</strong> tab at the bottom of the screen.</li>
      <li>Scroll down and tap <strong>Delete Account</strong>.</li>
      <li>Confirm deletion in the prompt. Your account will be permanently deleted immediately.</li>
    </ol>

    <h2>Option 2: Request Deletion via Email</h2>
    <div class="card">
      <p style="margin:0;">Send an email from your registered email address to <a href="mailto:support@kschoolmate.com?subject=Account%20Deletion%20Request%20-%20KSCHOOLMATE">support@kschoolmate.com</a> with the subject line <strong>"Account Deletion Request - KSCHOOLMATE"</strong>. We will verify ownership and complete deletion within 7 business days.</p>
    </div>

    <h2>What Data Is Deleted</h2>
    <ul>
      <li>Your account profile (name, email address, phone number, school, class, and avatar).</li>
      <li>Your login credentials and active sessions.</li>
      <li>Your lesson completion records and personal learning progress.</li>
    </ul>

    <h2>Data Retained for Legal Compliance</h2>
    <p>Where you have made a paid subscription purchase, minimal anonymized billing/payment transaction references may be retained as required by financial and tax regulations, and are purged once the statutory retention period expires.</p>

    <div class="footer">
      <a href="/privacy-policy">View Privacy Policy</a> &bull; &copy; 2026 KSCHOOLMATE.
    </div>
  </div>
</body>
</html>`;
  }
}
