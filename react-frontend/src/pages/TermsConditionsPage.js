import React from 'react';
import LegalFooter from '../components/LegalFooter';
import './TermsConditionsPage.css';

const TermsConditionsPage = () => {
  const lastUpdated = 'April 12, 2026';

  return (
    <div className="terms-page">
      <div className="terms-container">
        <header className="terms-header">
          <h1>Terms and Conditions</h1>
          <p>Last updated: {lastUpdated}</p>
        </header>

        <section>
          <h2>1. Acceptance of Terms</h2>
          <p>
            By accessing or using Reelo, you agree to these Terms and Conditions. If you do not
            agree, please do not use the platform.
          </p>
        </section>

        <section>
          <h2>2. Eligibility and Accounts</h2>
          <ul>
            <li>You must provide accurate account information.</li>
            <li>You are responsible for maintaining the confidentiality of your login credentials.</li>
            <li>You are responsible for activity that occurs under your account.</li>
          </ul>
        </section>

        <section>
          <h2>3. Platform Usage</h2>
          <ul>
            <li>Use the platform only for lawful purposes.</li>
            <li>Do not attempt to disrupt, abuse, or interfere with platform operations.</li>
            <li>
              Do not upload or share content that infringes intellectual property or violates the
              rights of others.
            </li>
          </ul>
        </section>

        <section>
          <h2>4. Competitions and Submissions</h2>
          <p>
            Competition rules, eligibility, scoring, and rewards may vary by competition. You agree
            to follow the specific rules posted for each competition. We may remove submissions that
            violate policies or applicable law.
          </p>
        </section>

        <section>
          <h2>5. Intellectual Property</h2>
          <p>
            You retain ownership of content you submit. By submitting content, you grant Reelo a
            limited, non-exclusive license to host, display, and process the content solely for
            operating and promoting platform features.
          </p>
        </section>

        <section>
          <h2>6. Suspension and Termination</h2>
          <p>
            We may suspend or terminate access to accounts that violate these terms, applicable law,
            or platform policies.
          </p>
        </section>

        <section>
          <h2>7. Disclaimers and Limitation of Liability</h2>
          <p>
            The platform is provided on an "as is" and "as available" basis. To the maximum extent
            permitted by law, Reelo is not liable for indirect, incidental, special, or
            consequential damages arising from your use of the platform.
          </p>
        </section>

        <section>
          <h2>8. Changes to Terms</h2>
          <p>
            We may update these terms from time to time. Continued use of the platform after updates
            means you accept the revised terms.
          </p>
        </section>

        <section>
          <h2>9. Contact</h2>
          <p>
            For legal or terms-related questions, contact us at <a href="mailto:legal@reelo.co.in">legal@reelo.co.in</a>.
          </p>
        </section>

        <footer className="terms-footer">
          <LegalFooter showBackToLogin />
        </footer>
      </div>
    </div>
  );
};

export default TermsConditionsPage;
