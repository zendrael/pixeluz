**Status:** done

## Problem Statement

O balde só preenche com uma cor sólida. Quem faz pixel art espera um preenchimento dither FG/BG com matriz Bayer, como no gradiente.

## Solution

Modo de preenchimento do balde: `solid` (padrão) ou `dither`. Em dither, a região do flood recebe FG ou BG conforme `bayerValue` (limiar 50%), reusando `session.bayer` (2/4/8). Clique direito troca FG/BG no padrão. A barra de opções mostra o modo; Bayer aparece com o balde em dither (e continua no gradiente).

## User Stories

1. As a person filling a flat area with a dither pattern, I want Bayer FG/BG fill from the bucket.
2. As a person who wants a solid fill, I want solid to remain the default.

## Testing Decisions

- Seam Raster: `floodFillDither` paints FG/BG by Bayer on a contiguous region; leaves outside untouched.
- Seam Painel: `optionGroupsFor("bucket")` includes fill mode and bayer when dither is active — or always show fill + bayer for bucket simplicity.

## Implementation Decisions

- Show groups `bucket-fill` and `bayer` for bucket always (bayer ignored when solid) so the UI stays simple on mobile.
- View state only; no document field.

## Out of Scope

- Custom bitmaps, ordered dither beyond Bayer, contiguous-off global replace.
