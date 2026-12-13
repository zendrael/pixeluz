**Status:** done

## Problem Statement

Duration edits one frame. Reverse/delete ignore a user multi-select. Mobile has no Shift key for ranges.

## Solution

View-state `selectedFrameFrom`/`selectedFrameTo` on the session. Shift+click (desktop) or Select-range toggle then two taps (mobile). Duration applies to every frame in the selection via one undoable command. Reverse uses selection when present. Esc clears. Frame headers highlight the range.

## User Stories

1. As a person timing a hold, I want one duration value applied to several frames.
2. As a person on phone, I want a Select-range toggle instead of Shift.

## Testing Decisions

- Seam Sessão: select frames 0–2, set duration 200, all three update; undo restores.

## Out of Scope

- Drag-reorder frames.
