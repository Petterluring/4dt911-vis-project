import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom' });
const { default: PropertyComparison, PriceDifference } = await server.ssrLoadModule('/src/components/explorer/PropertyComparison.tsx');
const { default: ParallelCoordinates } = await server.ssrLoadModule('/src/components/explorer/ParallelCoordinates.tsx');
after(() => server.close());

test('comparison plots the hypothetical prediction and describes the price difference', () => {
  const html = renderToStaticMarkup(React.createElement(PropertyComparison, {
    input: { district: 'Bromma', room_type: 'Entire home', accommodates: 2, bedrooms: 1, beds: 1, amenities: [] },
    prediction: { status: 'success', data: { price: 1234 } },
    listings: [], hidden: false, hoveredId: 'hypothetical', onRemove() {}, onHover() {},
  }));
  assert.match(html, /Predicted minus listed price/);
  assert.match(html, /Not applicable/);
  assert.match(html, /Predicted price \(SEK\)/);
  assert.match(html, /class="parallel-value"[^>]*>1\s234<\/text>/);
  assert.match(html, /stroke-dasharray="6 3"/);
});

test('price difference is signed relative to the listing and handles missing and failed data', () => {
  const listing = { price: 1000, district: 'Bromma', room_type: 'Entire home', accommodates: 2, bedrooms: 1, beds: 1 };
  const render = (property, prediction) => renderToStaticMarkup(React.createElement(PriceDifference, { listing: property, prediction }));
  assert.equal(render(listing, { status: 'success', data: 1100 }), '+100 SEK');
  assert.equal(render(listing, { status: 'success', data: 900 }), '-100 SEK');
  assert.equal(render({ ...listing, price: null }, { status: 'success', data: 1100 }), 'Listed price unavailable');
  assert.match(render(listing, undefined), /Calculating/);
  assert.match(render(listing, { status: 'error', error: 'Prediction unavailable' }), /Prediction unavailable/);
});

test('plot shows and identifies a price isolated by a missing prediction', () => {
  const html = renderToStaticMarkup(React.createElement(ParallelCoordinates, {
    axes: [{ label: 'Listed price' }, { label: 'Predicted price' }, { label: 'Guests' }],
    rows: [{ id: '1', label: 'Test listing', values: [700, null, 2] }],
    hoveredId: null, onHover() {},
  }));
  assert.match(html, /Test listing: Listed price 700/);
  assert.match(html, /Test listing: Guests 2/);
});
