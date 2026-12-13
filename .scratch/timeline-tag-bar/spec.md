**Status:** done

## Problem Statement

Tags are only form rows. Creating a tag is a single frame. Loops are hard to see while scrubbing the grid on phone or desktop.

## Solution

Colored tag range bars sit above the frame labels in the cel grid. Tap a bar to jump (`use-tag`). Each tag form gains “Set to selection” when a frame range is selected. New tags use the selected range when present. Desktop can drag bar ends; mobile relies on selection + Set.

## User Stories

1. As a person with a walk tag, I want a colored bar over those frames so I see the loop at a glance.
2. As a person on phone, I want to select frames then Set tag to that range.

## Testing Decisions

- Seam Painel: `tagBarModel(doc)` returns id/from/to/colorIndex for each tag.
- Seam Sessão: `addTag` uses selected frame range when set.

## Out of Scope

- GIF/sheet tag export, drag-reorder frames.
