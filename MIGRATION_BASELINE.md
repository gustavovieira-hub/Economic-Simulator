# MIGRATION_BASELINE

Numerical baseline of the default scenario, extracted directly from the engine in `src/EconomicModel.jsx` at version 0.6.3, immediately before migration to Google AI Studio.

The imported version must reproduce every figure below **exactly**. Any divergence means the migration altered the model and must be investigated before use.

All values are in the base currency (BRL). Currency selection is display-only and never changes stored values.

## How to verify after import

Open the app with untouched defaults, set language to EN and currency to BRL, then compare. Percentages in the interface are rounded for display; the figures below are the unrounded engine values.

## Input parameters

| Parameter | Value |
| --- | ---: |
| `fte` | 40 |
| `hoursPerFte` | 1200 |
| `deliveryAllocation` | 1 |
| `U` | 0.72 |
| `R` | 300 |
| `d` | 0.12 |
| `pFim` | 5400000 |
| `pMeio` | 1800000 |
| `overhead` | 1200000 |
| `shared` | 600000 |
| `m` | 0.15 |
| `uMax` | 0.8 |
| `coverage` | 13500000 |
| `contribFloor` | 200 |
| `mixCeiling` | 420 |
| `extFte` | 0 |
| `extHoursPerFte` | 1500 |
| `extCostPerHour` | 150 |
| `t` | 0.0865 |
| `coverageIsGross` | false |
| `shock` | 0.25 |
| `elasticity` | 0.1 |
| `latency` | 3 |
| `downsideFloor` | 0 |

## Capacity and revenue

| Quantity | Value |
| --- | ---: |
| Managed capacity H | `48000 h` |
| Internal billable hours | `34560 h` |
| External billable hours | `0 h` |
| Total billable hours | `34560 h` |
| Net revenue | `10,368,000.00` |
| Gross revenue | `11,349,753.694581281` |

## Result

| Quantity | Value |
| --- | ---: |
| Contribution | `9,123,840.00` |
| Contribution per billable hour | `264.00` |
| EBITDA | `123,840.00` |
| EBITDA margin | `0.011944444444444445  ·  1.194444%` |
| Gross project margin | `0.3591666666666667  ·  35.916667%` |

## Structure intensity

| Quantity | Value |
| --- | ---: |
| Structure intensity | `0.8680555555555556  ·  86.805556%` |
| Maximum compatible | `0.73  ·  73.000000%` |
| Gap (excess) | `0.1380555555555556  ·  +13.805556 pp` |

## Revenue requirement

| Quantity | Value |
| --- | ---: |
| Required net revenue | `12,328,767.123287672` |
| Required gross billing | `13,496,187.3270801` |
| Required net revenue with resilience | `12,613,636.363636363` |
| Required utilization | `0.8561643835616438  ·  85.616438%` |
| Required realized rate | `356.73515981735164` |
| Supported fixed cost | `7,568,640.00` |
| Available net demand | `13,500,000.00` |

## Resilience

| Quantity | Value |
| --- | ---: |
| Effective committed cost under shock | `8,325,000.00` |
| Downside margin | `-0.19060185185185186  ·  −19.060185%` |

## Feasibility

| Quantity | Value |
| --- | ---: |
| Feasible | `false` |
| Binding constraint | `resil` |
| Feasible region columns | `35` |

### Constraint slacks

| Constraint | Slack |
| --- | ---: |
| `econ` | `-2.7611111111111106` |
| `oper` | `1.6000000000000014` |
| `comm` | `2.32` |
| `deliv` | `3.1999999999999997` |
| `struct` | `2.8571428571428568` |
| `resil` | `-3.812037037037037` |

## Illustrative robust point

| Quantity | Value |
| --- | ---: |
| U | `0.7450000000000002  ·  74.500000%` |
| R | `362.02524405125064` |
| Minimum slack | `0.4103535353535372` |

## Notes

- The default scenario is **not feasible**. The binding constraint is Resilience, and the Economic constraint is also violated. This is the intended illustrative starting position, not an error.
- The feasible region is non-empty (35 columns), so a robust point exists even though the current operating point sits outside the region.
- The robust point is a grid-search result, approximate by construction: the search steps utilization by 0.005 and samples 25 rates per column. It is not a continuous mathematical optimum.
- Floating-point values are recorded at full precision on purpose. Comparison should be exact, not rounded.
- All figures are illustrative model assumptions, not the firm’s actuals.
