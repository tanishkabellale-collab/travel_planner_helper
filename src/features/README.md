# Feature Modules — Integration Contract

Each feature under `src/features/<slug>/` is an independent domain module.

## Standard Module Layout

```text
src/features/<slug>/
├── index.ts        # Public module barrel + FeatureDefinition metadata
├── types.ts        # Feature-scoped TypeScript contracts
├── components/     # (Added during feature phase) Feature UI components
└── lib/            # (Added during feature phase) Query, mapping, or domain helpers
```

## Integration Rules

1. **Module Independence:** Feature modules must never import directly from another feature module. Shared contracts live in `src/types/`, shared utilities in `src/lib/`, and shared UI primitives in `src/components/ui/`.
2. **Data Provenance:** Every external or crowdsourced record returned by a feature must carry `ProvenanceMetadata` (`verified`, `community-reported`, `simulated`, or `unknown`).
3. **App Router Integration:** Routes live in `src/app/features/<slug>/page.tsx` and API handlers in `src/app/api/features/<slug>/route.ts`, delegating business logic to `src/features/<slug>/`.
4. **Navigation Registration:** Register the module in `src/features/registry.ts`, which feeds `src/lib/navigation.ts`. Keep `status: "planned"` until the feature route exists so no broken links appear in the UI.
5. **Query & State Discipline:** Push spatial/text filtering to PostgreSQL/PostGIS (`LIMIT`, `OFFSET`, indexed `WHERE`) and keep shareable view state in URL search parameters.
