**Status:** done

## Problem Statement

Onion skin composites the whole frame and its controls sit under the timeline overflow menu, so multi-layer in-betweens are hard to see and slow to enable on mobile.

## Solution

`onionCurrentLayerOnly` defaults true. Onion uses `compositeFrame(..., { layerId })` when set. `onionStepAlpha(base, step)` applies falloff. Before/after counts and a 1+1 preset live on the main timeline toolbar; opacity/tint stay in the overflow menu. A toggle switches current-layer vs full-frame onion.

## User Stories

1. As a person drawing a walk on one layer, I want onion ghosts of that layer only.
2. As a person on phone, I want onion before/after without opening the overflow menu.

## Testing Decisions

- Seam Sessão: with two layers painted differently across frames, current-layer onion returns only the active layer’s pixels; falloff halves opacity at step 2.
- Seam: `onionStepAlpha` pure helper.

## Out of Scope

- Cel copy/link, tag bar, frame multi-select.
