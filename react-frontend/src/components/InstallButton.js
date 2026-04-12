/**
 * PWA Install Button Component
 * 
 * Shows an install button when the app is installable
 */

import React, { useState, useEffect } from 'react';
import { showInstallPrompt, isInstallable, isStandalone } from '../serviceWorkerRegistration';
import './InstallButton.css';

const InstallButton = () => {
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalledApp, setIsInstalledApp] = useState(false);

  useEffect(() => {
    const syncInstallState = () => {
      setIsInstalledApp(isStandalone());
      setCanInstall(isInstallable());
    };

    syncInstallState();

    window.addEventListener('pwa:installable', syncInstallState);
    window.addEventListener('pwa:installable-changed', syncInstallState);
    window.addEventListener('pwa:installed', syncInstallState);

    return () => {
      window.removeEventListener('pwa:installable', syncInstallState);
      window.removeEventListener('pwa:installable-changed', syncInstallState);
      window.removeEventListener('pwa:installed', syncInstallState);
    };
  }, []);

  const handleInstall = () => {
    showInstallPrompt();
  };

  // Don't show button if already installed or not installable
  if (isInstalledApp || !canInstall) {
    return null;
  }

  return (
    <button className="install-button" onClick={handleInstall}>
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
      Install App
    </button>
  );
};

export default InstallButton;
