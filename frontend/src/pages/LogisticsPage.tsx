import { FormEvent, useState } from 'react';
import { ErrorState } from '@/components/ErrorState';
import { useAppState } from '@/state/app-state';
import type { RoutePlanResponse } from '@/types/api';

export function LogisticsPage() {
  const { api } = useAppState();
  const [corridorId, setCorridorId] = useState('limpopo-gauteng');
  const [plannedDate, setPlannedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [shipmentIds, setShipmentIds] = useState('');
  const [coldChainRequired, setColdChainRequired] = useState(true);
  const [routePlan, setRoutePlan] = useState<RoutePlanResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [planning, setPlanning] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsedShipmentIds = shipmentIds
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    if (!corridorId.trim() || !plannedDate || parsedShipmentIds.length === 0) {
      setError('Enter corridor, planned date, and at least one shipment ID.');
      return;
    }

    setPlanning(true);
    setError(null);

    try {
      const plan = await api.planRoute({
        corridorId: corridorId.trim(),
        plannedDate,
        coldChainRequired,
        shipmentIds: parsedShipmentIds
      });
      setRoutePlan(plan);
    } catch (requestError) {
      setRoutePlan(null);
      setError(requestError instanceof Error ? requestError.message : 'Unable to plan route.');
    } finally {
      setPlanning(false);
    }
  }

  return (
    <section aria-labelledby="logistics-title">
      <div className="page-header">
        <div>
          <p className="eyebrow">Logistics engine</p>
          <h2 id="logistics-title">Plan corridor shipment route</h2>
        </div>
      </div>

      <form className="panel form-grid" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="corridor-id">Corridor ID</label>
          <input
            id="corridor-id"
            value={corridorId}
            onChange={(event) => setCorridorId(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="planned-date">Planned date</label>
          <input
            id="planned-date"
            type="date"
            value={plannedDate}
            onChange={(event) => setPlannedDate(event.target.value)}
            required
          />
        </div>

        <div className="full-width">
          <label htmlFor="shipment-ids">Shipment IDs, comma separated</label>
          <input
            id="shipment-ids"
            value={shipmentIds}
            onChange={(event) => setShipmentIds(event.target.value)}
            placeholder="shipment_1, shipment_2"
            required
          />
        </div>

        <label className="checkbox-row full-width">
          <input
            type="checkbox"
            checked={coldChainRequired}
            onChange={(event) => setColdChainRequired(event.target.checked)}
          />
          Cold-chain required
        </label>

        <button type="submit" className="button button-primary" disabled={planning}>
          {planning ? 'Planning route…' : 'Plan route'}
        </button>
      </form>

      {error ? <ErrorState message={error} /> : null}

      {routePlan ? (
        <article className="panel" aria-labelledby="route-plan-title">
          <h3 id="route-plan-title">{routePlan.corridorName}</h3>
          <dl className="details-grid">
            <div>
              <dt>Carrier</dt>
              <dd>{routePlan.carrierName}</dd>
            </div>
            <div>
              <dt>Total distance</dt>
              <dd>{routePlan.totalDistanceKm.toFixed(1)} km</dd>
            </div>
            <div>
              <dt>Total load</dt>
              <dd>{routePlan.totalLoadKg.toLocaleString()} kg</dd>
            </div>
            <div>
              <dt>Cost per kg</dt>
              <dd>R {routePlan.costPerKg.toFixed(2)}</dd>
            </div>
            <div>
              <dt>SLA risk</dt>
              <dd>{Math.round(routePlan.slaRiskScore * 100)}%</dd>
            </div>
          </dl>

          <h4>Stops</h4>
          <ol className="stop-list">
            {routePlan.stops.map((stop) => (
              <li key={stop.id}>
                <strong>
                  {stop.sequence}. {stop.type}
                </strong>
                <span>{stop.organizationName}</span>
                <small>
                  {new Date(stop.windowStart).toLocaleString()} →{' '}
                  {new Date(stop.windowEnd).toLocaleString()}
                </small>
              </li>
            ))}
          </ol>

          <details>
            <summary>Optimizer trace</summary>
            <ul>
              {routePlan.optimizerTrace.map((trace) => (
                <li key={trace}>{trace}</li>
              ))}
            </ul>
          </details>
        </article>
      ) : null}
    </section>
  );
}
