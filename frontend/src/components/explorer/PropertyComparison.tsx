import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchListingAmenities, fetchPrediction } from '../../api/positioning';
import type { PropertyInput } from '../../api/positioning';
import type { ListingLocation, Resource } from '../../interfaces/explorer';
import { MAX_COMPARABLE_LISTINGS } from '../../utils/listing';
import ParallelCoordinates from './ParallelCoordinates';
import type { ParallelRow } from './ParallelCoordinates';

const signedPrice = new Intl.NumberFormat('en-SE', { maximumFractionDigits: 0, signDisplay: 'exceptZero' });

export function PriceDifference({ listing, prediction }: { listing: ListingLocation; prediction: Resource<number> | undefined }) {
  const { district, room_type, accommodates, bedrooms, beds } = listing;
  if (district == null || !room_type || accommodates == null || accommodates <= 0 || bedrooms == null || bedrooms < 0 || beds == null || beds < 0) return <>Missing property data</>;
  if (!prediction || prediction.status === 'loading') return <span role="status">Calculating…</span>;
  if (prediction.status === 'error') return <>{prediction.error}</>;
  if (listing.price == null) return <>Listed price unavailable</>;
  const difference = Math.round(prediction.data) - Math.round(listing.price);
  return <>{signedPrice.format(difference)} SEK</>;
}

const attributes = [['district', 'District'], ['room_type', 'Room type']] as const;

function useComparablePredictions(listings: ListingLocation[]) {
  const [results, setResults] = useState<Record<string, Resource<number>>>({});
  const settled = useRef(new Set<string>());
  useEffect(() => {
    const request = new AbortController();
    for (const { id, district, room_type, accommodates, bedrooms, beds } of listings) {
      if (settled.current.has(id) || district == null || !room_type || accommodates == null || accommodates <= 0 || bedrooms == null || bedrooms < 0 || beds == null || beds < 0) continue;
      const settle = (result: Resource<number>) => {
        if (request.signal.aborted) return;
        settled.current.add(id);
        setResults(current => ({ ...current, [id]: result }));
      };
      void fetchListingAmenities(id, request.signal)
        .then(amenities => fetchPrediction({ district, room_type, accommodates, bedrooms, beds, amenities }, request.signal))
        .then(result => settle({ status: 'success', data: result.price }))
        .catch(() => settle({ status: 'error', error: 'Prediction unavailable' }));
    }
    return () => request.abort();
  }, [listings]);
  return results;
}

const AXES = [
  { label: 'Listed nightly price (SEK)' }, { label: 'Predicted price (SEK)' },
  { label: 'Guests', integer: true }, { label: 'Bedrooms', integer: true }, { label: 'Beds', integer: true },
];
const HYPOTHETICAL_ID = 'hypothetical';

export default function PropertyComparison({ input, prediction, listings, onRemove, hidden, hoveredId, onHover }: {
  input: PropertyInput | null;
  prediction: Resource<{ price: number }> | null;
  listings: ListingLocation[];
  onRemove: (listing: ListingLocation) => void;
  hidden: boolean;
  hoveredId: string | null;
  onHover: (id: string | null) => void;
}) {
  const baseline = prediction?.data?.price ?? null;
  const predictions = useComparablePredictions(listings);
  const hoverProps = (id: string) => ({ onMouseEnter: () => onHover(id), onMouseLeave: () => onHover(null) });
  const hoverClass = (id: string, ...others: (string | false | undefined)[]) =>
    [...others, hoveredId === id && 'property-comparison__hovered'].filter(Boolean).join(' ') || undefined;
  const rows = useMemo<ParallelRow[]>(() => input ? [
    { id: HYPOTHETICAL_ID, label: 'Hypothetical listing', hypothetical: true, values: [null, baseline, input.accommodates, input.bedrooms, input.beds] },
    ...listings.map(listing => ({
      id: listing.id, label: listing.name ?? 'Listing #' + listing.id,
      values: [listing.price, predictions[listing.id]?.data ?? null, listing.accommodates, listing.bedrooms, listing.beds],
    })),
  ] : [], [input, baseline, listings, predictions]);
  return <section className="property-comparison panel" aria-labelledby="property-comparison-title" hidden={hidden}>
    <header>
      <h2 id="property-comparison-title">Property comparison</h2>
      <p>{!input ? 'Calculate a hypothetical property to find comparable Airbnbs.'
          : listings.length === MAX_COMPARABLE_LISTINGS ? `${listings.length} of ${MAX_COMPARABLE_LISTINGS} selected. Remove a listing to compare another.`
          : `Select up to ${MAX_COMPARABLE_LISTINGS} comparables from the map or the results list.`}</p>
    </header>
    {input && <table aria-label="Property comparison table">
        <thead><tr>
          <th scope="col">Property</th><th scope="col" className={hoverClass(HYPOTHETICAL_ID)} {...hoverProps(HYPOTHETICAL_ID)}>Hypothetical listing</th>
          {listings.map(listing => <th key={listing.id} scope="col" className={hoverClass(listing.id)} {...hoverProps(listing.id)}>
            <span className="property-comparison__name" title={listing.name ?? 'Listing #' + listing.id}>{listing.name ?? 'Listing #' + listing.id}</span>
            <button className="text-button" type="button" onClick={() => onRemove(listing)}
              aria-label={'Remove ' + (listing.name ?? 'listing #' + listing.id)}>Remove</button>
          </th>)}
        </tr></thead>
        <tbody>
          <tr className="property-comparison__price">
            <th scope="row">Predicted minus listed price</th>
            <td className={hoverClass(HYPOTHETICAL_ID)} {...hoverProps(HYPOTHETICAL_ID)}>Not applicable</td>
            {listings.map(listing => <td key={listing.id} className={hoverClass(listing.id)} {...hoverProps(listing.id)}><PriceDifference listing={listing} prediction={predictions[listing.id]} /></td>)}
          </tr>
          {attributes.map(([key, label]) => <tr key={key}>
            <th scope="row">{label}</th><td className={hoverClass(HYPOTHETICAL_ID)} {...hoverProps(HYPOTHETICAL_ID)}>{input[key]}</td>
            {listings.map(listing => <td key={listing.id} {...hoverProps(listing.id)}
              className={hoverClass(listing.id, listing[key] != null && listing[key] !== input[key] && 'property-comparison__difference')}>
              {listing[key] ?? 'Unavailable'}
            </td>)}
          </tr>)}
        </tbody>
    </table>}
    {input && <ParallelCoordinates axes={AXES} rows={rows} hoveredId={hoveredId} onHover={onHover} />}
    {input && prediction?.status === 'loading' && <p role="status">Calculating hypothetical prediction…</p>}
    {input && prediction?.status === 'error' && <p role="alert">Hypothetical prediction: {prediction.error}</p>}
  </section>;
}
