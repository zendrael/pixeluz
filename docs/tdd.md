# TDD

Desenho do Pixeluz e as costuras onde um teste observa comportamento. Vocabulário em `GLOSSARY.md`. O loop red-green está na skill `tdd`.

## Forma

Vite, TypeScript strict, React, shadcn/ui, react-mosaic (desktop), Vitest. Sem segundo modelo de sprite.

- `src/domain/` tipos, buffers e regras, sem DOM
- `src/commands/` `Command` e `History`
- `src/render/` composite, raster e viewport
- `src/tools/` uma ferramenta por classe
- `src/io/` projeto, PNG, GIF, sprite sheet, vídeo e `.aseprite`
- `src/storage/` IndexedDB
- `src/input/` atalhos
- `src/ui/` i18n, dialog, mosaic-layout, option-groups, preview-draw
- `src/ui-react/` shell React + painéis
- `src/pwa/` aviso e recarregamento de versão
- `src/app/` `EditorSession` e `Workspace`

O que ficou de fora está em `ROADMAP.md`.

## Invariantes

- Mutação de pixel, quadro, camada ou paleta passa por `Command`.
- A seleção e o resto do estado de vista ficam fora do PNG e do JSON.
- A arte no canvas continua pixelada. A interface é React/shadcn, não um tema de pixel.
- A implementação é original. Não copiar código, assets ou temas do Aseprite ou do LibreSprite, e não decompilar o binário do Aseprite.
- Limites vividos no código: sprite 1–1920, zoom 1–64, paleta 256, camadas 32, pincel 32, history 200.

## Costuras

Teste na interface pública da costura. Um teste novo numa costura que não está aqui pede acordo antes de ser escrito, e esta lista é atualizada no mesmo ciclo.

| Costura | Interface | O teste pega | O teste não pega |
| --- | --- | --- | --- |
| Buffer | `getPixel` / `setPixel` | leitura e escrita de um pixel | composite |
| History | `History` undo/redo | reversão de um `Command`, inclusive RGBA completo no traço empacotado | atalho de teclado |
| Raster | funções de `src/render/raster.ts` e `rasterizeText` | traço gravado no buffer; flood com tolerância e dither Bayer; texto bitmap e TrueType rasterizado | evento de ponteiro e o seletor de fonte |
| Composite | `compositeFrame` / `compositeOnionView` / `compositeRegion` | retângulo recomposto igual ao composite inteiro; ordem das camadas, referência, tile, filtro por `layerId`/`layerIds` e o desenho anterior visível com onion num quadro vazio | PNG exportado |
| Projeto | `serializeProject` / `deserializeProject` | ida e volta do sprite | IndexedDB |
| Arquivo | leitores e escritores em `src/io/` | bytes de PNG, GIF, JPEG, ASE, paleta, a lista `accept` do seletor e a preparação do vídeo (escala, fundo opaco, tamanho par) | diálogo do sistema e o codec |
| Paleta | `parsePaletteFile`, `paletteToHex`, `lospecSlug`, `PALETTE_PRESETS`, `presetIdFor` | `.hex`, `.gpl`, JSON do Lospec e o catálogo de presets | rede |
| Zoom | `zoomFromPinch`, `consumeWheelPinch` | um nível por gesto e a folga no limite | evento `wheel` do browser |
| Caneta | `palmBlocksTouch`, `pointerSamples`, `paintSettings` | toque ignorado com a caneta por perto, amostras do traço, tamanho escalado pela pressão e opacidade da sessão intacta | o hardware da S-Pen |
| Armazenamento | `saveProject`, `loadProject`, `saveRecovery`, `loadRecovery` | ida e volta do JSON no IndexedDB, recuperação de várias abas e do quadro ativo com onion | service worker e cota do navegador |
| Painel | `readMosaicLayout` / `writeMosaicLayout` / `resetMosaicLayout` / `missingPanels` / `optionGroupsFor` / `celGridModel` / `celCellState` / `tagBarModel` / `clampPanelLayout` / `panelSnapTarget` | árvore mosaic válida, painéis ausentes, opções da ferramenta, grade de cels, layout legado | arraste real do mosaic |
| Atalho | `matchShortcut` | acorde para ação, inclusive copiar, recortar, colar, selecionar tudo, desfazer seleção, apagar e trocar frente/fundo | foco do input |
| Ferramenta | `Tool` (`onDown` / `onMove` / `onKey` / `undoStep`) | vértices de polígono/curva e laço poligonal antes do commit; traço longo do lápis igual a uma passada só e composite em cache acompanhando o traço | gesto de ponteiro no viewport |
| Idioma | `preferredLocale` | escolha salva, português e espanhol do navegador, inglês nos demais | `navigator` real |
| Sessão | `EditorSession` | grade, tile, texto, RotSprite, seleção flutuante (lift/move/stamp), morph da máscara, escala/rotação livres, copiar, recortar, colar, apagar e selecionar tudo (inclusive entre abas), camada travada, onion por camada/`onionStepAlpha`, onion do quadro anterior num quadro vazio, onion do quadro anterior com camada ou grupo ativo vazio, copiar cel (`celClipboard`), seleção de faixa de quadros/duração em lote, quadro vazio e quadro duplicado, undo, caches de render (`exportFrame`, `thumbStamp`, `onionLayers`) | layout React |
| Transformação livre | `scaleSelectionNearest` / `rotateSelectionNearest` / `hitTransformHandleAt` | escala nearest, rotação RotSprite do recorte e hit dos handles em coordenadas do canvas | desenho/gesto no viewport |
| Atualização | `beginUpdate` | aviso, gravação e um único recarregamento | service worker e rede |
| Diálogo | `askConfirm` / `askAlert` | resolve true/false e fecha; alerta resolve no OK | tema shadcn no browser |
| Interface | o app no browser | o fluxo que o usuário vê (mosaic desktop, sheets mobile) | lógica já coberta acima |

`npm test` roda as costuras automatizadas. Mudança de UI, layout, rota ou dado renderizado também se confirma no browser, no fluxo afetado.

## Loop

Uma costura, um teste vermelho, o mínimo de código para ficar verde. O refactor fica para a revisão, na skill `code-review`.
