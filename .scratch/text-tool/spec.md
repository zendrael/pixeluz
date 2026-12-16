**Status:** done

## Problem Statement

O Pixeluz já carimba texto com a fonte bitmap 3×5, mas o único caminho é Configurações → Mais ferramentas. Não há ferramenta na barra, atalho, clique para posicionar, prévia nem TrueType. Quem desenha precisa sair do canvas e o texto nasce sempre em (0,0) ou no canto da seleção.

## Solution

A barra ganha a ferramenta Texto (atalho T). Um clique no sprite abre um rascunho; a pessoa digita, vê a prévia no overlay e Enter carimba os pixels. Esc ou trocar de ferramenta descarta. A fonte padrão continua a bitmap; a pessoa pode carregar TTF/OTF e, quando o navegador permitir, escolher uma fonte do sistema. O carimbo é destrutivo e entra no histórico. O diálogo de Configurações usa o mesmo carimbo.

## User Stories

1. As a pixel artist, I want a Text tool on the toolbar with shortcut T, so that I can place text without opening Settings.
2. As a user, I want to click the canvas, type, see a live preview, and press Enter to stamp, so that the text lands where I click.
3. As a user, I want Esc or switching tools to cancel the unstamped draft, so that a mistaken string does not become pixels.
4. As a user, I want Shift+Enter to break a line and dragging to move the unstamped text, so that I can place a short caption.
5. As a user, I want the stamp to use the foreground color, or the background color on the right button, so that text matches the current colors.
6. As a user, I want an active selection to clip the stamp, a locked or hidden layer to refuse it, and undo to remove one stamp, so that text follows the rest of the paint rules.
7. As a user, I want the bitmap font by default and optional TrueType fonts with size and antialias, so that small pixel captions stay sharp and larger labels can use a loaded font.
8. As a user who still uses Settings → Insert text, I want that action to stamp with the same engine, so that the old path does not diverge.

## Implementation Decisions

- Text stays pixels on the cel. The sprite document does not store the string, the font, or a text layer.
- Draft state (string, origin, font, size, antialias, open flag, loaded fonts) is view state on the session and stays out of PNG and JSON.
- Preview uses the existing `session.preview` overlay.
- Typing uses a focused text field so IME, accents and the phone keyboard work. While that field has focus, tool shortcuts do not fire.
- Bitmap size is an integer scale from 1 to 8. TrueType size is in pixels, default antialias off: pixels below the alpha threshold disappear and the rest become the chosen opaque color. Antialias on keeps partial alpha.
- TrueType raster lives in `src/render/`. Domain stays free of DOM. No third-party font is bundled.
- `queryLocalFonts` is used only when the browser exposes it. Otherwise the user loads a `.ttf` or `.otf` file.
- Settings insert text calls the same session stamp. Origin is the selection corner or (0,0) when the stamp is not placed by a click.

## Testing Decisions

- Raster: bitmap `A` at a known origin paints the 3×5 glyph; scale 2 doubles those pixels; TrueType with antialias off yields only opaque pixels of the requested color; antialias on may keep partial alpha. Does not cover the file picker.
- Tool: `TextTool` click opens the draft; typed letters update it; Enter stamps; Esc and `onCancel` clear the preview without a stamp. Does not cover viewport pointer events.
- Session: stamp at a clicked origin, undo, locked layer, hidden layer, selection clip, tilemap. Does not cover React layout.
- Panel: `optionGroupsFor("text")` includes the text group.
- Shortcut: T selects the text tool; a focused text field makes `matchShortcut` return null.
- Interface: in the browser, T, click, type, preview, Enter, pixels; Esc writes nothing; a narrow viewport can focus the field.

## Out of Scope

- Re-editing stamped text, a text layer, or storing the string in JSON or ASE.
- Stroke, shadow, alignment, tracking, hinting, ligatures, bold or italic.
- External bitmap fonts (BDF, BMFont, sprite sheets).
- Bundling a TrueType file.

## Further Notes

Aseprite and Pixelorama use a canvas text tool. LibreSprite uses a dialog and a floating paste. This slice follows the canvas tool.
