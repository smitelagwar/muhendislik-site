"use client";

import React from "react";
import {
  RIBBON_10_TABS,
  type Adr055DisplayMode,
  type RibbonTabIndex,
  type ThemeModeV2,
  type ViewportModeV2,
} from "./hsyncad-v2-store";
import styles from "./hsyncad-v2-shell.module.css";

export interface Ribbon10TabsProps {
  projectName: string;
  activeTabIndex: RibbonTabIndex;
  activeToolId: string;
  viewportMode: ViewportModeV2;
  adr055DisplayMode: Adr055DisplayMode;
  theme: ThemeModeV2;
  canUndo: boolean;
  canRedo: boolean;
  onSelectTab: (index: RibbonTabIndex) => void;
  onExecuteAction: (actionId: string) => void;
  onToggleTheme: () => void;
  onOpenSaveAs: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

export function Ribbon10Tabs({
  projectName,
  activeTabIndex,
  activeToolId,
  viewportMode,
  adr055DisplayMode,
  theme,
  canUndo,
  canRedo,
  onSelectTab,
  onExecuteAction,
  onToggleTheme,
  onOpenSaveAs,
  onUndo,
  onRedo,
}: Ribbon10TabsProps): React.ReactElement {
  const activeTab = RIBBON_10_TABS[activeTabIndex] ?? RIBBON_10_TABS[0]!;

  const isCommandActive = (actionId: string): boolean => {
    if (actionId === activeToolId) return true;
    if (actionId === `viewport:${viewportMode}`) return true;
    if (actionId === `adr055:${adr055DisplayMode}`) return true;
    return false;
  };

  return (
    <header className={styles.ribbonWrap} aria-label="Hsyncad 10 Sekmeli Şerit Menüsü">
      <div className={styles.ribbonTopRow}>
        <div className={styles.brandQuickBar}>
          <span className={styles.brandMark}>
            <span>Hsyncad</span>
            <span className={styles.brandBadge}>V2</span>
          </span>
          <span className={styles.treeSubLabel} title={projectName}>
            {projectName}
          </span>
        </div>

        <nav className={styles.ribbonTabList} role="tablist" aria-label="ideCAD Şerit Sekmeleri">
          {RIBBON_10_TABS.map((tab) => {
            const isActive = tab.index === activeTabIndex;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`${styles.ribbonTabBtn} ${isActive ? styles.ribbonTabBtnActive : ""} ${tab.outOfScope ? styles.ribbonTabOutOfScope : ""}`}
                onClick={() => onSelectTab(tab.index)}
              >
                <span>{tab.label}</span>
                {tab.outOfScope ? <span className={styles.shortcutTag}>Dışı</span> : null}
              </button>
            );
          })}
        </nav>

        <div className={styles.ribbonQuickActions}>
          <button
            type="button"
            className={styles.quickBtn}
            disabled={!canUndo}
            onClick={onUndo}
            title="Geri Al (Ctrl+Z)"
          >
            ↶ Geri Al
          </button>
          <button
            type="button"
            className={styles.quickBtn}
            disabled={!canRedo}
            onClick={onRedo}
            title="Yinele (Ctrl+Y)"
          >
            ↷ Yinele
          </button>
          <button
            type="button"
            className={`${styles.quickBtn} ${styles.quickBtnAccent}`}
            onClick={onOpenSaveAs}
            title="Dış donörsüz .ide10 / .ide11 / .hsyncad Farklı Kaydet"
          >
            Farklı Kaydet (.ide)
          </button>
          <button
            type="button"
            className={styles.quickBtn}
            onClick={onToggleTheme}
            aria-label="Açık ve koyu tema arasında geçiş yap"
            title="Açık / Koyu Modern CAD Teması"
          >
            {theme === "dark" ? "☀ Açık" : "☾ Koyu"}
          </button>
        </div>
      </div>

      <div className={styles.ribbonPanel} role="tabpanel" aria-label={activeTab.label}>
        {activeTab.groups.map((group) => (
          <section key={group.id} className={styles.ribbonGroup} aria-label={group.label}>
            <div className={styles.ribbonGroupItems}>
              {group.items.map((item) => {
                const active = isCommandActive(item.actionId);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={item.disabled}
                    className={`${styles.ribbonCmdBtn} ${active ? styles.ribbonCmdBtnActive : ""}`}
                    title={item.tooltipTr}
                    onClick={() => onExecuteAction(item.actionId)}
                  >
                    <span>{item.label}</span>
                    {item.shortcut || item.badge ? (
                      <span className={styles.cmdShortcutRow}>
                        {item.shortcut ? (
                          <span className={`${styles.shortcutTag} ${styles.mono}`}>
                            {item.shortcut}
                          </span>
                        ) : null}
                        {item.badge ? <span className={styles.cmdBadge}>{item.badge}</span> : null}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            <span className={styles.ribbonGroupLabel}>{group.label}</span>
          </section>
        ))}

        {activeTab.outOfScope && activeTab.outOfScopeNoteTr ? (
          <div className={styles.outOfScopeBanner} role="status">
            <strong>Kapsam Dışı:</strong> {activeTab.outOfScopeNoteTr}
          </div>
        ) : null}
      </div>
    </header>
  );
}
