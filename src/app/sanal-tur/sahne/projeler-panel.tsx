"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Search, X } from "lucide-react";
import Link from "next/link";
import { filterProjects, type TourProject } from "@/lib/sanal-tur/catalog";
import styles from "../sahne.module.css";

export type ProjectLink = { title: string; floor: string; href: string; cover: string; detail?: string };

export function ProjelerPanel({
  projectLink,
  additionalLinks = [],
  projects,
  activeProjectId,
  initialQuery = "",
  onSelectProject,
  onQueryChange,
  onClose,
}: {
  projects: readonly TourProject[];
  activeProjectId: string;
  projectLink?: ProjectLink;
  additionalLinks?: ProjectLink[];
  initialQuery?: string;
  onSelectProject: (project: TourProject) => void;
  onQueryChange?: (query: string) => void;
  onClose: () => void;
}) {
  const isMulti = projects.length > 1;
  const [query, setQuery] = useState(initialQuery);
  const [hoveredId, setHoveredId] = useState<string>(activeProjectId);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(
    () => (isMulti ? filterProjects(projects, query) : [...projects]),
    [isMulti, projects, query],
  );

  const previewProject = useMemo(() => {
    return (
      filtered.find((p) => p.id === hoveredId) ??
      filtered[0] ??
      projects.find((p) => p.id === activeProjectId) ??
      projects[0]
    );
  }, [filtered, hoveredId, projects, activeProjectId]);

  useEffect(() => {
    if (isMulti && inputRef.current) inputRef.current.focus();
    else closeBtnRef.current?.focus();
  }, [isMulti]);

  return (
    <div
      className={styles.backdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="projeler-title"
        className={`${styles.modal} ${isMulti ? styles.modalWide : ""}`}
      >
        <div className={styles.modalWrap}>
          <div className={styles.modalTop}>
            <h2 id="projeler-title" className={styles.modalTitle}>
              Projeler
            </h2>
            <button
              ref={closeBtnRef}
              type="button"
              className={`${styles.ico} ${styles.modalClose}`}
              aria-label="Kapat"
              onClick={onClose}
            >
              <X size={22} strokeWidth={1.7} />
            </button>
          </div>

          {[...(projectLink ? [projectLink] : []), ...additionalLinks].map(projectLink => (
            <Link key={projectLink.href} href={projectLink.href} prefetch={false} className={styles.entry} style={{ textDecoration: "none" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={projectLink.cover} alt="" className={styles.dirThumb} />
              <span className={styles.entryBody}>
                <span className={styles.entryTitle}>{projectLink.title}</span>
                <span className={styles.entryMeta}>{projectLink.floor} · {projectLink.detail ?? "İç mekân, şantiye ve elektrik"}</span>
              </span>
              <ArrowUpRight size={20} strokeWidth={1.7} />
            </Link>
          ))}
          {!isMulti ? (
            <>
              <p className={styles.modalText}>
                Aktif proje kütüphanesi. Yeni bir bina eklendiğinde dizin burada
                otomatik olarak genişler.
              </p>
              {projects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  className={styles.entry}
                  onClick={() => {
                    onSelectProject(project);
                    onClose();
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={project.coverImage}
                    alt=""
                    className={styles.dirThumb}
                    referrerPolicy="no-referrer"
                  />
                  <span className={styles.entryBody}>
                    <span className={styles.entryTitle}>{project.title}</span>
                    <span className={styles.entryMeta}>
                      {project.floorLabel} · {project.unitCountLabel} · Aktif
                      proje
                    </span>
                  </span>
                  <ArrowUpRight size={20} strokeWidth={1.7} />
                </button>
              ))}
            </>
          ) : (
            <div className={styles.dirGrid}>
              <div>
                <label htmlFor="proje-ara" className={styles.fieldLabel}>
                  Proje ara
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    ref={inputRef}
                    id="proje-ara"
                    type="search"
                    value={query}
                    placeholder="Proje adı veya kat ara…"
                    className={styles.fieldInput}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      onQueryChange?.(e.target.value);
                    }}
                  />
                </div>
                <div className={styles.dirList} role="list">
                  {filtered.length === 0 ? (
                    <div className={styles.notice}>
                      <Search
                        size={16}
                        strokeWidth={1.7}
                        style={{ display: "inline", marginRight: 6 }}
                      />
                      “{query}” için eşleşen proje bulunamadı.
                    </div>
                  ) : (
                    filtered.map((project) => {
                      const active = previewProject?.id === project.id;
                      return (
                        <button
                          key={project.id}
                          type="button"
                          role="listitem"
                          className={`${styles.dirRow} ${active ? styles.dirRowActive : ""}`}
                          onMouseEnter={() => setHoveredId(project.id)}
                          onFocus={() => setHoveredId(project.id)}
                          onClick={() => {
                            onSelectProject(project);
                            onClose();
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={project.coverImage}
                            alt=""
                            className={styles.dirThumb}
                            referrerPolicy="no-referrer"
                          />
                          <span className={styles.entryBody}>
                            <span className={styles.entryTitle}>
                              {project.title}
                            </span>
                            <span className={styles.entryMeta}>
                              {project.floorLabel} · {project.unitCountLabel}
                            </span>
                          </span>
                          <ArrowUpRight size={19} strokeWidth={1.7} />
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {previewProject && (
                <div className={styles.dirPreview}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewProject.coverImage}
                    alt={previewProject.title}
                    className={styles.dirPreviewImg}
                    referrerPolicy="no-referrer"
                  />
                  <div className={styles.dirPreviewTitle}>
                    {previewProject.title}
                  </div>
                  <div className={styles.entryMeta}>
                    {previewProject.floorLabel} · {previewProject.unitCountLabel}
                  </div>
                  <button
                    type="button"
                    className={`${styles.primary} ${styles.modalPrimary}`}
                    onClick={() => {
                      onSelectProject(previewProject);
                      onClose();
                    }}
                  >
                    Projeyi aç
                    <ArrowUpRight size={20} strokeWidth={1.7} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
