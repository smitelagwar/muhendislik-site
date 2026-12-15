import { DOCUMENT_FIELD_POLICIES } from "./belgeler-field-guidance";
import { DOCUMENT_EDITABLE_FIELDS } from "./document-field-contracts";

export type DocumentCategory = "all" | "santiye-tutanak" | "taahhutname" | "dilekce" | "sozlesme";

export interface DocumentFormField {
  key: string;
  label: string;
  placeholder?: string;
  defaultValue?: string;
  type?: "text" | "textarea" | "date";
  required?: boolean;
}

export interface DocumentItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: DocumentCategory;
  categoryLabel: string;
  badge: string;
  fileSize: string;
  downloadUrl: string;
  studioUrl: string;
  updatedAt: string;
  tags: string[];
  targetAudience: string;
  usageGuide: string;
  legalReference?: string;
  fields: DocumentFormField[];
  defaultValues: Record<string, string>;
  generatePreviewText?: (values: Record<string, string>) => string;
}

export const DOCUMENT_CATEGORIES: Array<{ id: DocumentCategory; label: string; count?: number }> = [
  { id: "all", label: "Tüm Belgeler" },
  { id: "santiye-tutanak", label: "Şantiye & Tutanaklar" },
  { id: "taahhutname", label: "Taahhütnameler" },
  { id: "sozlesme", label: "Sözleşmeler" },
  { id: "dilekce", label: "Dilekçeler & Başvurular" },
];

const imoId = "yapim-isleri-santiye-sefligi-hizmet-sozlesmesi";
const imoHints: Record<string, string> = {
  muteahhit_tc_vergi_no: "10 veya 11 hane",
  tc_kimlik_no: "11 hane",
  ucret: "Yalnızca tutar, ör. 75.000,00",
  ozel_durumlar: "Diğer maddelerle çelişmeyen özel koşullar",
  sozlesme_tarihi: "GG.AA.YYYY",
};

