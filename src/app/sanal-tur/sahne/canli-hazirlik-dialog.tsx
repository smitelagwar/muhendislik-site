"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, MicOff, X } from "lucide-react";
import { unitDisplayName, type TourProject } from "@/lib/sanal-tur/catalog";
import type { LayoutOverviewResponse } from "./duzenlerim-drawer";
import styles from "../sahne.module.css";

const LAYER_OPTIONS = [
  { id: "electrical", label: "Elektrik" },
  { id: "decor", label: "Dekorasyon" },
  { id: "site", label: "Şantiye" },
] as const;

type LayerId = (typeof LAYER_OPTIONS)[number]["id"];

export function CanliHazirlikDialog({
  projects,
  initialProject,
  initialUnit,
  onClose,
}: {
  projects: readonly TourProject[];
  initialProject: TourProject;
  initialUnit: number;
  onClose: () => void;
}) {
  const router = useRouter();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [projectId, setProjectId] = useState(initialProject.id);
  const project = useMemo(
    () => projects.find((p) => p.id === projectId) ?? initialProject,
    [projects, projectId, initialProject],
  );

  const [title, setTitle] = useState(
    `${initialProject.title} · ${unitDisplayName(initialUnit)}`,
  );
  const [selectedUnits, setSelectedUnits] = useState<number[]>([initialUnit]);
  const [selectedLayers, setSelectedLayers] = useState<LayerId[]>([
    "electrical",
    "decor",
    "site",
  ]);
  const [layoutChoice, setLayoutChoice] = useState<string>("original");
  const [overview, setOverview] = useState<LayoutOverviewResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(
      `/api/sanal-tur/surumler?projectId=${encodeURIComponent(project.id)}`,
      { cache: "no-store" },
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((json: LayoutOverviewResponse | null) => {
        if (!cancelled && json) setOverview(json);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [project.id]);

  function toggleUnit(u: number) {
    setSelectedUnits((prev) => {
      if (prev.includes(u)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== u);
      }
      return [...prev, u];
    });
  }

  function toggleLayer(layer: LayerId) {
    setSelectedLayers((prev) => {
      if (prev.includes(layer)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== layer);
      }
      return [...prev, layer];
    });
  }

  const chosenLayoutLabel = useMemo(() => {
    if (layoutChoice === "original") return "Orijinal";
    if (layoutChoice === "current") return "Güncel düzenim";
    const found = overview?.versions.find((v) => v.id === layoutChoice);
    return found ? found.name : "Kayıtlı sürüm";
  }, [layoutChoice, overview]);

  const scopeSummary = useMemo(() => {
    const unitText = selectedUnits.map((u) => unitDisplayName(u)).join(", ");
    const layerText = LAYER_OPTIONS.filter((l) =>
      selectedLayers.includes(l.id),
    )
      .map((l) => l.label)
      .join(", ");
    return `${project.title} · ${unitText} · ${chosenLayoutLabel} · ${layerText}`;
  }, [project.title, selectedUnits, chosenLayoutLabel, selectedLayers]);

  async function handleSubmit() {
    setError(null);
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Lütfen görüşme için bir başlık girin.");
      return;
    }
    setBusy(true);
    try {
      const payload =
        layoutChoice === "original" || layoutChoice === "current"
          ? {
              projectId: project.id,
              title: cleanTitle,
              units: selectedUnits,
              layers: selectedLayers,
              layoutSource: layoutChoice,
            }
          : {
              projectId: project.id,
              title: cleanTitle,
              units: selectedUnits,
              layers: selectedLayers,
              layoutSource: "version",
              versionId: layoutChoice,
            };

      const res = await fetch("/api/sanal-tur/canli-baslat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(
          errJson.error ||
            (res.status === 401
              ? "Canlı tur başlatmak için giriş yapmalısınız."
              : "Canlı tur oluşturulamadı."),
        );
        return;
      }
      const created = (await res.json()) as { id: string; host?: string };
      if (created.host) {
        try {
          window.sessionStorage.setItem("host-" + created.id, created.host);
        } catch {
          // ignore
        }
      }
      router.push(`/sanal-tur/canli?id=${encodeURIComponent(created.id)}`);
    } catch {
      setError("Bağlantı hatası nedeniyle canlı tur başlatılamadı.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={styles.backdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="canli-hazirlik-title"
        className={styles.modal}
      >
        <div className={styles.modalWrap}>
          <div className={styles.modalTop}>
            <h2 id="canli-hazirlik-title" className={styles.modalTitle}>
              Canlı tur hazırlığı
            </h2>
            <button
              ref={closeBtnRef}
              type="button"
              className={`${styles.ico} ${styles.modalClose}`}
              aria-label="Kapat"
              disabled={busy}
              onClick={onClose}
            >
              <X size={22} strokeWidth={1.7} />
            </button>
          </div>

          {projects.length > 1 && (
            <>
              <label htmlFor="canli-proje" className={styles.fieldLabel}>
                Proje
              </label>
              <select
                id="canli-proje"
                className={styles.fieldSelect}
                value={project.id}
                onChange={(e) => {
                  const next = projects.find((p) => p.id === e.target.value);
                  if (next) {
                    setProjectId(next.id);
                    setSelectedUnits([next.defaultUnit]);
                    setLayoutChoice("original");
                    setTitle(`${next.title} · ${unitDisplayName(next.defaultUnit)}`);
                  }
                }}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </>
          )}

          <label htmlFor="canli-baslik" className={styles.fieldLabel}>
            Görüşme başlığı
          </label>
          <input
            id="canli-baslik"
            type="text"
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={styles.fieldInput}
          />

          <label htmlFor="canli-duzen" className={styles.fieldLabel}>
            Başlangıç düzeni
          </label>
          <select
            id="canli-duzen"
            className={styles.fieldSelect}
            value={layoutChoice}
            onChange={(e) => setLayoutChoice(e.target.value)}
          >
            <option value="original">Orijinal yerleşim</option>
            {overview?.current.hasLayout && (
              <option value="current">
                Güncel düzenim ({overview.current.changeCount} değişiklik)
              </option>
            )}
            {(overview?.versions ?? []).map((ver) => (
              <option key={ver.id} value={ver.id}>
                {ver.kind === "recovery" ? "Kurtarma: " : "Sürüm: "}
                {ver.name} ({ver.changeCount} değişiklik)
              </option>
            ))}
          </select>

          <span className={styles.fieldLabel}>Paylaşılacak daireler</span>
          <div className={styles.chipGrid}>
            {project.units.map((u) => (
              <button
                key={u}
                type="button"
                className={styles.chipBtn}
                aria-pressed={selectedUnits.includes(u)}
                onClick={() => toggleUnit(u)}
              >
                {unitDisplayName(u)}
              </button>
            ))}
          </div>

          <span className={styles.fieldLabel}>Açık katmanlar</span>
          <div className={styles.chipGrid}>
            {LAYER_OPTIONS.map((layer) => (
              <button
                key={layer.id}
                type="button"
                className={styles.chipBtn}
                aria-pressed={selectedLayers.includes(layer.id)}
                onClick={() => toggleLayer(layer.id)}
              >
                {layer.label}
              </button>
            ))}
          </div>

          <div className={styles.notice} aria-live="polite">
            <strong style={{ color: "#fff", display: "block", marginBottom: 4 }}>
              Görüşme kapsamı
            </strong>
            {scopeSummary}
          </div>

          <p
            className={styles.modalSmall}
            style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12 }}
          >
            <MicOff size={15} strokeWidth={1.8} />
            Mikrofon açılışta kapalıdır; ses veya kamera izni yalnızca görüşme
            içinde siz etkinleştirirseniz istenir.
          </p>

          {error && (
            <div className={`${styles.notice} ${styles.noticeError}`}>
              {error}
            </div>
          )}

          <button
            type="button"
            className={`${styles.primary} ${styles.modalPrimary}`}
            disabled={busy}
            onClick={() => void handleSubmit()}
          >
            {busy ? "Görüşme odası açılıyor…" : "Canlı turu başlat"}
            <ArrowUpRight size={20} strokeWidth={1.7} />
          </button>
        </div>
      </div>
    </div>
  );
}
