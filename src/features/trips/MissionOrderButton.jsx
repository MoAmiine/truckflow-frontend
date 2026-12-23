import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { fetchMissionOrderUrl } from './api';

export default function MissionOrderButton({ tripId }) {
  const { session, sessionSeq, isSessionActive } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastStatus, setLastStatus] = useState(null);

  const handleRequestOrder = async () => {
    const capturedSeq = sessionSeq;
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchMissionOrderUrl({
        id: tripId,
        token: session?.accessToken,
      });
      if (!isSessionActive(capturedSeq)) {
        return;
      }
      const signedUrl = data?.url || data?.presignedUrl;
      if (!signedUrl) {
        setError("Lien d'ordre de mission indisponible.");
        return;
      }
      setLastStatus(
        data?.expiresInMinutes
          ? `Lien ephemere ouvert (valide ${data.expiresInMinutes} min).`
          : 'Ordre de mission ouvert dans un nouvel onglet.'
      );
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      if (isSessionActive(capturedSeq)) {
        setError(err.message || "Impossible d'obtenir l'ordre de mission.");
      }
    } finally {
      if (isSessionActive(capturedSeq)) {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="mission-order-box">
      <div className="mission-order-actions">
        <button
          type="button"
          onClick={handleRequestOrder}
          disabled={isLoading}
          className="btn-outline"
        >
          {isLoading
            ? 'Generation du lien...'
            : lastStatus
            ? 'Redemander le lien PDF'
            : 'Ouvrir Ordre de Mission (PDF)'}
        </button>
      </div>
      {lastStatus && <p className="hint-text">{lastStatus}</p>}
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