export const DOCUMENTS: DocumentItem[] = [
  {
    id: "beton-dokum-tutanagi",
    title: "Beton Döküm Tutanağı",
    subtitle: "Şantiye Beton Döküm & Kalite Kontrol Formu",
    description:
      "Beton dökümü sırasında e-Devlet kaynaklı onay sorunu ve şantiye gözlemlerini kayıt altına almak için düzenlenebilir tutanak formu.",
    category: "santiye-tutanak",
    categoryLabel: "Şantiye & Tutanak",
    badge: "Düzenlenebilir PDF Form",
    fileSize: "2.81 MB",
    downloadUrl: "/belgeler/beton-dokum-tutanagi.pdf",
    studioUrl: "/belgeler/beton-dokum-tutanagi",
    updatedAt: "2026",
    tags: ["beton", "döküm", "tutanak", "şantiye", "yapı denetim", "slump", "numune", "irsaliye", "kalıp", "donatı", "c30", "c35"],
    targetAudience: "Şantiye Şefleri, Yapı Denetim Mühendisleri, Saha Mühendisleri",
    usageGuide:
      "Beton dökümünden önce kalıp ve donatı teslimi tamamlandığında; döküm esnasında mikser geliş saati, slump değeri, hava sıcaklığı ve alınan numune adedi şantiye şefi, yapı denetim temsilcisi ve laboratuvar teknikeri tarafından imzalanarak dosyalanır.",
    legalReference: "TS 500 & TS EN 206 / Yapı Denetimi Uygulama Yönetmeliği",
    fields: [
      { key: "tutanak_alt_baslik", label: "Tutanak Alt Başlığı", placeholder: "Beton Dökümü Sistem Onay Sorunu" },
      { key: "tarih", label: "Tarih", placeholder: "10.08.2026", type: "text" },
      { key: "yer", label: "Şantiye Yeri", placeholder: "ANKARA İli ÇANKAYA İlçesi Örnek Mahallesi 1234 ada 56 parsel" },
      { key: "yibf", label: "YİBF No", placeholder: "1234567" },
      { key: "olay_aciklamasi", label: "Olay Açıklaması", placeholder: "Yukarıda belirtilen şantiye adresinde gerçekleştirilen beton dökümü sırasında...", type: "textarea" },
      { key: "gozlem_notlar", label: "Gözlem ve Notlar", placeholder: "Beton dökümü gerçekleştirilmiştir. E-Devlet giriş sorunu nedeniyle sistem üzerinden onay işlemi yapılamamıştır.", type: "textarea" },
      { key: "laboratuvar", label: "1. Laboratuvar", placeholder: "XYZ BETON LABORATUVARI A.Ş." },
      { key: "muteahhit", label: "2. Müteahhit", placeholder: "ABC İNŞAAT TAAHHÜT LTD. ŞTİ." },
      { key: "santiye_sefi", label: "3. Şantiye Şefi", placeholder: "İnş. Müh. Hüseyin GÜNAYDIN" },
      { key: "yapi_denetim", label: "4. Yapı Denetim", placeholder: "GÜVEN YAPI DENETİM LTD. ŞTİ." },
    ],
    defaultValues: {
      tutanak_alt_baslik: "Beton Dökümü Sistem Onay Sorunu",
      tarih: "10.08.2026",
      yer: "ANKARA İli ÇANKAYA İlçesi Örnek Mahallesi 1234 ada 56 parsel",
      yibf: "1234567",
      olay_aciklamasi:
        "Yukarıda belirtilen şantiye adresinde gerçekleştirilen beton dökümü sırasında, E-Devlet sisteminden kaynaklanan hata nedeniyle; şantiye şefi olarak beton dökümü mahallinde hazır bulunmama rağmen sistem üzerinden gerekli onay işlemi gerçekleştirilememiştir.",
      gozlem_notlar:
        "Beton dökümü gerçekleştirilmiştir. E-Devlet giriş sorunu nedeniyle sistem üzerinden onay işlemi yapılamamıştır.",
      laboratuvar: "XYZ BETON LABORATUVARI A.Ş.",
      muteahhit: "ABC İNŞAAT TAAHHÜT LTD. ŞTİ.",
      santiye_sefi: "İnş. Müh. Hüseyin GÜNAYDIN",
      yapi_denetim: "GÜVEN YAPI DENETİM LTD. ŞTİ.",
    },
    generatePreviewText: (values) =>
      "T.C. ÇEVRE, ŞEHİRCİLİK VE İKLİM DEĞİŞİKLİĞİ BAKANLIĞI\n" +
      "YAPI DENETİMİ VE ŞANTİYE BETON DÖKÜM TUTANAĞI\n\n" +
      "Tutanak Konusu : " + (values.tutanak_alt_baslik || "Beton Döküm Tutanağı") + "\n" +
      "Döküm Tarihi   : " + (values.tarih || "-") + "\n" +
      "Şantiye Yeri   : " + (values.yer || "-") + "\n" +
      "YİBF No        : " + (values.yibf || "-") + "\n\n" +
      "YAPILAN İŞLEM VE ELEMAN BİLGİSİ:\n" +
      (values.olay_aciklamasi || "Belirtilmedi") + "\n\n" +
      "GÖZLEM, SLUMP VE NUMUNE KONTROLLERİ:\n" +
      (values.gozlem_notlar || "Kalıp, donatı ve vibrasyon kontrolleri mevzuata uygun şekilde tamamlanmıştır.") + "\n\n" +
      "TARAFLAR VE İMZALAR:\n" +
      "Laboratuvar Görevlisi : " + (values.laboratuvar || "........................") + "\n" +
      "Müteahhit / Temsilci  : " + (values.muteahhit || "........................") + "\n" +
      "Şantiye Şefi         : " + (values.santiye_sefi || "........................") + "\n" +
      "Yapı Denetim Görevlisi: " + (values.yapi_denetim || "........................"),
  },
  {
    id: "santiye-sefi-taahhutnamesi",
    title: "Şantiye Şefi Taahhütnamesi",
    subtitle: "Görev Üstlenme & Yasal Sorumluluk Formu",
    description:
      "Yapı ruhsatı düzenlenmesi aşamasında ilgili idareye (Belediye veya İl Özel İdaresi) ve Yapı Denetim Kuruluşu'na sunulması zorunlu olan resmî şantiye şefliği taahhütname belgesi.",
    category: "taahhutname",
    categoryLabel: "Taahhütname",
    badge: "Düzenlenebilir PDF Form",
    fileSize: "2.20 MB",
    downloadUrl: "/belgeler/santiye-sefi-taahhutnamesi.pdf",
    studioUrl: "/belgeler/santiye-sefi-taahhutnamesi",
    updatedAt: "2026",
    tags: ["şantiye şefi", "taahhütname", "ruhsat", "belediye", "yapı denetim", "mimarlar odası", "imo", "yibf", "imar"],
    targetAudience: "Şantiye Şefleri, Mimarlar, İnşaat Mühendisleri, Yapı Müteahhitleri",
    usageGuide:
      "Şantiye şefliği üstlenilen yapının ruhsat alma sürecinde eksiksiz doldurulup ıslak/elektronik imza ile belediye imar müdürlüğüne ve yapı denetim firmasına teslim edilir.",
    legalReference: "3194 Sayılı İmar Kanunu & Şantiye Şefleri Hakkında Yönetmelik",
    fields: [
      { key: "santiye_sefi_ad_soyad", label: "Şantiye Şefi Adı Soyadı", placeholder: "Örn: Hüseyin GÜNAYDIN" },
      { key: "unvan", label: "Meslek / Unvan", placeholder: "Örn: İnşaat Mühendisi" },
      { key: "oda_sicil_no", label: "Oda Sicil Numarası", placeholder: "Örn: 12345" },
      { key: "tc_kimlik_no", label: "T.C. Kimlik Numarası", placeholder: "Örn: 11111111110" },
      { key: "telefon", label: "İletişim Telefonu", placeholder: "Örn: 0566 666 66 66" },
      { key: "adres", label: "Tebligat Adresi", placeholder: "Örn: Örnek Mah. Mühendisler Cad. No:1/A Çankaya/Ankara" },
      { key: "il_ilce", label: "Yapının Bulunduğu İl / İlçe", placeholder: "Örn: ANKARA / ÇANKAYA" },
      { key: "ilgili_idare", label: "İlgili İdare (Belediye / Özel İdare)", placeholder: "Örn: ÇANKAYA BELEDİYESİ" },
      { key: "pafta_ada_parsel", label: "Pafta / Ada / Parsel Bilgisi", placeholder: "Örn: Pafta: 12, Ada: 345, Parsel: 6" },
      { key: "yapi_adresi", label: "Yapı Adresi", placeholder: "Örn: Örnek Mah. Yapı Cad. No:10 Çankaya / ANKARA" },
      { key: "yapi_sahibi", label: "Yapı Sahibi (Gerçek/Tüzel Kişi)", placeholder: "Örn: ABC YAPI İNŞAAT LTD. ŞTİ." },
      { key: "yapi_sahibi_adresi", label: "Yapı Sahibi Adresi", placeholder: "Örn: Çankaya / ANKARA" },
      { key: "tarih", label: "Taahhüt Tarihi", placeholder: "Örn: 16.08.2026" },
      { key: "unvan_imza", label: "İmza Alanı Unvanı", placeholder: "Örn: İNŞAAT MÜHENDİSİ" },
    ],
    defaultValues: {
      santiye_sefi_ad_soyad: "Hüseyin GÜNAYDIN",
      unvan: "İNŞAAT MÜHENDİSİ",
      oda_sicil_no: "12345",
      tc_kimlik_no: "11111111110",
      telefon: "0566 666 66 66",
      adres: "Örnek Mah. Mühendisler Cad. No:1/A Çankaya / ANKARA",
      il_ilce: "ANKARA / ÇANKAYA",
      ilgili_idare: "ÇANKAYA BELEDİYESİ",
      pafta_ada_parsel: "Pafta: 12, Ada: 345, Parsel: 6",
      yapi_adresi: "Örnek Mah. Yapı Cad. No:10 Çankaya / ANKARA",
      yapi_sahibi: "ABC YAPI İNŞAAT LTD. ŞTİ.",
      yapi_sahibi_adresi: "Çankaya / ANKARA",
      tarih: "16.08.2026",
      unvan_imza: "İNŞAAT MÜHENDİSİ",
    },
    generatePreviewText: (values) =>
      ((values.ilgili_idare || "İLGİLİ BELEDİYE BAŞKANLIĞI").toLocaleUpperCase("tr-TR")) + "\n" +
      "İMAR VE ŞEHİRCİLİK MÜDÜRLÜĞÜ'NE\n\n" +
      "ŞANTİYE ŞEFLİĞİ TAAHHÜTNAMESİ\n\n" +
      "Yapı Sahibi      : " + (values.yapi_sahibi || "-") + "\n" +
      "Yapı Adresi      : " + (values.yapi_adresi || "-") + "\n" +
      "Tapu Kaydı       : " + (values.pafta_ada_parsel || "-") + " (" + (values.il_ilce || "-") + ")\n\n" +
      "Yukarıda tapu kaydı ve adresi belirtilen inşaatın şantiye şefliği görevini 3194 sayılı İmar Kanunu, Şantiye Şefleri Hakkında Yönetmelik ve ilgili mevzuat hükümleri uyarınca üstlendiğimi; yapının ruhsat ve eklerine, fen ve sanat kurallarına, iş sağlığı ve güvenliği şartlarına uygun olarak yürütülmesinden sorumlu olacağımı beyan ve taahhüt ederim.\n\n" +
      "ŞANTİYE ŞEFİ BİLGİLERİ:\n" +
      "Adı Soyadı       : " + (values.santiye_sefi_ad_soyad || "........................") + "\n" +
      "Unvanı / Mesleği : " + (values.unvan || "-") + "\n" +
      "Oda Sicil No     : " + (values.oda_sicil_no || "-") + "\n" +
      "T.C. Kimlik No   : " + (values.tc_kimlik_no || "-") + "\n" +
      "Telefon          : " + (values.telefon || "-") + "\n" +
      "Adres            : " + (values.adres || "-") + "\n" +
      "Tarih            : " + (values.tarih || "-") + "\n\n" +
      "İmza:",
  },
  {
    id: "santiye-sefi-istifa-dilekcesi",
    title: "Şantiye Şefi İstifa Dilekçesi",
    subtitle: "Resmî Görevden Ayrılma & İdareye Bildirim Dilekçesi",
    description:
      "Şantiye şefliği görevinden çekilme / istifa halinde; 3194 sayılı İmar Kanunu ve Şantiye Şefleri Hakkında Yönetmelik gereği ilgili belediyeye veya il müdürlüğüne sunulan yasal dilekçe şablonu.",
    category: "dilekce",
    categoryLabel: "Dilekçe & Başvuru",
    badge: "Düzenlenebilir PDF Form",
    fileSize: "3.92 MB",
    downloadUrl: "/belgeler/santiye-sefi-istifa-dilekcesi.pdf",
    studioUrl: "/belgeler/santiye-sefi-istifa-dilekcesi",
    updatedAt: "2026",
    tags: ["şantiye şefi", "istifa", "dilekçe", "belediye", "yapı kontrol", "imar kanunu", "görevden ayrılma", "ayrılış"],
    targetAudience: "Şantiye Şefleri, Mühendisler, Mimarlar",
    usageGuide:
      "Görevden ayrılma tarihi itibarıyla noter ihtarnamesi veya doğrudan idare evrak kayıt biriminden tarih-sayı alınarak ilgili idareye teslim edilmeli; bir kopyası da Yapı Denetim Kuruluşu'na iletilmelidir.",
    legalReference: "Şantiye Şefleri Hakkında Yönetmelik Madde 7/4",
    fields: [
      { key: "hitap_1", label: "İlgili Belediye / İdare", placeholder: "Örn: BELEDİYE BAŞKANLIĞINA" },
      { key: "hitap_2", label: "İlgili Birim / İlçe", placeholder: "Örn: ÇANKAYA" },
      { key: "ana_paragraf", label: "İstifa & Proje Açıklama Metni", placeholder: "Örn: Arsa sahibi ABC İNŞAAT adına kayıtlı, Ankara ili, Çankaya ilçesi, Örnek Mahallesi, 1234 ada 56 parselde bulunan...", type: "textarea" },
      { key: "sonuc_cumlesi", label: "Sonuç & Talep Cümlesi", placeholder: "Örn: İstifa ettiğimi bildirir, gereğinin yapılmasını dilerim." },
      { key: "tarih", label: "Dilekçe Tarihi", placeholder: "Örn: 29.12.2025" },
      { key: "unvan", label: "Şantiye Şefi Unvanı", placeholder: "Örn: İNŞAAT MÜHENDİSİ" },
      { key: "ad_soyad", label: "Şantiye Şefi Adı Soyadı", placeholder: "Örn: HÜSEYİN GÜNAYDIN" },
      { key: "tc_deger", label: "T.C. Kimlik Numarası", placeholder: "Örn: 11111111110" },
      { key: "iletisim_deger", label: "İletişim Telefonu", placeholder: "Örn: 0566 666 66 66" },
      { key: "adres_deger", label: "Tebligat Adresi", placeholder: "Örn: Örnek Mah. İnşaat Cad. No:12/4 Çankaya / ANKARA", type: "textarea" },
    ],
    defaultValues: {
      hitap_1: "BELEDİYE BAŞKANLIĞINA",
      hitap_2: "ÇANKAYA",
      ana_paragraf:
        "Arsa sahibi ABC İNŞAAT adına kayıtlı, Ankara ili, Çankaya ilçesi,\nÖrnek Mahallesi, 1234 ada 56 parselde bulunan inşaatta üstlenmiş olduğum\nşantiye şefliği görevimden, gördüğüm lüzum üzerine bu tarihten itibaren\nistifa ediyorum.",
      sonuc_cumlesi: "İstifa ettiğimi bildirir, gereğinin yapılmasını dilerim.",
      tarih: "29.12.2025",
      unvan: "İNŞAAT MÜHENDİSİ",
      ad_soyad: "HÜSEYİN GÜNAYDIN",
      tc_deger: "11111111110",
      iletisim_deger: "0566 666 66 66",
      adres_deger: "Örnek Mah. İnşaat Cad. No:12/4 Çankaya / ANKARA",
    },
    generatePreviewText: (values) =>
      ((values.hitap_1 || "BELEDİYE BAŞKANLIĞI").toLocaleUpperCase("tr-TR")) + "\n" +
      (values.hitap_2 || "ÇANKAYA") + "\n\n" +
      "KONU: Şantiye Şefliği Görevinden İstifa Bildirimi\n\n" +
      (values.ana_paragraf || "İlgili parseldeki inşaatın şantiye şefliği görevinden gördüğüm lüzum üzerine istifa etmiş bulunmaktayım.") + "\n\n" +
      (values.sonuc_cumlesi || "Gereğinin yapılmasını saygılarımla arz ve talep ederim.") + "\n\n" +
      "Tarih: " + (values.tarih || "-") + "\n\n" +
      "ŞANTİYE ŞEFİ:\n" +
      "Unvanı        : " + (values.unvan || "-") + "\n" +
      "Adı Soyadı   : " + (values.ad_soyad || "........................") + "\n" +
      "T.C. No      : " + (values.tc_deger || "-") + "\n" +
      "İletişim     : " + (values.iletisim_deger || "-") + "\n" +
      "Adres        : " + (values.adres_deger || "-") + "\n\n" +
      "İmza:",
  },
  {
    id: "insaat-ruhsati-dilekcesi",
    title: "İnşaat Ruhsatı Dilekçesi",
    subtitle: "Yapı Ruhsatı Başvuru & İdareye Talep Dilekçesi",
    description:
      "Arsa veya yapı sahiplerinin, belediye veya il özel idaresine yeni inşaat yapmak amacıyla yapı ruhsatı düzenlenmesi talebiyle sundukları resmi başvuru dilekçesi.",
    category: "dilekce",
    categoryLabel: "Dilekçe & Başvuru",
    badge: "Düzenlenebilir PDF Form",
    fileSize: "1.67 MB",
    downloadUrl: "/belgeler/insaat-ruhsati-dilekcesi.pdf",
    studioUrl: "/belgeler/insaat-ruhsati-dilekcesi",
    updatedAt: "2026",
    tags: ["inşaat ruhsatı", "yapı ruhsatı", "dilekçe", "belediye", "imar", "ada", "parsel", "yapı sahibi", "ruhsat başvurusu"],
    targetAudience: "Yapı Sahipleri, Arsa Sahipleri, Müteahhitler, Mimarlar, İnşaat Mühendisleri",
    usageGuide:
      "Tapu kaydı, imar çapı ve onaylı projeler hazırlandıktan sonra ilgili belediyenin İmar ve Şehircilik Müdürlüğüne ıslak imzalı veya e-devlet üzerinden evrak kayda verilmek üzere düzenlenir.",
    legalReference: "3194 Sayılı İmar Kanunu Madde 21 & 22 / Planlı Alanlar İmar Yönetmeliği",
    fields: [
      { key: "tarih", label: "Dilekçe Tarihi", placeholder: "Örn: 08.12.2023" },
      { key: "belediye_adi", label: "İlgili Belediye / İdare", placeholder: "Örn: ÇANKAYA BELEDİYESİ" },
      { key: "mudurluk_adi", label: "İlgili Birim / Müdürlük", placeholder: "Örn: İmar ve Şehircilik Müdürlüğüne" },
      { key: "ana_metin", label: "Talep ve Parsel Bilgileri Metni", placeholder: "Örn: İlçenin Örnek Mahallesi 1234 ada, 56 numaralı parselime...", type: "textarea" },
      { key: "ad_soyad", label: "Dilekçe Sahibi Adı Soyadı", placeholder: "Örn: Hüseyin GÜNAYDIN" },
      { key: "unvan", label: "Başvuru Sıfatı", placeholder: "Örn: Yapı Sahibi" },
      { key: "adres", label: "Adres Bilgisi", placeholder: "Örn: Adres: Örnek Mah. Mühendisler Cad. No:24/6 Çankaya / ANKARA", type: "textarea" },
      { key: "tel", label: "Telefon Numarası", placeholder: "Örn: Tel: 0566 666 66 66" },
    ],
    defaultValues: {
      tarih: "08.12.2023",
      belediye_adi: "ÇANKAYA BELEDİYESİ",
      mudurluk_adi: "İmar ve Şehircilik Müdürlüğüne",
      ana_metin:
        "           İlçenin Örnek Mahallesi 1234 ada, 56 numaralı parselime yeni inşaat yapmak istiyorum, Yapı ruhsatının düzenlenerek tarafıma verilmesini arz ederim.",
      ad_soyad: "Hüseyin GÜNAYDIN",
      unvan: "Yapı Sahibi",
      adres: "Adres: Örnek Mah. Mühendisler Cad. No:24/6\nÇankaya / ANKARA",
      tel: "Tel: 0566 666 66 66",
    },
    generatePreviewText: (values) =>
      "                                                                                                          " + (values.tarih || "-") + "\n\n" +
      ((values.belediye_adi || "BELEDİYE BAŞKANLIĞI").toLocaleUpperCase("tr-TR")) + "\n" +
      (values.mudurluk_adi || "İmar ve Şehircilik Müdürlüğüne") + "\n\n" +
      (values.ana_metin || "Yeni inşaat yapmak istiyorum, yapı ruhsatının düzenlenerek tarafıma verilmesini arz ederim.") + "\n\n" +
      "                                                " + (values.ad_soyad || "........................") + "\n" +
      "                                                " + (values.unvan || "Yapı Sahibi") + "\n\n" +
      (values.adres || "-") + "\n\n" +
      (values.tel || "-"),
  },
  {
    id: imoId,
    title: "Yapım İşleri Şantiye Şefliği Hizmet Sözleşmesi",
    subtitle: "İMO · TS.01.01.00 · 3 sayfa",
    description: "İMO’nun 10 Aralık 2026 tarihli tip sözleşmesi. Üç sayfadaki 21 alanı doldurup imzaya hazır PDF indirin.",
    category: "sozlesme",
    categoryLabel: "İMO · TS.01.01.00",
    badge: "Düzenlenebilir PDF Form",
    fileSize: "116 KB",
    downloadUrl: "/belgeler/imo-ts-01-01-00.pdf",
    studioUrl: `/belgeler/${imoId}`,
    updatedAt: "2026-12-10",
    tags: ["sözleşme", "şantiye şefi", "müteahhit", "İMO", "TMMOB", "TS.01.01.00", "iş akdi"],
    targetAudience: "İnşaat mühendisleri ve yapı müteahhitleri",
    usageGuide: "Tarafları, işyerini, brüt ücreti ve özel koşulları girin. İmzadan önce tarih, nüsha sayısı ve imza adlarını kontrol edin.",
    legalReference: "TMMOB İnşaat Mühendisleri Odası · TS.01.01.00",
    fields: DOCUMENT_EDITABLE_FIELDS[imoId].map((key) => {
      const policy = DOCUMENT_FIELD_POLICIES[imoId][key];
      return { key, label: policy.label, placeholder: imoHints[key],
        type: "multiline" in policy ? "textarea" : "text" };
    }),
    defaultValues: Object.fromEntries(DOCUMENT_EDITABLE_FIELDS[imoId].map(key => [key, ""])),
  },
  {
    id: "santiye-sefi-sozlesmesi",
    title: "Şantiye Şefi Hizmet Sözleşmesi",
    subtitle: "Müteahhit ↔ Şantiye Şefi 2 Sayfalı Hizmet Akdi",
    description:
      "Yapı müteahhidi ile şantiye şefi arasında imzalanan resmi hizmet sözleşmesi. Taraf, işyeri, YİBF ve tapu bilgilerini tek panelden düzenleyip 2 sayfalı PDF olarak indirin.",
    category: "sozlesme",
    categoryLabel: "Sözleşme",
    badge: "Düzenlenebilir PDF Form",
    fileSize: "1.18 MB",
    downloadUrl: "/belgeler/santiye-sefi-sozlesmesi.pdf",
    studioUrl: "/belgeler/santiye-sefi-sozlesmesi",
    updatedAt: "2026",
    tags: ["sözleşme", "hizmet akdi", "şantiye şefi", "müteahhit", "ücret", "iş akdi", "yapı denetim", "yasal"],
    targetAudience: "Şantiye Şefleri, Yapı Müteahhitleri, İnşaat Mühendisleri",
    usageGuide:
      "Yapı müteahhidi ile şantiye şefi atanmadan önce veya atama sürecinde doldurulur. Tarafların unvanı, işyeri adresi, aylık brüt ücret ve sözleşme tarihi girilir; 2 nüsha olarak çıktı alınıp her iki tarafça imzalanır.",
    legalReference: "4708 sayılı Yapı Denetimi Hakkında Kanun / Şantiye Şefi Yönetmeliği",
    fields: [
      { key: "muteahhit_unvan", label: "Yapı Müteahhidi Unvanı", placeholder: "ABC İNŞAAT" },
      { key: "santiye_sefi_ad", label: "Şantiye Şefi Adı Soyadı", placeholder: "HÜSEYİN GÜNAYDIN" },
      { key: "il", label: "İl", placeholder: "YOZGAT" },
      { key: "ilce", label: "İlçe", placeholder: "AKDAĞMADENİ" },
      { key: "adres", label: "Açık Adres", placeholder: "-" },
      { key: "yibf", label: "YİBF No", placeholder: "-" },
      { key: "pafta", label: "Pafta", placeholder: "-" },
      { key: "mahalle", label: "Mahalle", placeholder: "EMEK MAHALLESİ" },
      { key: "ada", label: "Ada", placeholder: "666" },
      { key: "parsel", label: "Parsel", placeholder: "66" },
      { key: "ucret", label: "Aylık Brüt Ücret", placeholder: "40.000,00 TL" },
      { key: "sozlesme_tarihi", label: "Sözleşme Tarihi", placeholder: "01.05.2026" },
      { key: "santiye_sefi_imza_adi", label: "Şantiye Şefi İmza Adı", placeholder: "Hüseyin GÜNAYDIN" },
      { key: "muteahhit_imza_unvan", label: "Müteahhit İmza Unvanı", placeholder: "ABC İNŞAAT" },
    ],
    defaultValues: {
      muteahhit_unvan: "ABC İNŞAAT",
      santiye_sefi_ad: "HÜSEYİN GÜNAYDIN",
      il: "YOZGAT",
      ilce: "AKDAĞMADENİ",
      adres: "-",
      yibf: "-",
      pafta: "-",
      mahalle: "EMEK MAHALLESİ",
      ada: "666",
      parsel: "66",
      ucret: "40.000,00 TL",
      sozlesme_tarihi: "01.05.2026",
      santiye_sefi_imza_adi: "Hüseyin GÜNAYDIN",
      muteahhit_imza_unvan: "ABC İNŞAAT",
    },
    generatePreviewText: (values) =>
      "ŞANTİYE ŞEFLİĞİ HİZMET SÖZLEŞMESİ\n\n" +
      "MADDE 1- " + (values.muteahhit_unvan || "...") + " isimli/unvanlı Yapı Müteahhidi ile Şantiye Şefi olarak " + (values.santiye_sefi_ad || "...") + " arasında sözleşme düzenlenmiştir.\n\n" +
      "MADDE 2- İşyeri: " + (values.il || "-") + " ili, " + (values.ilce || "-") + " ilçesi, " + (values.adres || "-") + ", " + (values.mahalle || "-") + ", " + (values.ada || "-") + " ada, " + (values.parsel || "-") + " parsel. YİBF: " + (values.yibf || "-") + ", pafta: " + (values.pafta || "-") + "\n\n" +
      "MADDE 5- Aylık Brüt Ücret: " + (values.ucret || "-") + "\n\n" +
      "MADDE 8- Tarih: " + (values.sozlesme_tarihi || "-") + ", 2 nüsha olarak düzenlenmiştir.",
  },
];

export function getDocuments(): DocumentItem[] {
  return DOCUMENTS;
}

export function getDocumentById(id: string): DocumentItem | undefined {
  return DOCUMENTS.find((doc) => doc.id === id);
}

export function getDocumentsByCategory(category: DocumentCategory): DocumentItem[] {
  if (category === "all") {
    return DOCUMENTS;
  }
  return DOCUMENTS.filter((doc) => doc.category === category);
}
