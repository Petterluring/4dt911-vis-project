/**
 * Standardized pricing terminology labels used throughout the application.
 * These labels ensure consistent naming across all pricing-related UI elements,
 * clearly distinguishing between:
 * - Housing acquisition prices (property market valuation)
 * - Airbnb nightly rental rates (short-term rental revenue)
 */

export const PRICING_LABELS = {
  // Housing/Real Estate Metrics
  HOUSING_VALUATION: 'Housing valuation (per m²)',
  HOUSING_VALUATION_UNIT: 'SEK',

  // Airbnb Nightly Rate Metrics
  AIRBNB_MEDIAN_NIGHTLY_RATE: 'Median Airbnb nightly rate',
  AIRBNB_AVERAGE_NIGHTLY_RATE: 'Average Airbnb nightly rate',
  NIGHTLY_RATE_UNIT: 'SEK/night',

  // Listing Price Display
  LISTING_NIGHTLY_RATE: 'Nightly rate',
  LISTING_NIGHTLY_RATE_UNIT: 'SEK / night',

  // Price Comparison & Positioning
  COMPARABLE_NIGHTLY_RATES: 'Comparable nightly rates',
  COMPARABLE_NIGHTLY_RATES_UNIT: 'SEK/night',
  MEDIAN_COMPARABLE_NIGHTLY_RATE: 'Median comparable nightly rate',
  PREDICTED_NIGHTLY_RATE: 'Predicted nightly rate',

  // Cluster Analysis
  NIGHTLY_RATE_DISTRIBUTIONS: 'Nightly rate distributions (per night)',
  NIGHTLY_RATE_DISTRIBUTION_UNIT: 'SEK/night',
  MODEL_CONTRIBUTIONS_UNIT: 'SEK/night',
  MODEL_BASELINE: 'Model baseline',

  // General Rate Terms
  MEDIAN_NIGHTLY_RATE: 'Median nightly rate',
  AVERAGE_NIGHTLY_RATE: 'Average nightly rate',
} as const;

/**
 * Description text for pricing metrics to help users understand the difference
 * between housing acquisition prices and nightly rental rates.
 */
export const PRICING_DESCRIPTIONS = {
  HOUSING_VALUATION: 'Market value of residential properties per square meter. This represents the cost to purchase property, not the rental rate.',
  AIRBNB_NIGHTLY_RATE: 'Typical nightly rental rate guests pay for Airbnb listings. This represents short-term rental revenue, not property purchase price.',
  COMPARABLE_RATES: 'Nightly rates charged by similar properties for short-term rentals.',
  PREDICTED_RATE: 'Estimated nightly rental rate for a property with the specified characteristics.',
} as const;
