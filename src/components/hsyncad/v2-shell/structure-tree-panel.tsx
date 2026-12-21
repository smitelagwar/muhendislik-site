"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { HsyncadDocumentV2 } from "../../../lib/hsyncad/document-v2";
import type {
  GeometryCheckReport,
  QaV2AuditReport,
} from "../../../lib/hsyncad/qa-and-takeoff";
import {
  buildStructureTree,
  type StructureTreeNodeV2,
} from "./hsyncad-v2-store";
import styles from "./hsyncad-v2-shell.module.css";

export interface StructureTreePanelProps {
  document: HsyncadDocumentV2;
  activeFloorId: string;
  selectedEntityIds: readonly string[];
  searchQuery: string;
  expandedIds: readonly string[];
  gkReport?: GeometryCheckReport | null;
  qaReport?: QaV2AuditReport | null;
  onSearchChange: (query: string) => void;
  onToggleExpand: (nodeId: string) => void;
  onSelectFloor: (floorId: string) => void;
  onSelectEntity: (entityId: string, additive: boolean) => void;
  onOpenProperties: (node: StructureTreeNodeV2) => void;
  onHoverEntity: (entityId: string | null) => void;
}

interface ContextMenuState {
  readonly x: number;
  readonly y: number;
  readonly node: StructureTreeNodeV2;
}

