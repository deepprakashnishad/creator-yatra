import React from 'react';
import LegalFooter from '../components/LegalFooter';
import './PrivacyPolicyPage.css';

const PrivacyPolicyPage = () => {
  const lastUpdated = 'April 12, 2026';

  return (
    <div className="privacy-page">
      <div className="privacy-container">
        <header className="privacy-header">
          <h1>Privacy Policy</h1>
          <p>Last updated: {lastUpdated}</p>
        </header>

        <section>
          <h2>1. Introduction</h2>
          <p>
            Reelo ("we", "our", "us") respects your privacy and is committed to protecting your
            personal information. This policy explains how we collect, use, and protect information
            when you use our creator growth platform.
          </p>
        </section>

        <section>
          <h2>2. Information We Collect</h2>
          <ul>
            <li>Account details such as name, email, and profile image.</li>
            <li>Authentication data from email/password or social sign-in providers.</li>
            <li>Content and activity data such as competition entries and submissions.</li>
            <li>Usage and technical data needed for platform performance and security.</li>
          </ul>
        </section>

        <section>
          <h2>3. How We Use Information</h2>
          <ul>
            <li>To provide core platform functionality and user accounts.</li>
            <li>To run competitions, ranking, and creator participation features.</li>
            <li>To improve product quality, safety, and user experience.</li>
            <li>To communicate important updates and support responses.</li>
          </ul>
        </section>

        <section>
          <h2>4. Sharing and Disclosure</h2>
          <p>
            We do not sell personal information. We may share data with trusted service providers
            needed to operate the platform (for example hosting, analytics, and authentication), or
            when required by law.
          </p>
        </section>

        <section>
          <h2>5. Data Security</h2>
          <p>
            We use reasonable technical and organizational safeguards to protect user data. No
            system is perfectly secure, so we encourage strong passwords and secure account usage.
          </p>
        </section>

        <section>
          <h2>6. Data Retention</h2>
          <p>
            We retain information as long as needed to provide services, comply with legal
            obligations, resolve disputes, and enforce agreements.
          </p>
        </section>

        <section>
          <h2>7. Your Choices</h2>
          <ul>
            <li>You can update account information in your profile settings.</li>
            <li>You can request account deletion or data access through support.</li>
            <li>You can stop using the platform at any time.</li>
          </ul>
        </section>

        <section>
          <h2>8. Contact</h2>
          <p>
            For privacy questions, contact us at <a href="mailto:privacy@reelo.co.in">privacy@reelo.co.in</a>.
          </p>
        </section>

        <footer className="privacy-footer">
          <LegalFooter showBackToLogin />
        </footer>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
