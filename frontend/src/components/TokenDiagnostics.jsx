import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

/**
 * TokenDiagnostics Component
 * 
 * A developer tool to help diagnose JWT token issues.
 * Shows token payload, expiration, and role information.
 */
const TokenDiagnostics = () => {
    const { user } = useAuth();
    const [showDiagnostics, setShowDiagnostics] = useState(false);
    const [tokenInfo, setTokenInfo] = useState(null);

    const analyzeToken = () => {
        try {
            const token = localStorage.getItem('authToken'); // FIXED: Changed from 'token' to 'authToken'

            if (!token) {
                setTokenInfo({ error: 'No token found in localStorage (looking for "authToken")' });
                return;
            }

            // Decode token (without verification)
            const parts = token.split('.');
            if (parts.length !== 3) {
                setTokenInfo({ error: 'Invalid token format' });
                return;
            }

            const payload = JSON.parse(atob(parts[1]));

            // Check expiration
            const exp = payload.exp ? new Date(payload.exp * 1000) : null;
            const now = new Date();
            const isExpired = exp ? exp < now : false;
            const timeLeft = exp ? exp - now : 0;

            setTokenInfo({
                payload,
                expiration: exp ? exp.toLocaleString() : 'No expiration',
                isExpired,
                timeLeft: timeLeft > 0 ? Math.floor(timeLeft / 1000 / 60 / 60) + ' hours' : 'Expired',
                tokenLength: token.length,
                role: payload.role,
                username: payload.username,
                userId: payload.id
            });
        } catch (error) {
            setTokenInfo({ error: 'Failed to decode token: ' + error.message });
        }
    };

    if (!showDiagnostics) {
        return (
            <button
                onClick={() => {
                    setShowDiagnostics(true);
                    analyzeToken();
                }}
                style={{
                    position: 'fixed',
                    bottom: '20px',
                    right: '20px',
                    padding: '10px 15px',
                    background: '#6366f1',
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    zIndex: 9999
                }}
            >
                🔍 Token Diagnostics
            </button>
        );
    }

    return (
        <div style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            width: '400px',
            maxHeight: '600px',
            overflow: 'auto',
            background: 'white',
            border: '2px solid #6366f1',
            borderRadius: '8px',
            padding: '20px',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
            zIndex: 9999,
            fontSize: '13px'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <h3 style={{ margin: 0, fontSize: '16px' }}>🔍 Token Diagnostics</h3>
                <button
                    onClick={() => setShowDiagnostics(false)}
                    style={{
                        background: 'none',
                        border: 'none',
                        fontSize: '20px',
                        cursor: 'pointer',
                        padding: '0',
                        lineHeight: '1'
                    }}
                >
                    ×
                </button>
            </div>

            {tokenInfo?.error ? (
                <div style={{ padding: '10px', background: '#fee', borderRadius: '5px', color: '#c00' }}>
                    <strong>Error:</strong> {tokenInfo.error}
                </div>
            ) : tokenInfo ? (
                <div>
                    <div style={{ marginBottom: '15px' }}>
                        <strong>Current User (from Context):</strong>
                        <div style={{ marginLeft: '10px', marginTop: '5px' }}>
                            <div>Username: {user?.username || 'N/A'}</div>
                            <div>Role: <span style={{
                                padding: '2px 8px',
                                background: user?.role === 'admin' ? '#4ade80' : '#fbbf24',
                                borderRadius: '3px',
                                fontSize: '11px'
                            }}>{user?.role || 'N/A'}</span></div>
                        </div>
                    </div>

                    <div style={{ marginBottom: '15px' }}>
                        <strong>Token Payload:</strong>
                        <div style={{ marginLeft: '10px', marginTop: '5px' }}>
                            <div>Username: {tokenInfo.username}</div>
                            <div>Role: <span style={{
                                padding: '2px 8px',
                                background: tokenInfo.role === 'admin' ? '#4ade80' : '#fbbf24',
                                borderRadius: '3px',
                                fontSize: '11px'
                            }}>{tokenInfo.role}</span></div>
                            <div>User ID: {tokenInfo.userId}</div>
                        </div>
                    </div>

                    <div style={{ marginBottom: '15px' }}>
                        <strong>Token Status:</strong>
                        <div style={{ marginLeft: '10px', marginTop: '5px' }}>
                            <div>Expires: {tokenInfo.expiration}</div>
                            <div>Status: <span style={{
                                color: tokenInfo.isExpired ? '#c00' : '#0a0',
                                fontWeight: 'bold'
                            }}>{tokenInfo.isExpired ? '❌ EXPIRED' : '✅ Valid'}</span></div>
                            {!tokenInfo.isExpired && <div>Time left: {tokenInfo.timeLeft}</div>}
                        </div>
                    </div>

                    {tokenInfo.role !== 'admin' && (
                        <div style={{
                            padding: '10px',
                            background: '#fef3c7',
                            borderRadius: '5px',
                            marginBottom: '15px'
                        }}>
                            <strong>⚠️ Not an Admin</strong>
                            <p style={{ margin: '5px 0 0 0', fontSize: '12px' }}>
                                Your token shows role: <strong>{tokenInfo.role}</strong>
                                <br />
                                If your role was recently updated to admin, please log out and log in again.
                            </p>
                        </div>
                    )}

                    {user?.role !== tokenInfo.role && (
                        <div style={{
                            padding: '10px',
                            background: '#fee2e2',
                            borderRadius: '5px',
                            marginBottom: '15px'
                        }}>
                            <strong>🔴 Role Mismatch Detected!</strong>
                            <p style={{ margin: '5px 0 0 0', fontSize: '12px' }}>
                                Context role: <strong>{user?.role}</strong><br />
                                Token role: <strong>{tokenInfo.role}</strong><br />
                                <br />
                                This shouldn't happen. Try refreshing the page or logging out and back in.
                            </p>
                        </div>
                    )}

                    <button
                        onClick={analyzeToken}
                        style={{
                            width: '100%',
                            padding: '8px',
                            background: '#6366f1',
                            color: 'white',
                            border: 'none',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            fontSize: '12px'
                        }}
                    >
                        🔄 Refresh Analysis
                    </button>

                    <div style={{
                        marginTop: '15px',
                        padding: '10px',
                        background: '#f3f4f6',
                        borderRadius: '5px',
                        fontSize: '11px'
                    }}>
                        <strong>Debug Info:</strong>
                        <div style={{ marginTop: '5px', fontFamily: 'monospace' }}>
                            Token length: {tokenInfo.tokenLength} chars
                        </div>
                    </div>
                </div>
            ) : (
                <div>Loading...</div>
            )}
        </div>
    );
};

export default TokenDiagnostics;