export function StructureTreePanel({
  document,
  activeFloorId,
  selectedEntityIds,
  searchQuery,
  expandedIds,
  gkReport,
  qaReport,
  onSearchChange,
  onToggleExpand,
  onSelectFloor,
  onSelectEntity,
  onOpenProperties,
  onHoverEntity,
}: StructureTreePanelProps): React.ReactElement {
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

  const treeNodes = useMemo(
    () => buildStructureTree(document, activeFloorId, searchQuery, gkReport, qaReport),
    [document, activeFloorId, searchQuery, gkReport, qaReport],
  );

  const expandedSet = useMemo(() => new Set(expandedIds), [expandedIds]);
  const selectedSet = useMemo(() => new Set(selectedEntityIds), [selectedEntityIds]);
  const hasSearch = searchQuery.trim().length > 0;

  useEffect(() => {
    if (!contextMenu) return;
    const close = (): void => setContextMenu(null);
    window.addEventListener("click", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", close);
    };
  }, [contextMenu]);

  const badgeClassForTone = (tone: StructureTreeNodeV2["badgeTone"]): string => {
    switch (tone) {
      case "pass":
        return `${styles.treeBadge} ${styles.treeBadgePass}`;
      case "warn":
        return `${styles.treeBadge} ${styles.treeBadgeWarn}`;
      case "fail":
        return `${styles.treeBadge} ${styles.treeBadgeFail}`;
      default:
        return styles.treeBadge ?? "";
    }
  };

  const renderNode = (node: StructureTreeNodeV2, depth: number): React.ReactNode => {
    const hasChildren = node.children.length > 0;
    const isExpanded = hasSearch || expandedSet.has(node.id);
    const isSelected =
      (node.entityId !== undefined && selectedSet.has(node.entityId)) ||
      (node.kind === "floor" && node.floorId === activeFloorId);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>): void => {
      if (node.kind === "floor" && node.floorId) {
        onSelectFloor(node.floorId);
        return;
      }
      if (node.entityId) {
        if (node.floorId && node.floorId !== activeFloorId) {
          onSelectFloor(node.floorId);
        }
        onSelectEntity(node.entityId, event.shiftKey || event.ctrlKey || event.metaKey);
        return;
      }
      if (hasChildren) {
        onToggleExpand(node.id);
      }
    };

    const handleDoubleClick = (): void => {
      if (node.entityId || node.dialogId) {
        onOpenProperties(node);
      } else if (hasChildren) {
        onToggleExpand(node.id);
      }
    };

    const handleContextMenu = (event: React.MouseEvent<HTMLButtonElement>): void => {
      event.preventDefault();
      if (node.entityId) {
        onSelectEntity(node.entityId, false);
      }
      setContextMenu({ x: event.clientX, y: event.clientY, node });
    };

    return (
      <div key={node.id} role="treeitem" aria-expanded={hasChildren ? isExpanded : undefined} aria-selected={isSelected}>
        <button
          type="button"
          className={`${styles.treeRow} ${isSelected ? styles.treeRowSelected : ""}`}
          style={{ paddingLeft: 6 + depth * 14 }}
          onClick={handleClick}
          onDoubleClick={handleDoubleClick}
          onContextMenu={handleContextMenu}
          onMouseEnter={() => {
            if (node.entityId) onHoverEntity(node.entityId);
          }}
          onMouseLeave={() => onHoverEntity(null)}
        >
          <span
            className={styles.treeChevron}
            onClick={(e) => {
              if (hasChildren) {
                e.stopPropagation();
                onToggleExpand(node.id);
              }
            }}
          >
            {hasChildren ? (isExpanded ? "▾" : "▸") : "•"}
          </span>

          <span className={styles.treeLabelCol}>
            <span className={styles.treeMainLabel}>{node.label}</span>
            {node.secondaryText ? (
              <span className={styles.treeSubLabel}>{node.secondaryText}</span>
            ) : null}
          </span>

          {node.badgeCount !== undefined ? (
            <span className={badgeClassForTone(node.badgeTone)}>{node.badgeCount}</span>
          ) : null}
        </button>

        {hasChildren && isExpanded ? (
          <div role="group">{node.children.map((child) => renderNode(child, depth + 1))}</div>
        ) : null}
      </div>
    );
  };

  return (
    <aside className={styles.treePanel} aria-label="Yapı Ağacı">
      <div className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>Yapı Ağacı</h2>
        <span className={`${styles.treeBadge} ${styles.mono}`}>
          {selectedEntityIds.length > 0 ? `${selectedEntityIds.length} seçili` : `${document.graph.floors.length} kat`}
        </span>
      </div>

      <div className={styles.treeSearchWrap}>
        <input
          type="search"
          className={styles.treeSearchInput}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Eleman, kat, kesit veya hata ara..."
          aria-label="Yapı Ağacında ara"
        />
      </div>

      <div
        className={styles.treeScroll}
        role="tree"
        aria-label="Tasarım ve Sonuç Yapı Ağacı"
        onMouseLeave={() => onHoverEntity(null)}
      >
        {treeNodes.length === 0 ? (
          <p className={styles.treeSubLabel} style={{ padding: 10 }}>
            Arama ölçütüne uyan kayıt bulunamadı.
          </p>
        ) : (
          treeNodes.map((root) => renderNode(root, 0))
        )}
      </div>

      {contextMenu ? (
        <div
          className={styles.contextMenu}
          style={{ left: contextMenu.x, top: contextMenu.y }}
          role="menu"
          aria-label="Yapı Ağacı Bağlam Menüsü"
        >
          <button
            type="button"
            className={styles.contextMenuItem}
            role="menuitem"
            onClick={() => {
              onOpenProperties(contextMenu.node);
              setContextMenu(null);
            }}
          >
            <span>Özellikler...</span>
            <span className={styles.shortcutTag}>Ctrl+E</span>
          </button>
          {contextMenu.node.entityId ? (
            <button
              type="button"
              className={styles.contextMenuItem}
              role="menuitem"
              onClick={() => {
                if (contextMenu.node.floorId) {
                  onSelectFloor(contextMenu.node.floorId);
                }
                onSelectEntity(contextMenu.node.entityId!, false);
                setContextMenu(null);
              }}
            >
              <span>2B + 3B Sahnede Seç ve Odakla</span>
            </button>
          ) : null}
          {contextMenu.node.kind === "floor" && contextMenu.node.floorId ? (
            <button
              type="button"
              className={styles.contextMenuItem}
              role="menuitem"
              onClick={() => {
                onSelectFloor(contextMenu.node.floorId!);
                setContextMenu(null);
              }}
            >
              <span>Aktif Kat Yap</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
}
