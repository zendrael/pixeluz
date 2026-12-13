**Status:** done

## Problem Statement

A grade layers × frames já existe, mas cada célula desenha o composite do quadro inteiro. Linhas diferentes mostram a mesma thumb; cels vazios e ligados não se distinguem.

## Solution

`compositeFrame` aceita `layerId` e rasteriza só aquele cel. `celCellState` reporta empty/linked. `renderFrames` / `drawThumb` usam a thumb por camada, marcador vazio e badge de link.

## User Stories

1. As a person animating on two layers, I want each grid cell to show that layer’s pixels, so I can tell which cel I am editing.
2. As a person with empty and linked cels, I want empty cells and linked badges visible on the grid.

## Implementation Decisions

- Costura Composite: `layerId` on `CompositeOptions`.
- Costura Painel: `celCellState(doc, layerId, frameId)` → `{ empty, linked }`.
- Empty = missing cel, fully transparent image, or tilemap with no non-zero tiles.
- Linked = `cel.linkId` present.

## Testing Decisions

- Composite: two layers with different pixels; single-layer composite returns only that layer’s color.
- Painel/domain: empty and linked flags.

## Out of Scope

- Drag-copy, onion changes, tag bar.
