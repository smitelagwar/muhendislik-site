/**
 * ideCAD Genel Ayarlar Ağacı (#1885) — Tam 147 Düğümlü Saf TypeScript Veri Modeli
 * Kaynak: `10-faz0-ek-tamamlama/03-genel-ayarlar-agaci/01-genel-ayarlar-tum-agac.json`
 *
 * - `GENERAL_SETTINGS_TREE_147`: Gerçek ideCAD 11.28 ağaç sırasıyla tam 147 düğüm.
 * - `buildGeneralSettingsTreeHierarchy`: Düz 147 düğümü iç içe hiyerarşik ağaç dallarına çevirir.
 * - `filterGeneralSettingsTree`: Türkçe büyük/küçük harf duyarsız arama + üst yol (breadcrumb) koruması.
 */

export interface GeneralSettingsTreeNode {
  readonly index: number;
  readonly id: string;
  readonly label: string;
  readonly path: readonly string[];
  readonly depth: number;
  readonly parentId: string | null;
  readonly category: string;
  readonly windowTitle: string;
  readonly uniqueKey: string;
  readonly controlCount: number;
  readonly linkedDialogId: string | null;
}

export interface GeneralSettingsTreeBranch {
  readonly node: GeneralSettingsTreeNode;
  readonly children: readonly GeneralSettingsTreeBranch[];
}

export interface GeneralSettingsTreeFilterResult {
  readonly query: string;
  readonly matchedNodeIds: ReadonlySet<string>;
  readonly visibleNodes: readonly GeneralSettingsTreeNode[];
  readonly branches: readonly GeneralSettingsTreeBranch[];
}

interface RawTreeNodeTuple {
  readonly index: number;
  readonly path: readonly string[];
  readonly windowTitle: string;
  readonly uniqueKey: string;
  readonly controlCount: number;
}

