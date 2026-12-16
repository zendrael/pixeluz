**Status:** done

## Problem Statement

O painel de cores oferece Sweetie 16, DB32 e Endesga 32. Quem desenha arte de 1 bit precisa de uma paleta só com preto e branco, e hoje isso exige montar as duas cores à mão.

## Solution

O seletor de paletas ganha o preset **1-bit**: duas cores opacas, preto `#000000` e branco `#FFFFFF`, nessa ordem. Trocar para essa paleta passa pelo mesmo `Command` dos outros presets, com desfazer. A paleta inicial continua Sweetie 16.

## User Stories

1. As a pixel artist, I want a 1-bit preset of black and white, so that I can start a two-color sprite without building the palette by hand.
2. As a user of the color panel, I want that preset listed with the other palettes and undoable, so that choosing it stays consistent with DB32 and Endesga 32.
3. As a user opening a new sprite, I want Sweetie 16 to stay the initial palette, so that adding 1-bit does not change the default.

## Implementation Decisions

- Add the preset to `PALETTE_PRESETS` with id `1bit` and the display name `1-bit`.
- Colors are opaque black then opaque white. Transparency stays outside the palette, as in the other presets.
- The preset has no author credit. Black and white are not an attributed artist palette, so NOTICE stays as it is.
- The dropdown reads the preset name instead of a three-way label, so a fourth preset cannot be shown as Endesga 32.

## Testing Decisions

- Costura Paleta: `PALETTE_PRESETS` and `presetIdFor` — the catalog exposes two black-and-white colors, and those colors resolve back to `1bit`.
- Costura Sessão: `EditorSession.loadPalette` with the 1-bit colors replaces the sprite palette and undo restores the previous list.
- Costura Interface: in the browser, the palettes select includes `1-bit`, choosing it shows two swatches, and undo brings Sweetie 16 back.

## Out of Scope

- Changing the default palette.
- A grayscale 1-bit conversion, dither, or a dedicated color mode.
- Game Boy and other multi-shade monochrome palettes.
- Attribution in NOTICE.

## Further Notes

1-bit here means the classic two-color drawing palette, not a 1-bit file format.
