import fs from "node:fs";
import path from "node:path";
import { BOTTOM_NAV_ITEMS, MOBILE_NAV_ITEMS, PRIMARY_NAV_ITEMS } from "../src/lib/navigation-config";
import { SITE_SECTIONS, getSiteSectionById, isUserVisibleSiteSection } from "../src/lib/site-sections";
import { TOOLS, getLiveTools } from "../src/lib/tools-data";
import { getCalculationPages } from "../src/lib/calculation-pages";
import { DEPREM_SERIES } from "../src/lib/deprem-series";
import { getArticles } from "../src/lib/articles-data";
import { generateStaticParams as getKategoriStaticParams } from "../src/app/kategori/[slug]/page";

type Problem = {
  scope: string;
  message: string;
};

const mojibakePattern = /[\u00C3\u00C4\u00C5\u00C2\uFFFD]/;
const PUBLIC_SHELL_FILES = [
  "src/components/navbar.tsx",
  "src/components/footer.tsx",
  "src/components/live-search.tsx",
  "src/components/command-palette.tsx",
  "src/components/mobile-menu.tsx",
  "src/components/bottom-nav.tsx",
  "src/components/home-closing-section.tsx",
  "src/components/home-editorial-section.tsx",
  "src/components/home-hero-section.tsx",
  "src/components/home-hero-visual.tsx",
  "src/components/home-project-path.tsx",
  "src/components/home-resource-card.tsx",
  "src/components/home-resource-showcase.tsx",
  "src/components/home-search-trigger.tsx",
  "src/components/article-client.tsx",
  "src/lib/route-metadata.ts",
  "src/lib/search-index.ts",
  "src/lib/site-config.ts",
  "src/lib/navigation-config.ts",
  "src/lib/site-sections.ts",
  "src/lib/deprem-series.ts",
  "src/lib/tools-data.ts",
  "src/lib/calculation-pages.ts",
  "src/lib/home-content.ts",
  "src/app/page.tsx",
  "src/app/iletisim/page.tsx",
  "src/app/hakkimizda/page.tsx",
  "src/app/gizlilik/page.tsx",
  "src/app/kullanim-kosullari/page.tsx",
  "src/app/kategori/araclar/page.tsx",
  "src/app/hesaplamalar/page.tsx",
  "src/app/hesaplamalar/layout.tsx",
  "src/app/kategori/deprem-yonetmelik/page.tsx",
];
const METADATA_ROUTE_FILES = [
  "src/app/page.tsx",
  "src/app/iletisim/page.tsx",
  "src/app/hakkimizda/page.tsx",
  "src/app/gizlilik/page.tsx",
  "src/app/kullanim-kosullari/page.tsx",
  "src/app/kategori/araclar/page.tsx",
  "src/app/hesaplamalar/layout.tsx",
  "src/app/kategori/deprem-yonetmelik/page.tsx",
];
const kategoriStaticSlugs = new Set<string>(getKategoriStaticParams().map((item) => item.slug));
const liveToolHrefs = new Set<string>(getLiveTools().map((tool) => tool.href));
const RESERVED_CONTENT_SLUGS = new Set(["admin"]);

function addProblem(problems: Problem[], scope: string, message: string) {
  problems.push({ scope, message });
}

function assertUnique(values: string[], label: string, problems: Problem[]) {
  const seen = new Set<string>();

  for (const value of values) {
    if (seen.has(value)) {
      addProblem(problems, label, `duplicate value: ${value}`);
      continue;
    }
    seen.add(value);
  }
}

function scanText(label: string, content: string, problems: Problem[]) {
  if (mojibakePattern.test(content)) {
    addProblem(problems, label, "mojibake or broken encoding pattern found");
  }
}

