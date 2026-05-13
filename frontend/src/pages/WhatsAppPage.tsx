import { FormEvent, useCallback, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useAppState } from '@/state/app-state';

export function WhatsAppPage() {
  const { api, setNotice } = useAppState();
  const [to, setTo] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const loadSessions = useCallback(() => api.listWhatsAppSessions(), [api]);
  const { data: sessions, error, loading, run } = useAsyncResource(loadSessions);

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!to.trim() || !body.trim()) {
      setNotice({ kind: 'error', message: 'Enter recipient and message text.' });
      return;
    }

    setSending(true);
    try {
      const response = await api.sendWhatsAppMessage({ to: to.trim(), body: body.trim() });
      setNotice({
        kind: 'success',
        message: `WhatsApp message ${response.outboundMessageId} queued.`
      });
      setBody('');
      await run();
    } catch (requestError) {
      setNotice({
        kind: 'error',
        message:
          requestError instanceof Error ? requestError.message : 'Unable to queue WhatsApp message.'
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <section aria-labelledby="whatsapp-title">
      <div className="page-header">
        <div>
          <p className="eyebrow">WhatsApp workflows</p>
          <h2 id="whatsapp-title">Sessions and outbound messages</h2>
        </div>
        <button type="button" className="button button-secondary" onClick={() => void run()}>
          Refresh sessions
        </button>
      </div>

      <form className="panel form-grid" onSubmit={handleSend}>
        <div>
          <label htmlFor="whatsapp-to">Recipient phone number</label>
          <input
            id="whatsapp-to"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            placeholder="+27821234567"
            required
          />
        </div>

        <div className="full-width">
          <label htmlFor="whatsapp-body">Message body</label>
          <textarea
            id="whatsapp-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={4}
            required
          />
        </div>

        <button type="submit" className="button button-primary" disabled={sending}>
          {sending ? 'Queueing…' : 'Queue message'}
        </button>
      </form>

      {loading && !sessions ? <LoadingState label="Loading WhatsApp sessions" /> : null}
      {error && !sessions ? <ErrorState message={error} onRetry={() => void run()} /> : null}

      {sessions?.length === 0 ? (
        <EmptyState
          title="No active sessions"
          message="Inbound WhatsApp conversations will appear here once provider webhooks are received."
        />
      ) : null}

      {sessions && sessions.length > 0 ? (
        <div className="card-list">
          {sessions.map((session) => (
            <article className="panel" key={session.id}>
              <div className="recommendation-header">
                <h3>{session.phoneNumberMasked}</h3>
                <span className="badge">{session.currentState}</span>
              </div>
              <dl className="details-grid">
                <div>
                  <dt>Role</dt>
                  <dd>{session.roleContext ?? 'Unknown'}</dd>
                </div>
                <div>
                  <dt>Organization</dt>
                  <dd>{session.selectedOrganizationName ?? 'Not selected'}</dd>
                </div>
                <div>
                  <dt>Handoff</dt>
                  <dd>{session.handoff ? 'Yes' : 'No'}</dd>
                </div>
                <div>
                  <dt>Expires</dt>
                  <dd>{new Date(session.expiresAt).toLocaleString()}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
