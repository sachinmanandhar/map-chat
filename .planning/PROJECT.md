# Map Chat

## What This Is

A geospatial AI chat application where users interact with pre-loaded raster datasets (elevation, NDVI, land cover) through natural language. Users draw polygons or bounding boxes on an OpenLayers map, ask questions in a chat panel, and the system routes the query through a hybrid intent classifier → spatial analysis engine → LLM reasoning layer to produce natural language answers with map visual feedback.

## Core Value

Users can ask anything about a raster dataset in plain language and get a grounded, spatially-accurate answer — without needing to know what NDVI means or how to read a DEM.

## Requirements

### Validated

(None yet — ship to validate)

### Active

**Frontend**
- [ ] OpenLayers map with pre-loaded raster datasets (DEM, NDVI, land cover)
- [ ] Layer switcher UI to toggle between 2-3 pre-loaded datasets
- [ ] Draw tools: polygon and bounding box selection
- [ ] Chat panel with persistent conversation history
- [ ] Map highlights queried zone after analysis response
- [ ] Layout: map + chat side by side (or responsive equivalent)

**Backend**
- [ ] FastAPI service exposing spatial analysis endpoints
- [ ] Spatial analysis engine: sample_pixel(), zonal_stats(), compare_zones(), get_meta() using rasterio + rasterstats
- [ ] Hybrid intent router: known intents get optimized paths, unknown queries fall through to general LLM reasoning
- [ ] Model-agnostic LLM gateway (swappable: Claude API / Ollama / vLLM)
- [ ] Self-hosted intent classifier (lightweight, fine-tunable)

**ML / Fine-tuning**
- [ ] Fine-tuning pipeline for raster value interpretation (teach model what NDVI=0.7 means, elevation ranges, land cover semantics)
- [ ] Dataset generation tooling for raster interpretation training examples

### Out of Scope

- Real-time collaborative sessions — complexity not warranted at this stage
- User-uploaded rasters — pre-loaded datasets only for v1
- Point-click queries — draw tool is the primary spatial input for v1
- Mobile-native app — web-first
- Timeseries / temporal slider — v2 feature, but architecture should not prevent it

## Context

- Existing frontend skeleton: Vue 3 + TypeScript + OpenLayers (v10) + Pinia + Tailwind CSS + Vite
- No backend yet — frontend-first, backend to be designed in parallel
- The 5 intent types in the diagram (point query, area stats, classify, compare, overview) are a starting set, not a closed list — the hybrid routing approach means new intents can be added without replacing the fallback
- Self-hosted model target: intent classification + raster value interpretation (e.g., a fine-tuned small model that knows NDVI=0.7 → dense vegetation, DEM=5500m → high alpine)
- Reasoning layer intentionally model-agnostic: Claude API for early dev, Ollama/vLLM as self-hosted path matures
- Future expansion: multiple simultaneous layers, timeseries/temporal slider — frontend architecture should not preclude this

## Constraints

- **Stack**: Vue 3 + TypeScript + OpenLayers + Pinia + Tailwind (frontend locked-in)
- **Backend language**: Python (required for rasterio, rasterstats ecosystem)
- **Self-hosted ML**: Intent classifier must be self-hostable and fine-tunable (no locked-in cloud classifier)
- **Model agnosticism**: LLM interface must be swappable without rewriting business logic
- **Early stage**: Scope must stay minimal enough to ship and learn — no premature optimization

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Hybrid intent routing (known paths + open fallback) | Closed intent list limits future queries; open fallback lets the model handle novel questions | — Pending |
| Self-hosted intent classifier (not Claude for routing) | Control, cost, fine-tunability — geospatial queries are domain-specific enough to warrant it | — Pending |
| Model-agnostic LLM gateway | Too early to commit to one provider; project may evolve to fully self-hosted | — Pending |
| Layer switcher in v1 | Pre-loaded datasets need discoverability; switching between DEM/NDVI/land cover is core to multi-dataset reasoning | — Pending |
| Draw tool as primary input (not map click) | Area-based queries (stats, compare) are more valuable than point queries at this stage | — Pending |

---
*Last updated: 2026-03-19 after initialization*
