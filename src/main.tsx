import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { Workspace, type WorkspaceBoot } from "./app/workspace";
import { EditorSession } from "./app/session";
import type { LoadedProject } from "./io/project-json";
import { loadRecovery, type RecoveryView } from "./storage/db";
import { loadLocale, readLocale, type Locale } from "./ui/i18n";
import { watchForUpdate } from "./pwa/register";
import { App } from "./ui-react/App";

document.documentElement.classList.add("dark");

const rootEl = document.querySelector<HTMLElement>("#app");
if (!rootEl) throw new Error("Elemento #app ausente");

const reactRoot = createRoot(rootEl);

let current: Workspace | null = null;

function sessionFromProject(project: LoadedProject, view?: RecoveryView): EditorSession {
  const session = new EditorSession(project.sprite);
  session.foreground = { ...project.foreground };
  session.background = { ...project.background };
  if (view) {
    session.setActiveFrame(view.frameIndex);
    if (project.sprite.layers.some((layer) => layer.id === view.layerId)) {
      session.setActiveLayer(view.layerId);
    }
    session.setOnion(view.onionBefore, view.onionAfter);
    session.setOnionCurrentLayerOnly(view.onionCurrentLayerOnly);
  }
  session.dirty = false;
  return session;
}

function mount(boot?: WorkspaceBoot): void {
  current?.dispose();
  current = new Workspace(boot);
  reactRoot.render(
    <StrictMode>
      <App
        workspace={current}
        onLocaleChange={(locale: Locale, reopen) => {
          void loadLocale(locale).then(() => {
            const taken = current?.handoff();
            const next: WorkspaceBoot = {};
            if (taken) {
              next.sessions = taken.sessions;
              next.activeIndex = taken.activeIndex;
              next.toolId = taken.toolId;
            }
            if (reopen) next.reopen = reopen;
            mount(next);
          });
        }}
      />
    </StrictMode>,
  );
}

watchForUpdate(() => current?.persistForUpdate() ?? Promise.resolve());
void Promise.all([loadRecovery().catch(() => null), loadLocale(readLocale())])
  .then(([recovered]) => {
    if (!recovered) {
      mount();
      return;
    }
    mount({
      sessions: recovered.projects.map((project, index) => sessionFromProject(project, recovered.views?.[index])),
      activeIndex: recovered.activeIndex,
      recovered: true,
    });
  })
  .catch(() => mount());
