**Status:** done

## Problem Statement

Copying cels dumps every layer onto the next frame. Linking only ties to the previous cel. Mobile cannot drag to copy.

## Solution

`CopyCelCommand` copies one layer’s cel between frames. Session holds `celClipboard`; Copy arms it, the next cel tap pastes (same layer as destination). Toolbar buttons Copy cel / Link / Unlink stay visible. Long-press (~400ms) on a cel opens the same three actions. Scroll still wins if the pointer moves before the timer fires.

## User Stories

1. As a person on phone, I want Copy then tap another cel to duplicate that layer’s art.
2. As a person linking holds, I want Link/Unlink from the toolbar without hunting in overflow.

## Testing Decisions

- Seam Sessão: paint layer A frame 0; copy to frame 1 same layer; undo restores; other layers untouched.

## Out of Scope

- Alt-drag shortcut, tag bar, multi-frame selection.