const RAW_GENERAL_SETTINGS_NODES_147: readonly RawTreeNodeTuple[] = [
  { index: 1, path: ["Genel Ayarlar"], windowTitle: "ideCAD Ayarları - Genel Ayarlar-> Genel", uniqueKey: "Genel Ayarlar/00_Genel Ayarlar", controlCount: 30 },
  { index: 2, path: ["Genel Ayarlar", "Genel"], windowTitle: "ideCAD Ayarları - Genel Ayarlar-> Genel", uniqueKey: "Genel Ayarlar > Genel/00_Genel", controlCount: 30 },
  { index: 3, path: ["Genel Ayarlar", "Yakalama & Düğüm Noktaları"], windowTitle: "ideCAD Ayarları - Genel Ayarlar-> Yakalama & Düğüm Noktaları", uniqueKey: "Genel Ayarlar > Yakalama & Düğüm Noktaları/00_Yakalama & Düğüm Noktaları", controlCount: 26 },
  { index: 4, path: ["Genel Ayarlar", "Izgara & Sınırlar"], windowTitle: "ideCAD Ayarları - Genel Ayarlar-> Izgara & Sınırlar", uniqueKey: "Genel Ayarlar > Izgara & Sınırlar/00_Izgara & Sınırlar", controlCount: 39 },
  { index: 5, path: ["Genel Ayarlar", "Kutupsal İzleme"], windowTitle: "ideCAD Ayarları - Genel Ayarlar-> Kutupsal İzleme", uniqueKey: "Genel Ayarlar > Kutupsal İzleme/00_Kutupsal İzleme", controlCount: 12 },
  { index: 6, path: ["Genel Ayarlar", "Komut Satırı Editörü"], windowTitle: "ideCAD Ayarları - Genel Ayarlar-> Komut Satırı Editörü", uniqueKey: "Genel Ayarlar > Komut Satırı Editörü/00_Komut Satırı Editörü", controlCount: 5 },
  { index: 7, path: ["Genel Ayarlar", "Kalem ve Renk Ayarları"], windowTitle: "ideCAD Ayarları - Genel Ayarlar-> Kalem ve Renk Ayarları", uniqueKey: "Genel Ayarlar > Kalem ve Renk Ayarları/00_Kalem ve Renk Ayarları", controlCount: 10 },
  { index: 8, path: ["Objelerin Katlardaki Görünürlüğü"], windowTitle: "ideCAD Ayarları - Objelerin Katlardaki Görünürlüğü-> Mimari Mod", uniqueKey: "Objelerin Katlardaki Görünürlüğü/00_Objelerin Katlardaki Görünürlüğü", controlCount: 34 },
  { index: 9, path: ["Objelerin Katlardaki Görünürlüğü", "Mimari Mod"], windowTitle: "ideCAD Ayarları - Objelerin Katlardaki Görünürlüğü-> Mimari Mod", uniqueKey: "Objelerin Katlardaki Görünürlüğü > Mimari Mod/00_Mimari Mod", controlCount: 34 },
  { index: 10, path: ["Objelerin Katlardaki Görünürlüğü", "Statik Mod"], windowTitle: "ideCAD Ayarları - Objelerin Katlardaki Görünürlüğü-> Statik Mod", uniqueKey: "Objelerin Katlardaki Görünürlüğü > Statik Mod/00_Statik Mod", controlCount: 34 },
  { index: 11, path: ["Görüntü Konfigürasyonu"], windowTitle: "ideCAD Ayarları - Görüntü Konfigürasyonu", uniqueKey: "Görüntü Konfigürasyonu/00_Görüntü Konfigürasyonu", controlCount: 24 },
  { index: 12, path: ["Girdi Birimleri"], windowTitle: "ideCAD Ayarları - Girdi Birimleri", uniqueKey: "Girdi Birimleri/00_Girdi Birimleri", controlCount: 16 },
  { index: 13, path: ["Tasarım Birimleri"], windowTitle: "ideCAD Ayarları - Tasarım Birimleri", uniqueKey: "Tasarım Birimleri/00_Tasarım Birimleri", controlCount: 18 },
  { index: 14, path: ["Çizim Birimleri"], windowTitle: "ideCAD Ayarları - Çizim Birimleri", uniqueKey: "Çizim Birimleri/00_Çizim Birimleri", controlCount: 8 },
  { index: 15, path: ["Proje Bilgileri"], windowTitle: "ideCAD Ayarları - Proje Bilgileri", uniqueKey: "Proje Bilgileri/00_Proje Bilgileri", controlCount: 26 },
  { index: 16, path: ["Materyaller"], windowTitle: "ideCAD Ayarları - Materyaller", uniqueKey: "Materyaller/00_Materyaller", controlCount: 22 },
  { index: 17, path: ["Antet Objeleri"], windowTitle: "ideCAD Ayarları - Antet Objeleri-> Serbest Ölçülendirme Ayarları", uniqueKey: "Antet Objeleri/00_Antet Objeleri", controlCount: 67 },
  { index: 18, path: ["Antet Objeleri", "Serbest Ölçülendirme Ayarları"], windowTitle: "ideCAD Ayarları - Antet Objeleri-> Serbest Ölçülendirme Ayarları", uniqueKey: "Antet Objeleri > Serbest Ölçülendirme Ayarları/00_Serbest Ölçülendirme Ayarları", controlCount: 67 },
  { index: 19, path: ["Antet Objeleri", "Dış Ölçülendirme Ayarları"], windowTitle: "ideCAD Ayarları - Antet Objeleri-> Dış Ölçülendirme Ayarları", uniqueKey: "Antet Objeleri > Dış Ölçülendirme Ayarları/00_Dış Ölçülendirme Ayarları", controlCount: 67 },
  { index: 20, path: ["Antet Objeleri", "İç Ölçülendirme Ayarları"], windowTitle: "ideCAD Ayarları - Antet Objeleri-> İç Ölçülendirme Ayarları", uniqueKey: "Antet Objeleri > İç Ölçülendirme Ayarları/00_İç Ölçülendirme Ayarları", controlCount: 67 },
  { index: 21, path: ["Antet Objeleri", "Etiket Ayarları"], windowTitle: "ideCAD Ayarları - Antet Objeleri-> Etiket Ayarları", uniqueKey: "Antet Objeleri > Etiket Ayarları/00_Etiket Ayarları", controlCount: 29 },
  { index: 22, path: ["Antet Objeleri", "Kot Ayarları"], windowTitle: "ideCAD Ayarları - Antet Objeleri-> Kot Ayarları", uniqueKey: "Antet Objeleri > Kot Ayarları/00_Kot Ayarları", controlCount: 42 },
  { index: 23, path: ["Antet Objeleri", "Kesit Kot Ayarları"], windowTitle: "ideCAD Ayarları - Antet Objeleri-> Kesit Kot Ayarları", uniqueKey: "Antet Objeleri > Kesit Kot Ayarları/00_Kesit Kot Ayarları", controlCount: 58 },
  { index: 24, path: ["Antet Objeleri", "Açı Ölçülendirme Ayarları"], windowTitle: "ideCAD Ayarları - Antet Objeleri-> Açı Ölçülendirme Ayarları", uniqueKey: "Antet Objeleri > Açı Ölçülendirme Ayarları/00_Açı Ölçülendirme Ayarları", controlCount: 55 },
  { index: 25, path: ["Antet Objeleri", "Çap Ölçülendirme Ayarları"], windowTitle: "ideCAD Ayarları - Antet Objeleri-> Çap Ölçülendirme Ayarları", uniqueKey: "Antet Objeleri > Çap Ölçülendirme Ayarları/00_Çap Ölçülendirme Ayarları", controlCount: 55 },
  { index: 26, path: ["Betonarme Tasarım Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Genel Betonarme Ayarları", uniqueKey: "Betonarme Tasarım Ayarları/00_Betonarme Tasarım Ayarları", controlCount: 46 },
  { index: 27, path: ["Betonarme Tasarım Ayarları", "Genel Betonarme Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Genel Betonarme Ayarları", uniqueKey: "Betonarme Tasarım Ayarları > Genel Betonarme Ayarları/00_Genel Betonarme Ayarları", controlCount: 46 },
  { index: 28, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Donatı Tipleri", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi/00_Donatı Seçimi", controlCount: 16 },
  { index: 29, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Donatı Tipleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Donatı Tipleri", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Donatı Tipleri/00_Donatı Tipleri", controlCount: 16 },
  { index: 30, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Kolon"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Kolon", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Kolon/00_Kolon", controlCount: 7 },
  { index: 31, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Kiriş"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Kiriş", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Kiriş/00_Kiriş", controlCount: 7 },
  { index: 32, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Perde"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Perde", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Perde/00_Perde", controlCount: 7 },
  { index: 33, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Subasman Perdesi"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Subasman Perdesi", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Subasman Perdesi/00_Subasman Perdesi", controlCount: 7 },
  { index: 34, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Döşeme"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Döşeme", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Döşeme/00_Döşeme", controlCount: 7 },
  { index: 35, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Nervür-Kaset"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Nervür-Kaset", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Nervür-Kaset/00_Nervür-Kaset", controlCount: 7 },
  { index: 36, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Sürekli Temel"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Sürekli Temel", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Sürekli Temel/00_Sürekli Temel", controlCount: 7 },
  { index: 37, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Radye Temel"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Radye Temel", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Radye Temel/00_Radye Temel", controlCount: 7 },
  { index: 38, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Tekil Temel"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Tekil Temel", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Tekil Temel/00_Tekil Temel", controlCount: 7 },
  { index: 39, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Temel Bağ Kirişi"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Temel Bağ Kirişi", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Temel Bağ Kirişi/00_Temel Bağ Kirişi", controlCount: 7 },
  { index: 40, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Merdiven"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Merdiven", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Merdiven/00_Merdiven", controlCount: 7 },
  { index: 41, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Kabuk"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Kabuk", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Kabuk/00_Kabuk", controlCount: 7 },
  { index: 42, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Kazık"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Kazık", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Kazık/00_Kazık", controlCount: 7 },
  { index: 43, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "İstinat Duvarı"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> İstinat Duvarı", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > İstinat Duvarı/00_İstinat Duvarı", controlCount: 7 },
  { index: 44, path: ["Betonarme Tasarım Ayarları", "Donatı Seçimi", "Kuyu Temel"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Donatı Seçimi-> Kuyu Temel", uniqueKey: "Betonarme Tasarım Ayarları > Donatı Seçimi > Kuyu Temel/00_Kuyu Temel", controlCount: 7 },
  { index: 45, path: ["Betonarme Tasarım Ayarları", "Hasır Donatı Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Hasır Donatı Ayarları", uniqueKey: "Betonarme Tasarım Ayarları > Hasır Donatı Ayarları/00_Hasır Donatı Ayarları", controlCount: 26 },
  { index: 46, path: ["Betonarme Tasarım Ayarları", "Kolon Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Kolon Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > Kolon Parametreleri/00_Kolon Parametreleri", controlCount: 47 },
  { index: 47, path: ["Betonarme Tasarım Ayarları", "Kiriş Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Kiriş Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > Kiriş Parametreleri/00_Kiriş Parametreleri", controlCount: 54 },
  { index: 48, path: ["Betonarme Tasarım Ayarları", "Perde Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Perde Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > Perde Parametreleri/00_Perde Parametreleri", controlCount: 56 },
  { index: 49, path: ["Betonarme Tasarım Ayarları", "Döşeme Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Döşeme Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > Döşeme Parametreleri/00_Döşeme Parametreleri", controlCount: 42 },
  { index: 50, path: ["Betonarme Tasarım Ayarları", "Nervür-Kaset Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Nervür-Kaset Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > Nervür-Kaset Parametreleri/00_Nervür-Kaset Parametreleri", controlCount: 24 },
  { index: 51, path: ["Betonarme Tasarım Ayarları", "Tekil Temel Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Tekil Temel Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > Tekil Temel Parametreleri/00_Tekil Temel Parametreleri", controlCount: 17 },
  { index: 52, path: ["Betonarme Tasarım Ayarları", "Sürekli Temel Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Sürekli Temel Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > Sürekli Temel Parametreleri/00_Sürekli Temel Parametreleri", controlCount: 38 },
  { index: 53, path: ["Betonarme Tasarım Ayarları", "Radye Temel Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Radye Temel Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > Radye Temel Parametreleri/00_Radye Temel Parametreleri", controlCount: 38 },
  { index: 54, path: ["Betonarme Tasarım Ayarları", "İstinat Duvarı Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> İstinat Duvarı Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > İstinat Duvarı Parametreleri/00_İstinat Duvarı Parametreleri", controlCount: 29 },
  { index: 55, path: ["Betonarme Tasarım Ayarları", "Kuyu Temel Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Kuyu Temel Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > Kuyu Temel Parametreleri/00_Kuyu Temel Parametreleri", controlCount: 29 },
  { index: 56, path: ["Betonarme Tasarım Ayarları", "Merdiven Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Merdiven Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > Merdiven Parametreleri/00_Merdiven Parametreleri", controlCount: 36 },
  { index: 57, path: ["Betonarme Tasarım Ayarları", "Kazık Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Kazık Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > Kazık Parametreleri/00_Kazık Parametreleri", controlCount: 20 },
  { index: 58, path: ["Betonarme Tasarım Ayarları", "Kubbe veTonoz Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Kubbe veTonoz Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > Kubbe veTonoz Parametreleri/00_Kubbe veTonoz Parametreleri", controlCount: 15 },
  { index: 59, path: ["Betonarme Tasarım Ayarları", "Temel Bağ Kirişi Parametreleri"], windowTitle: "ideCAD Ayarları - Betonarme Tasarım Ayarları-> Temel Bağ Kirişi Parametreleri", uniqueKey: "Betonarme Tasarım Ayarları > Temel Bağ Kirişi Parametreleri/00_Temel Bağ Kirişi Parametreleri", controlCount: 24 },
  { index: 60, path: ["Betonarme Çizimler"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kalıp Planı-> Genel", uniqueKey: "Betonarme Çizimler/00_Betonarme Çizimler", controlCount: 59 },
  { index: 61, path: ["Betonarme Çizimler", "Kalıp Planı"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kalıp Planı-> Genel", uniqueKey: "Betonarme Çizimler > Kalıp Planı/00_Kalıp Planı", controlCount: 58 },
  { index: 62, path: ["Betonarme Çizimler", "Kalıp Planı", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kalıp Planı-> Genel", uniqueKey: "Betonarme Çizimler > Kalıp Planı > Genel/00_Genel", controlCount: 58 },
  { index: 63, path: ["Betonarme Çizimler", "Kalıp Planı", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kalıp Planı-> Pafta", uniqueKey: "Betonarme Çizimler > Kalıp Planı > Pafta/00_Pafta", controlCount: 32 },
  { index: 64, path: ["Betonarme Çizimler", "Kalıp Planı", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kalıp Planı-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Kalıp Planı > İleri Ayarlar/00_İleri Ayarlar", controlCount: 22 },
  { index: 65, path: ["Betonarme Çizimler", "Kalıp Planı", "Tablo Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kalıp Planı-> Tablo Ayarları", uniqueKey: "Betonarme Çizimler > Kalıp Planı > Tablo Ayarları/00_Tablo Ayarları", controlCount: 21 },
  { index: 66, path: ["Betonarme Çizimler", "Kolon Aplikasyon Planı"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kolon Aplikasyon Planı-> Genel", uniqueKey: "Betonarme Çizimler > Kolon Aplikasyon Planı/00_Kolon Aplikasyon Planı", controlCount: 101 },
  { index: 67, path: ["Betonarme Çizimler", "Kolon Aplikasyon Planı", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kolon Aplikasyon Planı-> Genel", uniqueKey: "Betonarme Çizimler > Kolon Aplikasyon Planı > Genel/00_Genel", controlCount: 101 },
  { index: 68, path: ["Betonarme Çizimler", "Kolon Aplikasyon Planı", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kolon Aplikasyon Planı-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Kolon Aplikasyon Planı > İleri Ayarlar/00_İleri Ayarlar", controlCount: 41 },
  { index: 69, path: ["Betonarme Çizimler", "Kolon Aplikasyon Planı", "Antetler"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kolon Aplikasyon Planı-> Antetler", uniqueKey: "Betonarme Çizimler > Kolon Aplikasyon Planı > Antetler/00_Antetler", controlCount: 16 },
  { index: 70, path: ["Betonarme Çizimler", "Perde & Kolon Düşey Açılımları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Perde & Kolon Düşey Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Perde & Kolon Düşey Açılımları/00_Perde & Kolon Düşey Açılımları", controlCount: 85 },
  { index: 71, path: ["Betonarme Çizimler", "Perde & Kolon Düşey Açılımları", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Perde & Kolon Düşey Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Perde & Kolon Düşey Açılımları > Genel/00_Genel", controlCount: 85 },
  { index: 72, path: ["Betonarme Çizimler", "Perde & Kolon Düşey Açılımları", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Perde & Kolon Düşey Açılımları-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Perde & Kolon Düşey Açılımları > İleri Ayarlar/00_İleri Ayarlar", controlCount: 14 },
  { index: 73, path: ["Betonarme Çizimler", "Perde & Kolon Düşey Açılımları", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Perde & Kolon Düşey Açılımları-> Pafta", uniqueKey: "Betonarme Çizimler > Perde & Kolon Düşey Açılımları > Pafta/00_Pafta", controlCount: 26 },
  { index: 74, path: ["Betonarme Çizimler", "Perde & Kolon Düşey Açılımları", "Tablo Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Perde & Kolon Düşey Açılımları-> Tablo Ayarları", uniqueKey: "Betonarme Çizimler > Perde & Kolon Düşey Açılımları > Tablo Ayarları/00_Tablo Ayarları", controlCount: 24 },
  { index: 75, path: ["Betonarme Çizimler", "Perde & Kolon Düşey Açılımları", "Antetler"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Perde & Kolon Düşey Açılımları-> Antetler", uniqueKey: "Betonarme Çizimler > Perde & Kolon Düşey Açılımları > Antetler/00_Antetler", controlCount: 16 },
  { index: 76, path: ["Betonarme Çizimler", "Kiriş Açılımları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kiriş Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Kiriş Açılımları/00_Kiriş Açılımları", controlCount: 66 },
  { index: 77, path: ["Betonarme Çizimler", "Kiriş Açılımları", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kiriş Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Kiriş Açılımları > Genel/00_Genel", controlCount: 66 },
  { index: 78, path: ["Betonarme Çizimler", "Kiriş Açılımları", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kiriş Açılımları-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Kiriş Açılımları > İleri Ayarlar/00_İleri Ayarlar", controlCount: 19 },
  { index: 79, path: ["Betonarme Çizimler", "Kiriş Açılımları", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kiriş Açılımları-> Pafta", uniqueKey: "Betonarme Çizimler > Kiriş Açılımları > Pafta/00_Pafta", controlCount: 27 },
  { index: 80, path: ["Betonarme Çizimler", "Kiriş Açılımları", "Tablo Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kiriş Açılımları-> Tablo Ayarları", uniqueKey: "Betonarme Çizimler > Kiriş Açılımları > Tablo Ayarları/00_Tablo Ayarları", controlCount: 25 },
  { index: 81, path: ["Betonarme Çizimler", "Kiriş Açılımları", "Benzer Katlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kiriş Açılımları-> Benzer Katlar", uniqueKey: "Betonarme Çizimler > Kiriş Açılımları > Benzer Katlar/00_Benzer Katlar", controlCount: 6 },
  { index: 82, path: ["Betonarme Çizimler", "Kiriş Açılımları", "Antetler"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kiriş Açılımları-> Antetler", uniqueKey: "Betonarme Çizimler > Kiriş Açılımları > Antetler/00_Antetler", controlCount: 17 },
  { index: 83, path: ["Betonarme Çizimler", "Nervür Açılımları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Nervür Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Nervür Açılımları/00_Nervür Açılımları", controlCount: 58 },
  { index: 84, path: ["Betonarme Çizimler", "Nervür Açılımları", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Nervür Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Nervür Açılımları > Genel/00_Genel", controlCount: 58 },
  { index: 85, path: ["Betonarme Çizimler", "Nervür Açılımları", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Nervür Açılımları-> Pafta", uniqueKey: "Betonarme Çizimler > Nervür Açılımları > Pafta/00_Pafta", controlCount: 33 },
  { index: 86, path: ["Betonarme Çizimler", "Nervür Açılımları", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Nervür Açılımları-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Nervür Açılımları > İleri Ayarlar/00_İleri Ayarlar", controlCount: 23 },
  { index: 87, path: ["Betonarme Çizimler", "Nervür Açılımları", "Tablo Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Nervür Açılımları-> Tablo Ayarları", uniqueKey: "Betonarme Çizimler > Nervür Açılımları > Tablo Ayarları/00_Tablo Ayarları", controlCount: 22 },
  { index: 88, path: ["Betonarme Çizimler", "Kaset Açılımları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kaset Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Kaset Açılımları/00_Kaset Açılımları", controlCount: 58 },
  { index: 89, path: ["Betonarme Çizimler", "Kaset Açılımları", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kaset Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Kaset Açılımları > Genel/00_Genel", controlCount: 58 },
  { index: 90, path: ["Betonarme Çizimler", "Kaset Açılımları", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kaset Açılımları-> Pafta", uniqueKey: "Betonarme Çizimler > Kaset Açılımları > Pafta/00_Pafta", controlCount: 33 },
  { index: 91, path: ["Betonarme Çizimler", "Kaset Açılımları", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kaset Açılımları-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Kaset Açılımları > İleri Ayarlar/00_İleri Ayarlar", controlCount: 23 },
  { index: 92, path: ["Betonarme Çizimler", "Kaset Açılımları", "Tablo Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kaset Açılımları-> Tablo Ayarları", uniqueKey: "Betonarme Çizimler > Kaset Açılımları > Tablo Ayarları/00_Tablo Ayarları", controlCount: 22 },
  { index: 93, path: ["Betonarme Çizimler", "Temel Aplikasyon Planı"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Temel Aplikasyon Planı-> Genel", uniqueKey: "Betonarme Çizimler > Temel Aplikasyon Planı/00_Temel Aplikasyon Planı", controlCount: 59 },
  { index: 94, path: ["Betonarme Çizimler", "Temel Aplikasyon Planı", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Temel Aplikasyon Planı-> Genel", uniqueKey: "Betonarme Çizimler > Temel Aplikasyon Planı > Genel/00_Genel", controlCount: 59 },
  { index: 95, path: ["Betonarme Çizimler", "Temel Aplikasyon Planı", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Temel Aplikasyon Planı-> Pafta", uniqueKey: "Betonarme Çizimler > Temel Aplikasyon Planı > Pafta/00_Pafta", controlCount: 33 },
  { index: 96, path: ["Betonarme Çizimler", "Temel Aplikasyon Planı", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Temel Aplikasyon Planı-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Temel Aplikasyon Planı > İleri Ayarlar/00_İleri Ayarlar", controlCount: 23 },
  { index: 97, path: ["Betonarme Çizimler", "Temel Aplikasyon Planı", "Tablo Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Temel Aplikasyon Planı-> Tablo Ayarları", uniqueKey: "Betonarme Çizimler > Temel Aplikasyon Planı > Tablo Ayarları/00_Tablo Ayarları", controlCount: 22 },
  { index: 98, path: ["Betonarme Çizimler", "Sürekli Temel Açılımları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Sürekli Temel Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Sürekli Temel Açılımları/00_Sürekli Temel Açılımları", controlCount: 58 },
  { index: 99, path: ["Betonarme Çizimler", "Sürekli Temel Açılımları", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Sürekli Temel Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Sürekli Temel Açılımları > Genel/00_Genel", controlCount: 58 },
  { index: 100, path: ["Betonarme Çizimler", "Sürekli Temel Açılımları", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Sürekli Temel Açılımları-> Pafta", uniqueKey: "Betonarme Çizimler > Sürekli Temel Açılımları > Pafta/00_Pafta", controlCount: 33 },
  { index: 101, path: ["Betonarme Çizimler", "Sürekli Temel Açılımları", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Sürekli Temel Açılımları-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Sürekli Temel Açılımları > İleri Ayarlar/00_İleri Ayarlar", controlCount: 23 },
  { index: 102, path: ["Betonarme Çizimler", "Sürekli Temel Açılımları", "Tablo Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Sürekli Temel Açılımları-> Tablo Ayarları", uniqueKey: "Betonarme Çizimler > Sürekli Temel Açılımları > Tablo Ayarları/00_Tablo Ayarları", controlCount: 22 },
  { index: 103, path: ["Betonarme Çizimler", "Tekil Temel Açılımları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Tekil Temel Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Tekil Temel Açılımları/00_Tekil Temel Açılımları", controlCount: 58 },
  { index: 104, path: ["Betonarme Çizimler", "Tekil Temel Açılımları", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Tekil Temel Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Tekil Temel Açılımları > Genel/00_Genel", controlCount: 58 },
  { index: 105, path: ["Betonarme Çizimler", "Tekil Temel Açılımları", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Tekil Temel Açılımları-> Pafta", uniqueKey: "Betonarme Çizimler > Tekil Temel Açılımları > Pafta/00_Pafta", controlCount: 33 },
  { index: 106, path: ["Betonarme Çizimler", "Tekil Temel Açılımları", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Tekil Temel Açılımları-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Tekil Temel Açılımları > İleri Ayarlar/00_İleri Ayarlar", controlCount: 23 },
  { index: 107, path: ["Betonarme Çizimler", "Tekil Temel Açılımları", "Tablo Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Tekil Temel Açılımları-> Tablo Ayarları", uniqueKey: "Betonarme Çizimler > Tekil Temel Açılımları > Tablo Ayarları/00_Tablo Ayarları", controlCount: 22 },
  { index: 108, path: ["Betonarme Çizimler", "Temel Bağ Kirişi Açılımları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Temel Bağ Kirişi Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Temel Bağ Kirişi Açılımları/00_Temel Bağ Kirişi Açılımları", controlCount: 58 },
  { index: 109, path: ["Betonarme Çizimler", "Temel Bağ Kirişi Açılımları", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Temel Bağ Kirişi Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > Temel Bağ Kirişi Açılımları > Genel/00_Genel", controlCount: 58 },
  { index: 110, path: ["Betonarme Çizimler", "Temel Bağ Kirişi Açılımları", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Temel Bağ Kirişi Açılımları-> Pafta", uniqueKey: "Betonarme Çizimler > Temel Bağ Kirişi Açılımları > Pafta/00_Pafta", controlCount: 33 },
  { index: 111, path: ["Betonarme Çizimler", "Temel Bağ Kirişi Açılımları", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Temel Bağ Kirişi Açılımları-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Temel Bağ Kirişi Açılımları > İleri Ayarlar/00_İleri Ayarlar", controlCount: 23 },
  { index: 112, path: ["Betonarme Çizimler", "Temel Bağ Kirişi Açılımları", "Tablo Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Temel Bağ Kirişi Açılımları-> Tablo Ayarları", uniqueKey: "Betonarme Çizimler > Temel Bağ Kirişi Açılımları > Tablo Ayarları/00_Tablo Ayarları", controlCount: 22 },
  { index: 113, path: ["Betonarme Çizimler", "Kolon-Kiriş Birleşim Bölgesi Kesiti"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kolon-Kiriş Birleşim Bölgesi Kesiti-> Genel", uniqueKey: "Betonarme Çizimler > Kolon-Kiriş Birleşim Bölgesi Kesiti/00_Kolon-Kiriş Birleşim Bölgesi Kesiti", controlCount: 58 },
  { index: 114, path: ["Betonarme Çizimler", "Kolon-Kiriş Birleşim Bölgesi Kesiti", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kolon-Kiriş Birleşim Bölgesi Kesiti-> Genel", uniqueKey: "Betonarme Çizimler > Kolon-Kiriş Birleşim Bölgesi Kesiti > Genel/00_Genel", controlCount: 58 },
  { index: 115, path: ["Betonarme Çizimler", "Kolon-Kiriş Birleşim Bölgesi Kesiti", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kolon-Kiriş Birleşim Bölgesi Kesiti-> Pafta", uniqueKey: "Betonarme Çizimler > Kolon-Kiriş Birleşim Bölgesi Kesiti > Pafta/00_Pafta", controlCount: 33 },
  { index: 116, path: ["Betonarme Çizimler", "Kolon-Kiriş Birleşim Bölgesi Kesiti", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kolon-Kiriş Birleşim Bölgesi Kesiti-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Kolon-Kiriş Birleşim Bölgesi Kesiti > İleri Ayarlar/00_İleri Ayarlar", controlCount: 23 },
  { index: 117, path: ["Betonarme Çizimler", "İstinat Duvarı Açılımları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> İstinat Duvarı Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > İstinat Duvarı Açılımları/00_İstinat Duvarı Açılımları", controlCount: 58 },
  { index: 118, path: ["Betonarme Çizimler", "İstinat Duvarı Açılımları", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> İstinat Duvarı Açılımları-> Genel", uniqueKey: "Betonarme Çizimler > İstinat Duvarı Açılımları > Genel/00_Genel", controlCount: 58 },
  { index: 119, path: ["Betonarme Çizimler", "İstinat Duvarı Açılımları", "Kalıp Planı"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> İstinat Duvarı Açılımları-> Kalıp Planı", uniqueKey: "Betonarme Çizimler > İstinat Duvarı Açılımları > Kalıp Planı/00_Kalıp Planı", controlCount: 11 },
  { index: 120, path: ["Betonarme Çizimler", "İstinat Duvarı Açılımları", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> İstinat Duvarı Açılımları-> Pafta", uniqueKey: "Betonarme Çizimler > İstinat Duvarı Açılımları > Pafta/00_Pafta", controlCount: 33 },
  { index: 121, path: ["Betonarme Çizimler", "İstinat Duvarı Açılımları", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> İstinat Duvarı Açılımları-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > İstinat Duvarı Açılımları > İleri Ayarlar/00_İleri Ayarlar", controlCount: 22 },
  { index: 122, path: ["Betonarme Çizimler", "İstinat Duvarı Açılımları", "Tablo Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> İstinat Duvarı Açılımları-> Tablo Ayarları", uniqueKey: "Betonarme Çizimler > İstinat Duvarı Açılımları > Tablo Ayarları/00_Tablo Ayarları", controlCount: 21 },
  { index: 123, path: ["Betonarme Çizimler", "Kuyu Temel Çizimleri"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kuyu Temel Çizimleri-> Genel", uniqueKey: "Betonarme Çizimler > Kuyu Temel Çizimleri/00_Kuyu Temel Çizimleri", controlCount: 56 },
  { index: 124, path: ["Betonarme Çizimler", "Kuyu Temel Çizimleri", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kuyu Temel Çizimleri-> Genel", uniqueKey: "Betonarme Çizimler > Kuyu Temel Çizimleri > Genel/00_Genel", controlCount: 56 },
  { index: 125, path: ["Betonarme Çizimler", "Kuyu Temel Çizimleri", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kuyu Temel Çizimleri-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Kuyu Temel Çizimleri > İleri Ayarlar/00_İleri Ayarlar", controlCount: 32 },
  { index: 126, path: ["Betonarme Çizimler", "Merdiven Çizimleri"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Merdiven Çizimleri-> Genel", uniqueKey: "Betonarme Çizimler > Merdiven Çizimleri/00_Merdiven Çizimleri", controlCount: 57 },
  { index: 127, path: ["Betonarme Çizimler", "Merdiven Çizimleri", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Merdiven Çizimleri-> Genel", uniqueKey: "Betonarme Çizimler > Merdiven Çizimleri > Genel/00_Genel", controlCount: 57 },
  { index: 128, path: ["Betonarme Çizimler", "Merdiven Çizimleri", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Merdiven Çizimleri-> Pafta", uniqueKey: "Betonarme Çizimler > Merdiven Çizimleri > Pafta/00_Pafta", controlCount: 32 },
  { index: 129, path: ["Betonarme Çizimler", "Merdiven Çizimleri", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Merdiven Çizimleri-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Merdiven Çizimleri > İleri Ayarlar/00_İleri Ayarlar", controlCount: 22 },
  { index: 130, path: ["Betonarme Çizimler", "Merdiven Çizimleri", "Tablo Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Merdiven Çizimleri-> Tablo Ayarları", uniqueKey: "Betonarme Çizimler > Merdiven Çizimleri > Tablo Ayarları/00_Tablo Ayarları", controlCount: 21 },
  { index: 131, path: ["Betonarme Çizimler", "Kazık Temel Çizimleri"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kazık Temel Çizimleri-> Genel", uniqueKey: "Betonarme Çizimler > Kazık Temel Çizimleri/00_Kazık Temel Çizimleri", controlCount: 50 },
  { index: 132, path: ["Betonarme Çizimler", "Kazık Temel Çizimleri", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kazık Temel Çizimleri-> Genel", uniqueKey: "Betonarme Çizimler > Kazık Temel Çizimleri > Genel/00_Genel", controlCount: 50 },
  { index: 133, path: ["Betonarme Çizimler", "Kazık Temel Çizimleri", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kazık Temel Çizimleri-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Kazık Temel Çizimleri > İleri Ayarlar/00_İleri Ayarlar", controlCount: 13 },
  { index: 134, path: ["Betonarme Çizimler", "Kazık Temel Çizimleri", "Tablo Ayarları"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kazık Temel Çizimleri-> Tablo Ayarları", uniqueKey: "Betonarme Çizimler > Kazık Temel Çizimleri > Tablo Ayarları/00_Tablo Ayarları", controlCount: 19 },
  { index: 135, path: ["Betonarme Çizimler", "Kazık Temel Çizimleri", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kazık Temel Çizimleri-> Pafta", uniqueKey: "Betonarme Çizimler > Kazık Temel Çizimleri > Pafta/00_Pafta", controlCount: 26 },
  { index: 136, path: ["Betonarme Çizimler", "Kazık Temel Çizimleri", "Antetler"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kazık Temel Çizimleri-> Antetler", uniqueKey: "Betonarme Çizimler > Kazık Temel Çizimleri > Antetler/00_Antetler", controlCount: 16 },
  { index: 137, path: ["Betonarme Çizimler", "Kubbe Çizimleri"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kubbe Çizimleri-> Genel", uniqueKey: "Betonarme Çizimler > Kubbe Çizimleri/00_Kubbe Çizimleri", controlCount: 51 },
  { index: 138, path: ["Betonarme Çizimler", "Kubbe Çizimleri", "Genel"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kubbe Çizimleri-> Genel", uniqueKey: "Betonarme Çizimler > Kubbe Çizimleri > Genel/00_Genel", controlCount: 51 },
  { index: 139, path: ["Betonarme Çizimler", "Kubbe Çizimleri", "İleri Ayarlar"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kubbe Çizimleri-> İleri Ayarlar", uniqueKey: "Betonarme Çizimler > Kubbe Çizimleri > İleri Ayarlar/00_İleri Ayarlar", controlCount: 14 },
  { index: 140, path: ["Betonarme Çizimler", "Kubbe Çizimleri", "Pafta"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kubbe Çizimleri-> Pafta", uniqueKey: "Betonarme Çizimler > Kubbe Çizimleri > Pafta/00_Pafta", controlCount: 27 },
  { index: 141, path: ["Betonarme Çizimler", "Kubbe Çizimleri", "Antetler"], windowTitle: "ideCAD Ayarları - Betonarme Çizimler-> Kubbe Çizimleri-> Antetler", uniqueKey: "Betonarme Çizimler > Kubbe Çizimleri > Antetler/00_Antetler", controlCount: 17 },
  { index: 142, path: ["Çelik Çizimleri"], windowTitle: "ideCAD Ayarları - Çelik Çizimleri-> Genel", uniqueKey: "Çelik Çizimleri/00_Çelik Çizimleri", controlCount: 75 },
  { index: 143, path: ["Çelik Çizimleri", "Genel"], windowTitle: "ideCAD Ayarları - Çelik Çizimleri-> Genel", uniqueKey: "Çelik Çizimleri > Genel/00_Genel", controlCount: 75 },
  { index: 144, path: ["Çelik Çizimleri", "Yazılar"], windowTitle: "ideCAD Ayarları - Çelik Çizimleri-> Yazılar", uniqueKey: "Çelik Çizimleri > Yazılar/00_Yazılar", controlCount: 53 },
  { index: 145, path: ["Çelik Çizimleri", "Görünüş"], windowTitle: "ideCAD Ayarları - Çelik Çizimleri-> Görünüş", uniqueKey: "Çelik Çizimleri > Görünüş/00_Görünüş", controlCount: 56 },
  { index: 146, path: ["Çelik Çizimleri", "Kat Seviyeleri"], windowTitle: "ideCAD Ayarları - Çelik Çizimleri-> Kat Seviyeleri", uniqueKey: "Çelik Çizimleri > Kat Seviyeleri/00_Kat Seviyeleri", controlCount: 37 },
  { index: 147, path: ["Çelik Çizimleri", "Antetler"], windowTitle: "ideCAD Ayarları - Çelik Çizimleri-> Antetler", uniqueKey: "Çelik Çizimleri > Antetler/00_Antetler", controlCount: 17 },
];

export const GENERAL_SETTINGS_TREE_CONTROL_ID = 1885 as const;
export const GENERAL_SETTINGS_TREE_NODE_COUNT = 147 as const;

function resolveLinkedDialogId(path: readonly string[]): string | null {
  const joined = path.join(" > ");
  if (joined === "Materyaller") return "materials-settings";
  if (joined === "Betonarme Tasarım Ayarları > Genel Betonarme Ayarları") return "rc-param-general";
  if (joined.startsWith("Betonarme Tasarım Ayarları > Donatı Seçimi")) return "rebar-pool-16";
  if (joined === "Betonarme Tasarım Ayarları > Hasır Donatı Ayarları") return "rc-param-weldedMeshSlab";
  if (joined === "Betonarme Tasarım Ayarları > Kolon Parametreleri") return "rc-param-column";
  if (joined === "Betonarme Tasarım Ayarları > Kiriş Parametreleri") return "rc-param-beam";
  if (joined === "Betonarme Tasarım Ayarları > Perde Parametreleri") return "rc-param-shearWall";
  if (joined === "Betonarme Tasarım Ayarları > Döşeme Parametreleri") return "rc-param-slab";
  if (joined === "Betonarme Tasarım Ayarları > Nervür-Kaset Parametreleri") return "rc-param-ribbedWaffle";
  if (joined === "Betonarme Tasarım Ayarları > Tekil Temel Parametreleri") return "rc-param-isolatedFoundation";
  if (joined === "Betonarme Tasarım Ayarları > Sürekli Temel Parametreleri") return "rc-param-continuousFoundation";
  if (joined === "Betonarme Tasarım Ayarları > Radye Temel Parametreleri") return "rc-param-raft";
  if (joined === "Betonarme Tasarım Ayarları > İstinat Duvarı Parametreleri") return "rc-param-retainingWall";
  if (joined === "Betonarme Tasarım Ayarları > Kuyu Temel Parametreleri") return "rc-param-caissonFoundation";
  if (joined === "Betonarme Tasarım Ayarları > Merdiven Parametreleri") return "rc-param-stair";
  if (joined === "Betonarme Tasarım Ayarları > Kazık Parametreleri") return "rc-param-pile";
  if (joined === "Betonarme Tasarım Ayarları > Kubbe veTonoz Parametreleri") return "rc-param-domeVault";
  if (joined === "Betonarme Tasarım Ayarları > Temel Bağ Kirişi Parametreleri") return "rc-param-tieBeam";
  return null;
}

function buildNodes147(): readonly GeneralSettingsTreeNode[] {
  const pathToId = new Map<string, string>();
  const result: GeneralSettingsTreeNode[] = [];

  for (const raw of RAW_GENERAL_SETTINGS_NODES_147) {
    const id = `gs-node-${String(raw.index).padStart(3, "0")}`;
    const pathKey = raw.path.join(" > ");
    pathToId.set(pathKey, id);
    const parentPathKey = raw.path.length > 1 ? raw.path.slice(0, -1).join(" > ") : null;
    const parentId = parentPathKey !== null ? (pathToId.get(parentPathKey) ?? null) : null;
    const label = raw.path[raw.path.length - 1] ?? raw.windowTitle;
    const category = raw.path[0] ?? label;
    result.push({
      index: raw.index,
      id,
      label,
      path: raw.path,
      depth: Math.max(0, raw.path.length - 1),
      parentId,
      category,
      windowTitle: raw.windowTitle,
      uniqueKey: raw.uniqueKey,
      controlCount: raw.controlCount,
      linkedDialogId: resolveLinkedDialogId(raw.path),
    });
  }

  return result;
}

export const GENERAL_SETTINGS_TREE_147: readonly GeneralSettingsTreeNode[] = buildNodes147();

export function findGeneralSettingsTreeNodeById(nodeId: string): GeneralSettingsTreeNode | null {
  return GENERAL_SETTINGS_TREE_147.find((n) => n.id === nodeId) ?? null;
}

export function buildGeneralSettingsTreeHierarchy(
  nodes: readonly GeneralSettingsTreeNode[] = GENERAL_SETTINGS_TREE_147,
): readonly GeneralSettingsTreeBranch[] {
  const childrenByParent = new Map<string | null, GeneralSettingsTreeNode[]>();
  const nodeSet = new Set(nodes.map((n) => n.id));

  for (const node of nodes) {
    const effectiveParent = node.parentId && nodeSet.has(node.parentId) ? node.parentId : null;
    const bucket = childrenByParent.get(effectiveParent);
    if (bucket) {
      bucket.push(node);
    } else {
      childrenByParent.set(effectiveParent, [node]);
    }
  }

  const buildBranch = (node: GeneralSettingsTreeNode): GeneralSettingsTreeBranch => {
    const kids = childrenByParent.get(node.id) ?? [];
    return {
      node,
      children: kids.map(buildBranch),
    };
  };

  const roots = childrenByParent.get(null) ?? [];
  return roots.map(buildBranch);
}

export const GENERAL_SETTINGS_TREE_HIERARCHY: readonly GeneralSettingsTreeBranch[] =
  buildGeneralSettingsTreeHierarchy(GENERAL_SETTINGS_TREE_147);

function normalizeTr(text: string): string {
  return text.toLocaleLowerCase("tr-TR").trim();
}

/**
 * 147 düğümlü `#1885` Genel Ayarlar ağacında Türkçe büyük/küçük harf duyarsız arama.
 * Eşleşen düğümlerin üst ebeveyn dalları otomatik görünür tutulur.
 */
export function filterGeneralSettingsTree(query: string): GeneralSettingsTreeFilterResult {
  const normalized = normalizeTr(query);
  if (!normalized) {
    return {
      query: "",
      matchedNodeIds: new Set(GENERAL_SETTINGS_TREE_147.map((n) => n.id)),
      visibleNodes: GENERAL_SETTINGS_TREE_147,
      branches: GENERAL_SETTINGS_TREE_HIERARCHY,
    };
  }

  const nodeById = new Map<string, GeneralSettingsTreeNode>();
  for (const node of GENERAL_SETTINGS_TREE_147) {
    nodeById.set(node.id, node);
  }

  const matchedNodeIds = new Set<string>();
  const visibleIdSet = new Set<string>();

  for (const node of GENERAL_SETTINGS_TREE_147) {
    const haystack = normalizeTr(`${node.path.join(" ")} ${node.windowTitle}`);
    if (haystack.includes(normalized)) {
      matchedNodeIds.add(node.id);
      let cursor: GeneralSettingsTreeNode | undefined = node;
      while (cursor) {
        visibleIdSet.add(cursor.id);
        cursor = cursor.parentId ? nodeById.get(cursor.parentId) : undefined;
      }
    }
  }

  const visibleNodes = GENERAL_SETTINGS_TREE_147.filter((n) => visibleIdSet.has(n.id));
  return {
    query: query.trim(),
    matchedNodeIds,
    visibleNodes,
    branches: buildGeneralSettingsTreeHierarchy(visibleNodes),
  };
}
