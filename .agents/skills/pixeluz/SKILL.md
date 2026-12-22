---
name: pixeluz
description: >-
  Convenções do editor Pixeluz (pixel art e animação no navegador). Use ao
  editar domínio, comandos, ferramentas, render, armazenamento, PWA ou a UI
  React/shadcn/mosaic deste repositório.
---

# Pixeluz

Editor web original. A referência de comportamento é a documentação pública do Aseprite e do LibreSprite. Não copiar código, assets ou temas desses projetos, e não decompilar o binário do Aseprite. Não instalar o REA para este repositório.

Vocabulário em [GLOSSARY.md](../../../GLOSSARY.md). Desenho e costuras de teste em [docs/tdd.md](../../../docs/tdd.md).

A interface é React + shadcn/ui + Tailwind, tema escuro. No desktop (≥992px) os painéis usam react-mosaic (tools, canvas, preview, colors, layers, timeline — preview/cores/layers empilhados à direita por padrão), com rearranjo livre, menu Painéis e Reset layout. No mobile, Sheets (cores, layers, timeline), barra de ferramentas inferior e as ações do cabeçalho (novo, abrir, salvar, exportar e o resto) num menu hamburger com ícone e texto. O idioma padrão é inglês. Sem escolha salva, o navegador em português usa pt-BR e o em espanhol usa es; os demais ficam em inglês. A escolha salva na interface permanece. Superfícies que mostram a arte do sprite (canvas do editor, prévia, thumbs da timeline, prévia de animação) usam `image-rendering: pixelated` via a classe `.pixel-art`. O fundo ao redor do sprite segue o tema escuro. O xadrez da transparência e a grade ficam claros. Com caneta, a pressão escala o tamanho do pincel; a opacidade permanece a da sessão. Ícones: lucide-react.

## Modelo

Um sprite tem `frames` × `layers`. A interseção é um `cel` com imagem, offset e opacidade. Layers vão de baixo para cima: `layers[0]` é desenhado primeiro. Modos de cor: `rgba`, `indexed` e `grayscale`. A conversão quantiza. No modo indexado, trocar uma cor da paleta remapeia os pixels. O cel de tilemap guarda índices de tile; a camada de referência continua só no editor. O canvas pode ser redimensionado, recortado, autocortado e girado com RotSprite. Slices e texto bitmap fazem parte do mesmo documento.

Mutações do documento passam por `Command` (`execute` / `undo`) e por `History`. A UI não altera pixels, frames, layers ou paleta direto. O tamanho da grade fica no sprite. Cor de frente, fundo, zoom, pan, visibilidade da grade, pincel, tinta, simetria, ladrilho, onion skin, atalhos, idioma e a seleção são estado de vista. O trabalho sujo é gravado no IndexedDB. Em toda visita, no navegador ou instalado, o app procura uma versão nova, avisa e recarrega; antes disso grava o desenho. A paleta inicial é Sweetie 16 (GrafxKid). 1-bit é o preset de preto e branco. DB32 e Endesga 32 entram como paletas com atribuição. A prévia do quadro fica acima das cores. A seleção e a seleção flutuante não entram no PNG nem no JSON. A camada de referência entra no composite do editor e fica de fora do PNG. Cada aba é uma `EditorSession`. O layout mosaic persiste em `localStorage` (`pixeluz.mosaic`).

## Pastas

- `src/domain/` tipos e buffers, sem DOM
- `src/commands/` comandos e histórico
- `src/render/` composite, raster e viewport
- `src/tools/` uma ferramenta por classe; tinta e traço separados do shell
- `src/io/` JSON do projeto, PNG, GIF, sequência PNG, sprite sheet, atlas, vídeo e `.ase`/`.aseprite`
- `src/storage/` IndexedDB
- `src/input/` atalhos
- `src/ui/` i18n, option-groups, dialog, mosaic-layout, preview-draw (helpers puros)
- `src/ui-react/` shell React (App, mosaic, mobile sheets, painéis, diálogos)
- `src/components/ui/` primitivos shadcn
- `src/pwa/` aviso e recarregamento quando há versão nova
- `src/app/` `EditorSession`, `Workspace`, file-actions

O inventário que ainda falta está em [ROADMAP.md](../../../ROADMAP.md). Estender o domínio existente; não criar um segundo modelo de sprite.

## Verificação

`npm test` cobre buffer, pintura com undo e composite. Depois de mudar a UI, rodar o app e exercer a ferramenta alterada.
