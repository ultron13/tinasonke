import { FormEvent, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { useAppState } from '@/state/app-state';
import type { MatchRecommendation } from '@/types/api';

export function MatchingPage() {
  const { api, setNotice } = useAppState();
  const [demandId, setDemandId] = useState('');
  const [recommendations, setRecommendations] = useState<MatchRecommendation[] | null>(null);
  const [selectedListingIds, setSelectedListingIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [creatingBatch, setCreatingBatch] = useState(false);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedDemandId = demandId.trim();

    if (!trimmedDemandId) {
      setError('Enter a demand ID.');
      return;
    }

    setError(null);
    setLoadingRecommendations(true);
    setSelectedListingIds([]);

    try {
      const result = await api.getMatchingRecommendations(trimmedDemandId);
      setRecommendations(result.recommendations);
    } catch (requestError) {
      setRecommendations(null);
      setError(requestError instanceof Error ? requestError.message : 'Unable to load matches.');
    } finally {
      setLoadingRecommendations(false);
    }
  }

  function toggleListing(listingId: string) {
    setSelectedListingIds((current) =>
      current.includes(listingId)
        ? current.filter((id) => id !== listingId)
        : [...current, listingId]
    );
  }

  async function createBatch() {
    if (!demandId.trim() || selectedListingIds.length === 0) {
      setError('Select at least one listing to create an aggregation batch.');
      return;
    }

    setCreatingBatch(true);
    setError(null);

    try {
      const batch = await api.createAggregationBatch({
        demandId: demandId.trim(),
        selectedListingIds
      });
      setNotice({
        kind: 'success',
        message: `Aggregation batch ${batch.batchId} created for ${batch.totalQuantityKg} kg.`
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to create batch.');
    } finally {
      setCreatingBatch(false);
    }
  }

  return (
    <section aria-labelledby="matching-title">
      <div className="page-header">
        <div>
          <p className="eyebrow">Matching & aggregation</p>
          <h2 id="matching-title">Ranked recommendations</h2>
        </div>
      </div>

      <form className="toolbar-form" onSubmit={handleSearch}>
        <label htmlFor="demand-id">Demand ID</label>
        <input
          id="demand-id"
          value={demandId}
          onChange={(event) => setDemandId(event.target.value)}
          placeholder="e.g. demand_01H..."
          required
        />
        <button type="submit" className="button button-primary" disabled={loadingRecommendations}>
          {loadingRecommendations ? 'Scoring…' : 'Get recommendations'}
        </button>
      </form>

      {loadingRecommendations ? <LoadingState label="Scoring supply listings" /> : null}
      {error ? <ErrorState message={error} /> : null}

      {!loadingRecommendations && recommendations?.length === 0 ? (
        <EmptyState
          title="No eligible listings"
          message="No active listings passed hard filters for this demand line."
        />
      ) : null}

      {recommendations && recommendations.length > 0 ? (
        <>
          <div className="table-actions">
            <p>{recommendations.length} recommendations ranked by explainable score.</p>
            <button
              type="button"
              className="button button-primary"
              onClick={() => void createBatch()}
              disabled={creatingBatch || selectedListingIds.length === 0}
            >
              {creatingBatch ? 'Creating batch…' : 'Create aggregation batch'}
            </button>
          </div>

          <div className="card-list">
            {recommendations.map((recommendation) => (
              <article className="recommendation-card" key={recommendation.id}>
                <div className="recommendation-header">
                  <label>
                    <input
                      type="checkbox"
                      checked={selectedListingIds.includes(recommendation.listingId)}
                      onChange={() => toggleListing(recommendation.listingId)}
                    />
                    Select listing
                  </label>
                  <strong>{Math.round(recommendation.score * 100)}%</strong>
                </div>

                <h3>{recommendation.productName}</h3>
                <p>
                  {recommendation.supplierName} · Grade {recommendation.grade} ·{' '}
                  {recommendation.recommendedQuantityKg} kg recommended
                </p>

                <dl className="details-grid">
                  <div>
                    <dt>Delivered price</dt>
                    <dd>R {recommendation.expectedDeliveredPricePerKg.toFixed(2)} / kg</dd>
                  </div>
                  <div>
                    <dt>Gross margin</dt>
                    <dd>R {recommendation.expectedGrossMarginPerKg.toFixed(2)} / kg</dd>
                  </div>
                  <div>
                    <dt>Spoilage probability</dt>
                    <dd>{Math.round(recommendation.spoilageProbability * 100)}%</dd>
                  </div>
                  <div>
                    <dt>Cold-chain risk</dt>
                    <dd>{Math.round(recommendation.coldChainRiskScore * 100)}%</dd>
                  </div>
                </dl>

                <details>
                  <summary>Explain score</summary>
                  <ul>
                    {recommendation.explanation.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </details>
              </article>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
