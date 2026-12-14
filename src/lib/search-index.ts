import { BINA_ASAMALARI_ROOT_URL } from "./bina-asamalari";
import { getAllBinaGuidePaths, getBinaGuideBySlugPath } from "./bina-asamalari-content";
import { CALCULATIONS_HUB_HREF, getCalculationPages } from "./calculation-pages";
import { getArticleList, getArticlesCacheSignature } from "./articles-data";
import { isUserVisibleSiteSection, matchesSiteSection, SITE_SECTIONS } from "./site-sections";
import type { SearchIndexItem } from "./search-types";
import { normalizeSearchValue, stripMarkdownForSearch } from "./search-utils";
import { getLiveTools, TOOLS_HUB_HREF } from "./tools-data";
import { DOCUMENTS } from "./documents-data";

interface SearchIndexCache {
  articlesSignature: string;
  items: SearchIndexItem[];
}

let searchIndexCache: SearchIndexCache | null = null;

function resolveHref(value: string): string {
  return value.startsWith("/") ? value : `/${value}`;
}

function toSearchText(parts: Array<string | number | undefined | readonly string[]>): string {
  return normalizeSearchValue(
    parts
      .flatMap((part) => (Array.isArray(part) ? [...part] : [part]))
      .filter((part): part is string | number => part !== undefined && part !== null && `${part}`.trim().length > 0)
      .join(" "),
  );
}

function createItem(
  item: Omit<SearchIndexItem, "searchText"> & {
    searchParts: Array<string | undefined | readonly string[]>;
  },
): SearchIndexItem {
  return {
    id: item.id,
    href: item.href,
    title: item.title,
    category: item.category,
    description: item.description,
    type: item.type,
    priority: item.priority,
    searchText: toSearchText(item.searchParts),
  };
}

function getArticleSearchContent(content: { title: string; subsections: { title: string }[]; content: string }[]): string[] {
  return content.flatMap((section) => [
    section.title,
    ...section.subsections.map((subsection) => subsection.title),
    stripMarkdownForSearch(section.content),
  ]);
}

function getArticleItems(): SearchIndexItem[] {
  return getArticleList().map((article, index) =>
    createItem({
      id: `article:${article.slug}`,
      href: resolveHref(article.slug),
      title: article.title,
      category: article.category,
      description: article.description,
      type: "article",
      priority: 90 - index,
      searchParts: [
        article.title,
        article.slug,
        article.category,
        article.description,
        article.sectionId,
        article.badgeLabel,
        article.keywords ?? [],
        getArticleSearchContent(article.sections),
      ],
    }),
  );
}

function getBinaGuideItems(): SearchIndexItem[] {
  return getAllBinaGuidePaths()
    .map((slugPath) => getBinaGuideBySlugPath(slugPath))
    .filter((guide): guide is NonNullable<typeof guide> => Boolean(guide))
    .map((guide) =>
      createItem({
        id: `topic:${guide.slugPath}`,
        href: `${BINA_ASAMALARI_ROOT_URL}/${guide.slugPath}`,
        title: guide.title,
        category: guide.category,
        description: guide.description,
        type: "topic",
        priority: guide.childPaths.length > 0 ? 104 : 96,
        searchParts: [
          guide.title,
          guide.slugPath,
          guide.category,
          guide.description,
          guide.badgeLabel,
          guide.keywords,
          guide.standards,
          guide.sources.flatMap((source) =>
            [source.shortCode, source.title, source.note].filter((value): value is string => Boolean(value)),
          ),
          getArticleSearchContent(guide.sections),
        ],
      }),
    );
}

function getToolItems(): SearchIndexItem[] {
  return getLiveTools().map((tool) =>
    createItem({
      id: `tool:${tool.id}`,
      href: tool.href,
      title: tool.name,
      category: tool.discipline,
      description: tool.description,
      type: "tool",
      priority: tool.featured ? 112 : 102,
      searchParts: [tool.name, tool.id, tool.discipline, tool.description, tool.href],
    }),
  );
}

function getCalculationItems(): SearchIndexItem[] {
  return getCalculationPages().map((page) =>
    createItem({
      id: `calculation:${page.id}`,
      href: page.href,
      title: page.title,
      category: "Hesaplama",
      description: page.description,
      type: "calculation",
      priority: 108,
      searchParts: [page.title, page.navLabel, page.description, page.badge, page.href, page.keywords],
    }),
  );
}

