"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  GENERAL_SETTINGS_TREE_147,
  GENERAL_SETTINGS_TREE_CONTROL_ID,
  filterGeneralSettingsTree,
  type GeneralSettingsTreeBranch,
  type GeneralSettingsTreeNode,
} from "./specs/general-settings-tree";
import styles from "./dialog-engine.module.css";

export interface GeneralSettingsTreeModalProps {
  initialNodeId?: string;
  theme?: "light" | "dark";
  onOpenLinkedDialog?: (dialogId: string, node: GeneralSettingsTreeNode) => void;
  onSelectNode?: (node: GeneralSettingsTreeNode) => void;
  onClose: () => void;
}

interface TreeBranchViewProps {
  branch: GeneralSettingsTreeBranch;
  selectedId: string;
  collapsedIds: ReadonlySet<string>;
  matchedIds: ReadonlySet<string>;
  hasQuery: boolean;
  onToggleCollapse: (nodeId: string) => void;
  onSelect: (node: GeneralSettingsTreeNode) => void;
}

function TreeBranchView({
  branch,
  selectedId,
  collapsedIds,
  matchedIds,
  hasQuery,
  onToggleCollapse,
  onSelect,
}: TreeBranchViewProps): React.ReactElement {
  const { node, children } = branch;
  const hasChildren = children.length > 0;
  const isCollapsed = !hasQuery && collapsedIds.has(node.id);
  const isSelected = node.id === selectedId;
  const isMatched = !hasQuery || matchedIds.has(node.id);

  return (
    <div role="treeitem" aria-expanded={hasChildren ? !isCollapsed : undefined} aria-selected={isSelected}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          paddingLeft: node.depth * 14,
        }}
      >
        {hasChildren ? (
          <button
            type="button"
            className={styles.closeBtn}
            style={{ width: 20, height: 20, fontSize: 10, flex: "0 0 auto" }}
            aria-label={isCollapsed ? `${node.label} dalını aç` : `${node.label} dalını kapat`}
            onClick={() => onToggleCollapse(node.id)}
          >
            {isCollapsed ? "+" : "−"}
          </button>
        ) : (
          <span style={{ width: 20, display: "inline-block", flex: "0 0 auto" }} />
        )}
        <button
          type="button"
          className={`${styles.tabButton} ${isSelected ? styles.tabButtonActive : ""}`}
          style={{
            padding: "5px 8px",
            opacity: isMatched ? 1 : 0.65,
          }}
          onClick={() => onSelect(node)}
        >
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {node.label}
          </span>
          <span className={styles.tabIndex}>{String(node.index).padStart(3, "0")}</span>
        </button>
      </div>

      {hasChildren && !isCollapsed ? (
        <div role="group">
          {children.map((child) => (
            <TreeBranchView
              key={child.node.id}
              branch={child}
              selectedId={selectedId}
              collapsedIds={collapsedIds}
              matchedIds={matchedIds}
              hasQuery={hasQuery}
              onToggleCollapse={onToggleCollapse}
              onSelect={onSelect}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/**
 * ideCAD Genel Ayarlar (#1885) 147 Düğümlü Hiyerarşik Ayar Ağacı Modalı.
 * Sol panel: Türkçe canlı arama + 147 düğümlü ağaç; Sağ panel: seçili düğüm detay & bağlı ayar şeması.
 */
export function GeneralSettingsTreeModal({
  initialNodeId,
  theme,
  onOpenLinkedDialog,
  onSelectNode,
  onClose,
}: GeneralSettingsTreeModalProps): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    initialNodeId ?? GENERAL_SETTINGS_TREE_147[0]!.id,
  );
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(() => new Set<string>());

  const filtered = useMemo(() => filterGeneralSettingsTree(searchQuery), [searchQuery]);

  const selectedNode = useMemo<GeneralSettingsTreeNode>(() => {
    const exact = GENERAL_SETTINGS_TREE_147.find((n) => n.id === selectedNodeId);
    return exact ?? filtered.visibleNodes[0] ?? GENERAL_SETTINGS_TREE_147[0]!;
  }, [selectedNodeId, filtered.visibleNodes]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleToggleCollapse = (nodeId: string): void => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  };

  const handleSelectNode = (node: GeneralSettingsTreeNode): void => {
    setSelectedNodeId(node.id);
    onSelectNode?.(node);
  };

  const childNodes = useMemo(
    () => GENERAL_SETTINGS_TREE_147.filter((n) => n.parentId === selectedNode.id),
    [selectedNode.id],
  );

  return (
    <div
      className={styles.backdrop}
      data-theme={theme}
      role="dialog"
      aria-modal="true"
      aria-label="ideCAD Genel Ayarlar Ağacı (#1885)"
    >
      <div className={`${styles.dialog} ${styles.sizeXl}`}>
        <header className={styles.header}>
          <div className={styles.titleGroup}>
            <h2 className={styles.title}>Genel Ayarlar Ağacı (#{GENERAL_SETTINGS_TREE_CONTROL_ID})</h2>
            <p className={styles.subtitle}>
              {GENERAL_SETTINGS_TREE_147.length} düğüm · Gösterilen: {filtered.visibleNodes.length} ·
              Eşleşen: {filtered.matchedNodeIds.size}
            </p>
          </div>
          <div className={styles.headerMeta}>
            <span className={styles.selectionBadge}>
              #{selectedNode.index} / {GENERAL_SETTINGS_TREE_147.length}
            </span>
            <button
              type="button"
              className={styles.closeBtn}
              aria-label="Genel Ayarlar penceresini kapat"
              onClick={onClose}
            >
              ×
            </button>
          </div>
        </header>

        <div
          className={styles.bodySplit}
          style={{ gridTemplateColumns: "320px minmax(0, 1fr)" }}
        >
          <aside className={styles.tabSidebar} aria-label="Genel Ayarlar Ağacı Sol Panel">
            <div className={styles.fieldCard} style={{ marginBottom: 8 }}>
              <label htmlFor="gs-tree-search" className={styles.fieldLabel}>
                Ayar Düğümü Ara (147 Düğüm)
              </label>
              <input
                id="gs-tree-search"
                type="search"
                className={styles.textInput}
                placeholder="Örn. Kolon, Kuyu Temel, Kalıp Planı..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div role="tree" aria-label="ideCAD Genel Ayarlar Düğümleri">
              {filtered.branches.length === 0 ? (
                <div className={styles.infoBanner}>
                  &ldquo;{searchQuery}&rdquo; aramasıyla eşleşen ayar düğümü bulunamadı.
                </div>
              ) : (
                filtered.branches.map((branch) => (
                  <TreeBranchView
                    key={branch.node.id}
                    branch={branch}
                    selectedId={selectedNode.id}
                    collapsedIds={collapsedIds}
                    matchedIds={filtered.matchedNodeIds}
                    hasQuery={searchQuery.trim().length > 0}
                    onToggleCollapse={handleToggleCollapse}
                    onSelect={handleSelectNode}
                  />
                ))
              )}
            </div>
          </aside>

          <section className={styles.tabContent} aria-label={selectedNode.windowTitle}>
            <div className={styles.fieldGrid}>
              <div className={`${styles.fieldCard} ${styles.fieldFull}`}>
                <h3 className={styles.title}>{selectedNode.label}</h3>
                <p className={styles.subtitle}>{selectedNode.path.join(" › ")}</p>
              </div>

              <div className={`${styles.fieldCard} ${styles.fieldFull}`}>
                <div className={`${styles.infoBanner} ${styles.bannerAccent}`}>
                  <strong>Pencere Başlığı:</strong> {selectedNode.windowTitle}
                </div>
              </div>

              <div className={`${styles.summaryList} ${styles.fieldFull}`}>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryKey}>Düğüm Sırası (#1885)</span>
                  <span className={styles.summaryVal}>
                    {selectedNode.index} / {GENERAL_SETTINGS_TREE_147.length}
                  </span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryKey}>Üst Kategori</span>
                  <span className={styles.summaryVal}>{selectedNode.category}</span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryKey}>ideCAD Kontrol Sayısı</span>
                  <span className={styles.summaryVal}>{selectedNode.controlCount}</span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryKey}>Derinlik Seviyesi</span>
                  <span className={styles.summaryVal}>{selectedNode.depth}</span>
                </div>
              </div>

              {selectedNode.linkedDialogId ? (
                <div className={`${styles.fieldCard} ${styles.fieldFull}`}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={() =>
                      onOpenLinkedDialog?.(selectedNode.linkedDialogId!, selectedNode)
                    }
                  >
                    Bağlı Ayar Diyaloğunu Aç ({selectedNode.linkedDialogId})
                  </button>
                </div>
              ) : null}

              {childNodes.length > 0 ? (
                <div className={`${styles.fieldCard} ${styles.fieldFull}`}>
                  <span className={styles.fieldLabel}>
                    Alt Ayar Sayfaları ({childNodes.length})
                  </span>
                  <div className={styles.optionCards}>
                    {childNodes.map((child) => (
                      <button
                        key={child.id}
                        type="button"
                        className={styles.optionCard}
                        onClick={() => handleSelectNode(child)}
                      >
                        <strong>{child.label}</strong>
                        <span className={styles.fieldHint}>
                          #{child.index} · {child.controlCount} kontrol
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        </div>

        <footer className={styles.footer}>
          <div className={styles.footerLeft}>
            <span className={styles.fieldHint}>
              Kanonik anahtar: {selectedNode.uniqueKey}
            </span>
          </div>
          <div className={styles.footerRight}>
            <button type="button" className={styles.primaryBtn} onClick={onClose}>
              Kapat
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