function routeFileFromHref(href: string) {
  const pathname = href.split(/[?#]/)[0];

  if (pathname === "/") {
    return "src/app/page.tsx";
  }

  const segments = pathname.replace(/^\/+/, "").split("/").filter(Boolean);
  return path.join("src", "app", ...segments, "page.tsx");
}

function readFile(relativePath: string) {
  return fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");
}

function fileExists(relativePath: string) {
  return fs.existsSync(path.join(process.cwd(), relativePath));
}

function checkRouteExists(href: string, label: string, problems: Problem[]) {
  const pathname = href.split(/[?#]/)[0];
  const routePath = path.join(process.cwd(), routeFileFromHref(pathname));
  if (fs.existsSync(routePath)) {
    return;
  }

  if (
    pathname.startsWith("/kategori/araclar/") &&
    liveToolHrefs.has(pathname) &&
    fs.existsSync(path.join(process.cwd(), "src/app/kategori/araclar/[slug]/page.tsx"))
  ) {
    return;
  }

  if (pathname.startsWith("/kategori/")) {
    const slug = pathname.replace("/kategori/", "");
    if (kategoriStaticSlugs.has(slug) && fs.existsSync(path.join(process.cwd(), "src/app/kategori/[slug]/page.tsx"))) {
      return;
    }
  }

  addProblem(problems, label, `missing route: ${href} -> ${path.relative(process.cwd(), routePath)}`);
}

function checkPublicShellFiles(problems: Problem[]) {
  for (const file of PUBLIC_SHELL_FILES) {
    if (!fileExists(file)) {
      addProblem(problems, "public-shell", `missing audited shell file: ${file}`);
      continue;
    }
    scanText(file, readFile(file), problems);
  }
}

function checkMetadataCoverage(problems: Problem[]) {
  for (const file of METADATA_ROUTE_FILES) {
    const content = readFile(file);
    const hasMetadata =
      content.includes("buildSeoMetadata(") ||
      content.includes("buildHomeMetadata(") ||
      content.includes("generateMetadata(") ||
      content.includes("export const metadata");

    if (!hasMetadata) {
      addProblem(problems, file, "missing metadata export or helper usage");
    }
  }
}

function checkRedirectRoutes(problems: Problem[]) {
  const loginPage = readFile("src/app/giris/page.tsx");
  const registerPage = readFile("src/app/kayit/page.tsx");

  if (!loginPage.includes('redirect("/iletisim")')) {
    addProblem(problems, "auth-routes", "/giris should redirect to /iletisim");
  }

  if (!registerPage.includes('redirect("/iletisim")')) {
    addProblem(problems, "auth-routes", "/kayit should redirect to /iletisim");
  }
}

function checkRemovedAdminSurface(problems: Problem[]) {
  const removedSurfaceFiles = [
    "src/app/admin/layout.tsx",
    "src/app/admin/page.tsx",
    "src/app/admin/editor/page.tsx",
    "src/app/api/articles/route.ts",
    "src/lib/admin-editor.ts",
  ];

  for (const file of removedSurfaceFiles) {
    if (fileExists(file)) {
      addProblem(problems, "admin-surface", `admin surface should be removed: ${file}`);
    }
  }

  const traceChecks = [
    { file: "next.config.ts", terms: ["/admin", "NEXT_PUBLIC_ADMIN_PASSWORD"] },
  ];

  for (const check of traceChecks) {
    const content = readFile(check.file);
    for (const term of check.terms) {
      if (content.includes(term)) {
        addProblem(problems, "admin-surface", `stale admin reference found in ${check.file}: ${term}`);
      }
    }
  }
}

function checkRetiredSurfaceProblems(problems: Problem[]) {
  const retiredFiles = [
    "src/app/konu-haritasi/page.tsx",
    "src/app/kaydedilenler/page.tsx",
    "src/app/kategori/bina-asamalari/page.tsx",
    "src/components/bookmark-button.tsx",
    "src/components/reading-list.tsx",
    "src/components/kaydedilenler/saved-items-client.tsx",
    "src/components/BinaConstructionTimeline.tsx",
    "src/components/BinaConstructionTimelineVisual.tsx",
  ];

  for (const file of retiredFiles) {
    if (fileExists(file)) {
      addProblem(problems, "retired-surfaces", `retired user surface should be removed: ${file}`);
    }
  }

  for (const sectionId of ["bina-asamalari", "yapi-tasarimi", "santiye"] as const) {
    if (isUserVisibleSiteSection(sectionId)) {
      addProblem(problems, "retired-surfaces", `retired section is still user-visible: ${sectionId}`);
    }
  }

  const traceChecks = [
    "src/lib/navigation-config.ts",
    "src/components/command-palette.tsx",
    "src/lib/search-index.ts",
    "src/lib/route-metadata.ts",
    "src/app/sitemap.ts",
    "src/app/page.tsx",
    "src/components/home-hero-section.tsx",
    "src/components/home-editorial-section.tsx",
    "src/components/home-project-path.tsx",
    "src/components/navbar-actions.tsx",
  ];
  const forbiddenTerms = ["/konu-haritasi", "/kaydedilenler"];

  for (const file of traceChecks) {
    const content = readFile(file);
    for (const term of forbiddenTerms) {
      if (content.includes(term)) {
        addProblem(problems, "retired-surfaces", `stale user-surface reference in ${file}: ${term}`);
      }
    }
  }

  const navbarActions = readFile("src/components/navbar-actions.tsx");
  if (navbarActions.includes("BookmarkButton") || navbarActions.includes("bookmarks-updated")) {
    addProblem(problems, "retired-surfaces", "bookmark runtime is still reachable from navbar actions");
  }
}

function checkHomepageSimplicityProblems(problems: Problem[]) {
  const retiredHomepageFiles = [
    "src/components/home-scroll-logo.tsx",
    "src/components/home-workflow-band.tsx",
  ];

  for (const file of retiredHomepageFiles) {
    if (fileExists(file)) {
      addProblem(problems, "homepage-simplicity", `retired homepage layer should be removed: ${file}`);
    }
  }

  const homePage = readFile("src/app/page.tsx");
  for (const term of ["HomeScrollLogo", "HomeWorkflowBand", "model.counts", "model.workflow"]) {
    if (homePage.includes(term)) {
      addProblem(problems, "homepage-simplicity", `stale homepage layer reference: ${term}`);
    }
  }

  const hero = readFile("src/components/home/home-hero-section.tsx");
  if (hero.includes("home-status-rail") || hero.includes("HomeCounts")) {
    addProblem(problems, "homepage-simplicity", "hero status/count layer should stay removed");
  }

  const homeModel = readFile("src/lib/home-content.ts");
  for (const term of ["HomeCounts", "HomeWorkflowStep", "workflow: WORKFLOW", "counts: {"]) {
    if (homeModel.includes(term)) {
      addProblem(problems, "homepage-simplicity", `stale home model layer: ${term}`);
    }
  }

  const articleClient = readFile("src/components/article-client.tsx");
  if (!articleClient.includes("showBackLink={!hasGlobalBack}")) {
    addProblem(
      problems,
      "homepage-simplicity",
      "article back control should only render when the global header cannot provide a safe back target",
    );
  }

  const contextNavigation = readFile("src/components/page-context-navigation.tsx");
  if (!contextNavigation.includes("hideOnMobile")) {
    addProblem(problems, "homepage-simplicity", "mobile breadcrumb compaction is missing");
  }
}

function checkStage6AuditProblems(problems: Problem[]) {
  const auditFiles = [
    "tests/site-audit/a11y-wcag.spec.ts",
    "tests/site-audit/responsive-overflow.spec.ts",
  ];

  for (const file of auditFiles) {
    const content = readFile(file);
    for (const retiredPath of ["/kategori/bina-asamalari", "/konu-haritasi"]) {
      if (content.includes(retiredPath)) {
        addProblem(
          problems,
          "stage6-audit",
          `retired route remains in live audit matrix: ${file} -> ${retiredPath}`,
        );
      }
    }
  }

  const stage6Spec = readFile("tests/site-audit/simplification-stage6.spec.ts");
  for (const width of ["320", "390", "430", "768", "1024", "1366", "1920"]) {
    if (!stage6Spec.includes(`width: ${width}`)) {
      addProblem(problems, "stage6-audit", `responsive width missing from Stage 6 matrix: ${width}`);
    }
  }

  for (const scenario of ["Senaryo A", "Senaryo B", "Senaryo C", "Senaryo D", "Senaryo E"]) {
    if (!stage6Spec.includes(scenario)) {
      addProblem(problems, "stage6-audit", `real user flow missing: ${scenario}`);
    }
  }
}

function checkNavigationProblems(problems: Problem[]) {
  const expectedNavIds = {
    "primary-nav": ["home", "deprem-yonetmelik", "hesaplamalar", "araclar", "belgeler", "3d-kutuphane", "sanal-tur", "ingilizce", "dokumantasyon"],
    "mobile-nav": ["home", "deprem-yonetmelik", "hesaplamalar", "araclar", "belgeler", "3d-kutuphane", "sanal-tur", "ingilizce", "dokumantasyon", "iletisim"],
    "bottom-nav": ["home", "araclar", "belgeler", "dokumantasyon"],
  } as const;
  const navGroups = [
    ["primary-nav", PRIMARY_NAV_ITEMS],
    ["mobile-nav", MOBILE_NAV_ITEMS],
    ["bottom-nav", BOTTOM_NAV_ITEMS],
  ] as const;

  for (const [label, items] of navGroups) {
    const actualIds = items.map((item) => item.id);
    if (JSON.stringify(actualIds) !== JSON.stringify(expectedNavIds[label])) {
      addProblem(
        problems,
        label,
        `unexpected navigation order: ${actualIds.join(" > ")}`,
      );
    }

    assertUnique(actualIds, `${label}:id`, problems);
    assertUnique(items.map((item) => item.href), `${label}:href`, problems);

    for (const item of items) {
      if (!item.label.trim()) {
        addProblem(problems, label, `empty label for nav item: ${item.id}`);
      }

      if (["/giris", "/kayit", "/admin", "/admin/editor"].includes(item.href)) {
        addProblem(problems, label, `public navigation should not expose hidden route: ${item.href}`);
      }

      checkRouteExists(item.href, label, problems);
      scanText(`${label}:${item.id}`, `${item.id} ${item.label} ${item.href}`, problems);
    }
  }
}

function checkSectionProblems(problems: Problem[]) {
  assertUnique(SITE_SECTIONS.map((section) => section.id), "site-sections:id", problems);
  assertUnique(SITE_SECTIONS.map((section) => section.href), "site-sections:href", problems);

  for (const section of SITE_SECTIONS) {
    if (isUserVisibleSiteSection(section.id)) {
      checkRouteExists(section.href, "site-sections", problems);
    }
    scanText(
      `section:${section.id}`,
      `${section.title} ${section.description} ${section.categories.join(" ")} ${section.tags.join(" ")}`,
      problems,
    );

    if (new Set(section.categories).size !== section.categories.length) {
      addProblem(problems, section.id, "duplicate category name found");
    }

    if (new Set(section.tags).size !== section.tags.length) {
      addProblem(problems, section.id, "duplicate tag found");
    }
  }
}

function checkToolsProblems(problems: Problem[]) {
  const liveTools = getLiveTools();
  assertUnique(TOOLS.map((tool) => tool.id), "tools:id", problems);
  assertUnique(TOOLS.map((tool) => tool.href), "tools:href", problems);
  assertUnique(liveTools.map((tool) => tool.id), "live-tools:id", problems);

  for (const tool of TOOLS) {
    checkRouteExists(tool.href, "tools", problems);
    scanText(`tool:${tool.id}`, `${tool.name} ${tool.description} ${tool.discipline}`, problems);
  }
}

function checkCalculationProblems(problems: Problem[]) {
  const pages = getCalculationPages();
  assertUnique(pages.map((page) => page.id), "calculation-pages:id", problems);
  assertUnique(pages.map((page) => page.href), "calculation-pages:href", problems);

  for (const page of pages) {
    checkRouteExists(page.href, "calculation-pages", problems);
    scanText(`calculation:${page.id}`, `${page.title} ${page.navLabel} ${page.description} ${page.badge} ${page.keywords.join(" ")}`, problems);
  }
}

function checkDepremSeriesProblems(problems: Problem[]) {
  assertUnique(DEPREM_SERIES.map((series) => series.id), "deprem-series:id", problems);

  for (const series of DEPREM_SERIES) {
    scanText(`deprem-series:${series.id}`, `${series.label} ${series.description} ${series.categoryLabels.join(" ")} ${series.keywords.join(" ")}`, problems);
    checkRouteExists(series.relatedToolHref, `deprem-series:${series.id}`, problems);
  }
}

function checkArticleRelationships(problems: Problem[]) {
  const articles = getArticles();
  const slugs = Object.keys(articles);
  assertUnique(slugs, "articles:slug", problems);

  for (const article of Object.values(articles)) {
    if (RESERVED_CONTENT_SLUGS.has(article.slug)) {
      addProblem(problems, article.slug, `reserved slug should not be used by article content: ${article.slug}`);
    }

    if (!getSiteSectionById(article.sectionId)) {
      addProblem(problems, article.slug, `invalid sectionId: ${article.sectionId}`);
    }

    const missingRelated = (article.relatedSlugs ?? []).filter((slug) => !articles[slug]);
    if (missingRelated.length > 0) {
      addProblem(problems, article.slug, `broken relatedSlug: ${missingRelated.join(", ")}`);
    }
  }
}

const problems: Problem[] = [];

checkPublicShellFiles(problems);
checkMetadataCoverage(problems);
checkRedirectRoutes(problems);
checkRemovedAdminSurface(problems);
checkRetiredSurfaceProblems(problems);
checkHomepageSimplicityProblems(problems);
checkStage6AuditProblems(problems);
checkNavigationProblems(problems);
checkSectionProblems(problems);
checkToolsProblems(problems);
checkCalculationProblems(problems);
checkDepremSeriesProblems(problems);
checkArticleRelationships(problems);

if (problems.length > 0) {
  console.error("Site quality check failed.");
  for (const problem of problems) {
    console.error(`- [${problem.scope}] ${problem.message}`);
  }
  process.exit(1);
}

console.log("Site quality check passed.");
