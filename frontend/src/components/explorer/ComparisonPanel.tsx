import { useCallback, useMemo, useState } from 'react';
import { DISTRICTS } from '../../interfaces/explorer';
import type { District, DistrictPrices, DistrictTooltip, ListingLocation, PriceMode, Resource } from '../../interfaces/explorer';
import { formatNumber, priceKeys } from '../../utils/explorer';
import { LISTING_CHART_AXES } from '../../utils/listing';
import type { ListingChartAxis, listingsForPriceChart } from '../../utils/listing';
import Scatterplot from './Scatterplot';

export type PriceChartView = 'districts' | 'listings';
export type ListingChartScope = 'map' | 'all';
type ListingPriceValues = Readonly<ReturnType<typeof listingsForPriceChart>>;
interface ListingChart {
  view: PriceChartView; onView: (view: PriceChartView) => void;
  scope: ListingChartScope; onScope: (scope: ListingChartScope) => void;
  axes: readonly [ListingChartAxis, ListingChartAxis];
  onAxis: (index: 0 | 1, axis: ListingChartAxis) => void;
  values: readonly [ListingPriceValues, ListingPriceValues];
  emptyMessage: string;
  colorOf: (listing: ListingLocation) => string;
  selectedId: string | null; hoveredId: string | null;
  onHover: (id: string | null) => void; onSelect: (listing: ListingLocation) => void;
}
interface Props {
  tooltips: Resource<DistrictTooltip[]>; prices: Resource<DistrictPrices[]>; mode: PriceMode; onMode: (mode: PriceMode) => void;
  selectedDistrict: District | null; hoveredDistrict: District | null;
  onHover: (district: District | null) => void; onSelect: (district: District) => void;
  listingChart?: ListingChart;
}
export default function ComparisonPanel({ tooltips, prices, mode, onMode, selectedDistrict, hoveredDistrict, onHover, onSelect, listingChart }: Props) {
  const [colorByPrice, setColorByPrice] = useState(false);
  const points = useMemo(() => {
    const [housing, airbnb] = priceKeys(mode);
    return {
      attractions: tooltips.data?.flatMap(row => row.tourist_attractions == null || row.airbnb_listing_count == null ? [] : [{ id: row.district, label: row.district, x: row.tourist_attractions, y: row.airbnb_listing_count }]) ?? [],
      prices: prices.data?.flatMap(row => row[housing] == null || row[airbnb] == null ? [] : [{ id: row.district, label: row.district, x: row[housing], y: row[airbnb] }]) ?? [],
    };
  }, [tooltips.data, prices.data, mode]);
  const colorOf = listingChart?.colorOf;
  const listingValues = listingChart?.values;
  const listingPoints = useMemo(() => (listingValues ?? []).map(values => values.map(({ listing, x, price }) => ({
    id: listing.id, label: listing.name ?? `Listing #${listing.id}`, x, y: price, listing, color: colorOf?.(listing),
  })).sort((a, b) => a.x - b.x || a.y - b.y)), [listingValues, colorOf]);
  const listingsById = useMemo(() => new Map(listingPoints.flatMap(points =>
    points.map(point => [point.id, point.listing] as const))), [listingPoints]);
  const selectListing = listingChart?.onSelect;
  const selectPoint = useCallback((id: string) => {
    const listing = listingsById.get(id);
    if (listing) selectListing?.(listing);
  }, [listingsById, selectListing]);

  const shared = { kind: 'district' as const, total: DISTRICTS.length, selectedId: selectedDistrict, hoveredId: hoveredDistrict, onHover, onSelect };
  const priceModeControl = <fieldset className="segmented"><legend className="sr-only">Housing and Airbnb price aggregation</legend>
    {(['average', 'median'] as const).map(value => <button key={value} type="button" aria-pressed={mode === value} onClick={() => onMode(value)}>{value === 'average' ? 'Average' : 'Median'}</button>)}
  </fieldset>;
  const priceViewControl = listingChart && <div className="segmented" role="group" aria-label="Price chart data">
    <button type="button" aria-pressed={listingChart.view === 'districts'} onClick={() => listingChart.onView('districts')}>Districts</button>
    <button type="button" aria-pressed={listingChart.view === 'listings'} onClick={() => listingChart.onView('listings')}>Listings</button>
  </div>;
  return <section className="comparison-panel panel" id="district-comparison" aria-labelledby="comparison-title">
    <h2 className="sr-only" id="comparison-title">Market comparison</h2>
    {listingChart?.view === 'listings' && <div className="listing-charts-toolbar price-chart-controls">
      <select aria-label="Listing chart scope" value={listingChart.scope} onChange={event => listingChart.onScope(event.target.value as ListingChartScope)}>
        <option value="map">Map view</option><option value="all">All filtered</option>
      </select>
      <label className="chart-color-toggle"><input type="checkbox" checked={colorByPrice} onChange={event => setColorByPrice(event.target.checked)} /> Colour by price</label>
      {priceViewControl}
    </div>}
    <div className="comparison-grid">
      {listingChart?.view === 'listings' ? ([0, 1] as const).map(index => {
        const axis = listingChart.axes[index];
        const chartPoints = listingPoints[index];
        const id = index === 0 ? 'listing-prices-left' : 'listing-prices';
        const beeswarm = axis === 'accommodates' || axis === 'beds' || axis === 'bedrooms';
        return <Scatterplot key={id} id={id} kind="listing" title="Listing prices"
          subtitle="Each point represents one Airbnb listing." points={chartPoints} colorByPrice={colorByPrice} emptyMessage={listingChart.emptyMessage}
          xLabel={LISTING_CHART_AXES[axis]} integerX={axis !== 'review_scores_rating'} xFromZero beeswarm={beeswarm}
          yLabel="Nightly rate (SEK/night)" hoveredId={listingChart.hoveredId} selectedId={listingChart.selectedId}
          onHover={listingChart.onHover} onSelect={selectPoint} headerControls={<div className="price-chart-controls">
            <span className="chart-status">{formatNumber(chartPoints.length)} listings</span>
            <select aria-label={index === 0 ? 'Left listing chart X-axis' : 'Right listing chart X-axis'} value={axis}
              onChange={event => listingChart.onAxis(index, event.target.value as ListingChartAxis)}>
              {Object.entries(LISTING_CHART_AXES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>} />;
      }) : <>
        <Scatterplot id="attractions" title="Tourist attractions & Airbnb supply" subtitle="Each point represents one district." points={points.attractions}
          xLabel="Tourist attractions" yLabel="Airbnb listings" xFromZero yFromZero integerX {...shared}
          emptyMessage={tooltips.status === 'loading' ? 'Loading district comparisons.' : tooltips.error} />
        <Scatterplot id="prices" title="Housing & Airbnb rates" subtitle={`${mode === 'average' ? 'Average' : 'Median'} property valuation and nightly rates by district.`} points={points.prices}
          xLabel="Housing valuation" yLabel="Nightly rate (SEK / night)" {...shared}
          emptyMessage={prices.status === 'loading' ? 'Loading district comparisons.' : prices.error}
          headerControls={<div className="price-chart-controls">{priceModeControl}{priceViewControl}</div>} />
      </>}
    </div>
  </section>;
}