function getSectionItems(): SearchIndexItem[] {
  const articles = getArticleList();
  const sectionItems = SITE_SECTIONS.filter(
    (section) =>
      isUserVisibleSiteSection(section.id) &&
      (section.id === "araclar" || articles.some((article) => matchesSiteSection(article, section.id))),
  ).map((section) =>
    createItem({
      id: `section:${section.id}`,
      href: section.href,
      title: section.title,
      category: "Kategori",
      description: section.description,
      type: "section",
      priority: 84,
      searchParts: [section.title, section.description, section.id, section.href, section.tags, section.categories],
    }),
  );

  return [
    ...sectionItems,
    createItem({
      id: "section:hesaplamalar",
      href: CALCULATIONS_HUB_HREF,
      title: "Hesaplamalar",
      category: "Kategori",
      description: "Tahmini inşaat alanı, inşaat maliyeti ve resmî birim maliyet araçları.",
      type: "section",
      priority: 94,
      searchParts: [
        "Hesaplamalar",
        "tahmini inşaat alanı",
        "inşaat maliyeti",
        "resmî birim maliyet",
        CALCULATIONS_HUB_HREF,
      ],
    }),
    createItem({
      id: "section:tools-hub",
      href: TOOLS_HUB_HREF,
      title: "Araçlar",
      category: "Kategori",
      description: "Mühendislik araçları ve hızlı hesap yardımcıları.",
      type: "section",
      priority: 93,
      searchParts: ["Araçlar", "hesap aracı", "mühendislik aracı", TOOLS_HUB_HREF],
    }),
    createItem({
      id: "section:3d-kutuphane",
      href: "/3d-kutuphane",
      title: "3D Kütüphane",
      description: "MimarKatalog modelleri, hazır odalar, malzemeler ve mimari sahneler.",
      category: "Mimarlık",
      type: "section",
      priority: 94,
      searchParts: ["3D Kütüphane", "MimarKatalog", "mobilya", "GLB", "HDRI", "PBR", "Blender", "Three.js"],
    }),
    createItem({
      id: "section:sanal-tur",
      href: "/sanal-tur",
      title: "Sanal Tur · Mustafa Selvi",
      description: "Altı daire ve ortak kat holünde 3B mimari gezinti.",
      category: "Mimarlık",
      type: "section",
      priority: 93,
      searchParts: ["Sanal Tur", "Mustafa Selvi", "mimari", "daire", "3D", "Blender", "Three.js"],
    }),
    createItem({
      id: "section:ingilizce",
      href: "/ingilizce",
      title: "İngilizce Stüdyosu",
      category: "Kategori",
      description: "CEFR A1–C2 kelime hazinesi, phrasal verbs, eşdizimler ve akıllı flashcards çalışma stüdyosu.",
      type: "section",
      priority: 95,
      searchParts: [
        "İngilizce",
        "İngilizce Stüdyosu",
        "ingilizce",
        "kelime",
        "a1",
        "a2",
        "b1",
        "b2",
        "c1",
        "c2",
        "phrasal verbs",
        "eşdizimler",
        "esdizimler",
        "flashcards",
        "/ingilizce",
      ],
    }),
  ];
}

function getDocumentItems(): SearchIndexItem[] {
  return [
    createItem({
      id: "section:belgeler",
      href: "/belgeler",
      title: "Belgeler ve Şablonlar",
      category: "Kategori",
      description: "İndirilebilir resmi tutanaklar, şantiye şefi taahhütnameleri ve istifa dilekçeleri.",
      type: "section",
      priority: 95,
      searchParts: ["Belgeler", "şablonlar", "dilekçe", "taahhütname", "tutanak", "pdf", "/belgeler"],
    }),
    ...DOCUMENTS.map((doc) =>
      createItem({
        id: `document:${doc.id}`,
        href:
          doc.id === "beton-dokum-tutanagi"
            ? "/belgeler/beton-dokum-tutanagi"
            : `/belgeler#${doc.id}`,
        title: doc.title,
        category: doc.categoryLabel,
        description: doc.description,
        type: "document",
        priority: 88,
        searchParts: [
          doc.title,
          doc.subtitle,
          doc.description,
          doc.categoryLabel,
          doc.targetAudience,
          doc.usageGuide,
          doc.tags,
          doc.fields.map((f) => f.label),
        ],
      }),
    ),
  ];
}

export function getSearchIndex(): SearchIndexItem[] {
  const articlesSignature = getArticlesCacheSignature();

  if (searchIndexCache?.articlesSignature === articlesSignature) {
    return searchIndexCache.items;
  }

  const items = [
    ...getArticleItems(),
    ...getBinaGuideItems(),
    ...getToolItems(),
    ...getCalculationItems(),
    ...getSectionItems(),
    ...getDocumentItems(),
  ];

  const dedupedItems = new Map<string, SearchIndexItem>();

  for (const item of items) {
    const existing = dedupedItems.get(item.href);

    if (!existing || item.priority > existing.priority) {
      dedupedItems.set(item.href, item);
    }
  }

  const sortedItems = [...dedupedItems.values()].sort(
    (left, right) =>
      right.priority - left.priority || left.title.localeCompare(right.title, "tr-TR"),
  );

  searchIndexCache = {
    articlesSignature,
    items: sortedItems,
  };

  return sortedItems;
}
