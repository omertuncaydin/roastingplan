// CoffeeNutz egitim-takvimi-schema.js  v2026-12-31a
// Sync-free Course + CourseInstance JSON-LD for coffeenutz.net. Three modes, decided by the URL:
//   /pages/sca-egitim-takvimi      -> ItemList of all 10 SCA courses with their live cohorts
//   /products/<course handle>      -> that single Course with its live cohorts
//   /pages/<landing handle>        -> language-specific landing page: fills the live next-cohort
//                                     dates and prices into [data-cn] placeholders, then injects
//                                     the Course + EducationEvent JSON-LD for that language
// Anything else (coffee products, other pages) -> does nothing.
//
// Instances come from the public-trainings feed (the Trainings sheet); prices AND availability come
// from Shopify's own product JSON, so no date, price or stock claim on the site is ever typed by hand.
// v2026-09-28a: availability is never asserted blindly. A cohort is InStock only when its Shopify
// variant (matched by the date in the variant title) is purchasable, SoldOut when that variant is
// out of stock, and omitted when no variant matches. A course is InStock only with such a cohort,
// OutOfStock when Shopify says the whole product is unavailable, omitted otherwise. Cohort offers
// deep-link to their variant (?variant=id).
// Replaces: the May-2026 ItemList block and the per-product Course blocks in theme.liquid.
// v2026-11-28a: SCA Brewing F+I and SCA Brewing Pro added (courses 8 and 9).
// v2026-12-31a: SCA CTechP Water Foundation added (course 10).
//
// Include from theme.liquid:
//   {% if page.handle == 'sca-egitim-takvimi' or page.handle == 'sca-roasting-course-in-english-izmir' or template.name == 'product' %}
//     <script src="https://guide.coffeenutz.net/egitim-takvimi-schema.js" charset="utf-8" defer></script>
//   {% endif %}
(async function () {
  const FEED = "https://efjvfggwnhqkunjvoyjb.supabase.co/functions/v1/public-trainings";
  const SITE = "https://www.coffeenutz.net";
  const PAGE = SITE + "/pages/sca-egitim-takvimi";

  // Evergreen course facts. Change only when a course is added or renamed.
  // Keys = the exact training names used in the Trainings sheet / public feed.
  const COURSES = {
    "Q Grader Sertifikasyon": {
      handle: "q-grader", code: "SCA-Q-GRADER",
      name: "SCA Q Grader Sertifikasyon Programı",
      trName: "SCA Q Grader Sertifikasyon Programı",
      description: "Coffee Quality Institute'tan SCA'ya devredilen Q Grader sertifikasyon programı. 6 gün, 8 pratik sınav + 1 yazılı sınav. Başarıyla tamamlayan adaylar 3 yıllık geçerli Q Grader lisansı kazanır.",
      credential: "SCA Q Grader Lisansı (3 yıl geçerli)",
      enUrl: SITE + "/pages/q-grader-english",
    },
    "SCA Barista F+I": {
      handle: "sca-barista-foundation-intermediate", code: "SCA-BARISTA-FI",
      name: "SCA Barista Foundation + Intermediate",
      trName: "Barista Eğitimi (SCA Barista Skills: Foundation + Intermediate)",
      description: "SCA Coffee Skills programının barista kolunda 3 günlük Foundation + Intermediate seviyesi: espresso ekstraksiyonu, süt teknikleri, makine kalibrasyonu ve servis akışı.",
      credential: "SCA Coffee Skills Barista Foundation + Intermediate Digital Certificate",
    },
    "SCA Barista Pro": {
      handle: "barista-professional", code: "SCA-BARISTA-PRO",
      name: "SCA Barista Professional",
      trName: "Barista Eğitimi (SCA Barista Skills: Professional)",
      description: "SCA Coffee Skills Barista Professional 3 günlük blok. Foundation + Intermediate'i tamamlamış öğrenciler için ileri seviye espresso, süt ve servis pratiği.",
      credential: "SCA Coffee Skills Barista Professional Digital Certificate",
      prereq: "SCA Coffee Skills Barista Foundation + Intermediate",
    },
    "SCA Sensory F+I": {
      handle: "sca-sensory-skills-foundation-intermediate", code: "SCA-SENSORY-FI",
      name: "SCA Sensory Skills Foundation + Intermediate",
      trName: "Duyusal Analiz Eğitimi (SCA Sensory Skills: Foundation + Intermediate)",
      description: "3 günlük SCA Sensory Skills Foundation + Intermediate. Tat ve koku algısının kalibrasyonu, SCA cupping form pratiği, duyusal sınama metodolojisi.",
      credential: "SCA Coffee Skills Sensory Foundation + Intermediate Digital Certificate",
    },
    "SCA Sensory Pro": {
      handle: "sca-sensory-skills-professional", code: "SCA-SENSORY-PRO",
      name: "SCA Sensory Skills Professional",
      trName: "Duyusal Analiz Eğitimi (SCA Sensory Skills: Professional)",
      description: "3 günlük SCA Sensory Skills Professional, F+I haftasının ardından. Yedi günlük tam Sensory bloğunu tek seyahatte tamamlayanlar için.",
      credential: "SCA Coffee Skills Sensory Professional Digital Certificate",
      prereq: "SCA Coffee Skills Sensory Foundation + Intermediate",
    },
    "SCA Roasting F+I": {
      handle: "roasting-foundation-intermediate", code: "SCA-ROASTING-FI",
      name: "SCA Coffee Roasting Foundation + Intermediate",
      trName: "Kahve Kavurma Eğitimi (SCA Roasting: Foundation + Intermediate)",
      description: "İzmir'de SCA sertifikalı kahve kavurma eğitimi. 4 günlük uygulamalı SCA Roasting Foundation + Intermediate programı: yeşil çekirdek değerlendirmesi, kavurma profili tasarımı, kavurma hatalarının teşhisi.",
      credential: "SCA Coffee Skills Roasting Foundation + Intermediate Digital Certificate",
    },
    "SCA Roasting Pro": {
      handle: "roasting-professional", code: "SCA-ROASTING-PRO",
      name: "SCA Coffee Roasting Professional",
      trName: "Kahve Kavurma Eğitimi (SCA Roasting: Professional)",
      description: "3 günlük SCA Coffee Roasting Professional, F+I bloğunun ardından. İleri profil tasarımı, tekrarlanabilirlik ve üretim kavurması pratiği.",
      credential: "SCA Coffee Skills Roasting Professional Digital Certificate",
      prereq: "SCA Coffee Skills Roasting Foundation + Intermediate",
    },
    "SCA Brewing F+I": {
      handle: "sca-brewing-foundation-intermediate", code: "SCA-BREWING-FI",
      name: "SCA Brewing Foundation + Intermediate",
      trName: "Kahve Demleme Eğitimi (SCA Brewing: Foundation + Intermediate)",
      description: "3 günlük SCA Brewing Foundation + Intermediate. Öğütme ve demleme yöntemleri, ekstraksiyon ve yoğunluk (TDS) ölçümü, SCA Brewing Control Chart pratiği, demleme suyunun temel özellikleri.",
      credential: "SCA Coffee Skills Brewing Foundation + Intermediate Digital Certificate",
    },
    "SCA Brewing Pro": {
      handle: "sca-brewing-professional", code: "SCA-BREWING-PRO",
      name: "SCA Brewing Professional",
      trName: "Kahve Demleme Eğitimi (SCA Brewing: Professional)",
      description: "3 günlük SCA Brewing Professional. Foundation + Intermediate'i tamamlamış öğrenciler için ileri seviye ekstraksiyon ve yoğunluk hesapları, su kimyası ve demleme parametrelerinin kontrolü.",
      credential: "SCA Coffee Skills Brewing Professional Digital Certificate",
      prereq: "SCA Coffee Skills Brewing Foundation + Intermediate",
    },
    "SCA CTechP Water Foundation": {
      handle: "sca-ctechp-water-preventive-maintenance-foundation", code: "SCA-CTECHP-WATER-F",
      name: "SCA CTechP Water & Preventive Maintenance Foundation",
      trName: "Su ve Önleyici Bakım Eğitimi (SCA CTechP: Foundation)",
      description: "1 günlük SCA Coffee Technicians Program (CTechP) Water & Preventive Maintenance Foundation. Suyun temel özellikleri ve ölçümü, kireç ve korozyon, filtrasyon seçenekleri ve espresso makinesi ile değirmenlerde önleyici bakım rutinleri.",
      credential: "SCA Coffee Technicians Program Water & Preventive Maintenance Foundation Digital Certificate",
    },
  };
  const ORDER = ["Q Grader Sertifikasyon", "SCA Barista F+I", "SCA Barista Pro", "SCA Sensory F+I", "SCA Sensory Pro", "SCA Roasting F+I", "SCA Roasting Pro", "SCA Brewing F+I", "SCA Brewing Pro", "SCA CTechP Water Foundation"];

  // Language-specific landing pages. Placeholders in the page HTML carry data-cn="..." and get filled live:
  //   next-fi / next-pro (EN date range), next-fi-ru / next-pro-ru (RU), price-fi / price-pro (TRY from Shopify),
  //   price-fi-eur / price-pro-eur (EUR via ECB rate, omitted if unavailable), cal (link text stays, href set)
  const LANDINGS = {
    "sca-roasting-course-in-english-izmir": {
      course: "SCA Roasting F+I", pro: "SCA Roasting Pro", lang: "en",
      name: "SCA Roasting Certification, Foundation + Intermediate (in English)",
      description: "Official SCA Roasting Foundation and Intermediate certification in 4 days, taught in English at a working roastery in İzmir. Exam fees, certificates, meals and lab time included.",
    },
  };

  const PROVIDER = { "@type": "Organization", "name": "CoffeeNutz", "url": SITE, "sameAs": ["https://www.instagram.com/coffeenutznet"] };
  const LOCATION = { "@type": "Place", "name": "CoffeeNutz İzmir Atölye", "address": { "@type": "PostalAddress", "streetAddress": "Barbaros Mah. 333 Sk. No: 11", "addressLocality": "İzmir", "addressCountry": "TR" } };
  const INSTRUCTOR = { "@type": "Person", "name": "Ömer Aydın", "jobTitle": "SCA Authorised Trainer (AST) ve Türkçe Q Instructor", "url": SITE + "/pages/about-omer" };

  // ---- which page are we on? (tolerates /en/ style locale prefixes) ----
  const path = location.pathname;
  const isCalendar = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?pages\/sca-egitim-takvimi\/?$/i.test(path);
  const pm = path.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?products\/([a-z0-9-]+)/i);
  const productKey = pm ? ORDER.find((k) => COURSES[k].handle === pm[1].toLowerCase()) : null;
  const lm = path.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?pages\/([a-z0-9-]+)\/?$/i);
  const landing = lm && LANDINGS[lm[1].toLowerCase()] ? LANDINGS[lm[1].toLowerCase()] : null;
  const landingUrl = landing ? SITE + "/pages/" + lm[1].toLowerCase() : "";
  if (!isCalendar && !productKey && !landing) return;

  let trainings = [];
  try {
    const r = await fetch(FEED, { cache: "no-store" });
    if (!r.ok) return;
    trainings = (await r.json()).trainings || [];
  } catch (_) { return; } // no feed, no schema: never inject a stale one

  // Shopify's public product JSON (same origin on coffeenutz.net): price, availability and the
  // variants, whose titles carry the class dates ("13 - 16 Ekim 2026 (Sertifikalar dahil)").
  // Missing or unreadable = null, and every claim that would depend on it is omitted.
  const MON = { ocak:1, subat:2, mart:3, nisan:4, mayis:5, haziran:6, temmuz:7, agustos:8, eylul:9, ekim:10, kasim:11, aralik:12,
    january:1, february:2, march:3, april:4, may:5, june:6, july:7, august:8, september:9, october:10, november:11, december:12,
    jan:1, feb:2, mar:3, apr:4, jun:6, jul:7, aug:8, sep:9, sept:9, oct:10, nov:11, dec:12 };
  function foldTr(str) {
    return String(str).replace(/İ/g, "I").replace(/ı/g, "i").toLowerCase().replace(/\u0307/g, "")
      .replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c");
  }
  function isoDay(y, mo, d) {
    if (!mo || !(d >= 1 && d <= 31)) return null;
    const dt = new Date(Date.UTC(+y, mo - 1, d));
    return dt.getUTCMonth() === mo - 1 ? dt.toISOString().slice(0, 10) : null;
  }
  function variantDates(title) {
    const v = foldTr(title).replace(/\(.*?\)/g, " ").replace(/\s+/g, " ").trim();
    let m;
    if ((m = v.match(/(\d{1,2})\s*[-–—]\s*(\d{1,2})\s+([a-z]+)\.?,?\s+(\d{4})/))) {
      const mo = MON[m[3]];
      const a = isoDay(m[4], mo, +m[1]), b = isoDay(m[4], mo, +m[2]);
      if (a && b && b >= a) return { start: a, end: b };
      if (mo && +m[1] > +m[2]) { // "30 - 05 December 2026": the first day belongs to the month before
        const py = mo === 1 ? +m[4] - 1 : +m[4], pm = mo === 1 ? 12 : mo - 1;
        const a2 = isoDay(py, pm, +m[1]);
        if (a2 && b) return { start: a2, end: b };
      }
    }
    if ((m = v.match(/(\d{1,2})\s+([a-z]+)\.?\s*[-–—]\s*(\d{1,2})\s+([a-z]+)\.?,?\s+(\d{4})/))) {
      const a = isoDay(m[5], MON[m[2]], +m[1]), b = isoDay(m[5], MON[m[4]], +m[3]);
      if (a && b && b >= a) return { start: a, end: b };
    }
    if ((m = v.match(/([a-z]+)\.?\s+(\d{1,2})\s*[-–—]\s*(\d{1,2}),?\s+(\d{4})/))) {
      const a = isoDay(m[4], MON[m[1]], +m[2]), b = isoDay(m[4], MON[m[1]], +m[3]);
      if (a && b && b >= a) return { start: a, end: b };
    }
    if ((m = v.match(/(\d{1,2})\s+([a-z]+)\.?,?\s+(\d{4})/))) {
      const a = isoDay(m[3], MON[m[2]], +m[1]);
      if (a) return { start: a, end: a };
    }
    return null;
  }
  async function productOf(handle) {
    try {
      const r = await fetch("/products/" + handle + ".js", { cache: "no-store" });
      if (!r.ok) return null;
      const p = await r.json();
      return {
        price: typeof p.price === "number" ? String(Math.round(p.price / 100)) : null,
        available: typeof p.available === "boolean" ? p.available : null,
        variants: (p.variants || []).map((v) => ({
          id: v.id, title: String(v.title || ""), available: !!v.available,
          price: typeof v.price === "number" ? String(Math.round(v.price / 100)) : null,
          dates: variantDates(v.title || ""),
        })),
      };
    } catch (_) { return null; }
  }
  // the Shopify variant that sells this cohort: same start date in its title
  function variantFor(prod, x) {
    if (!prod) return null;
    return prod.variants.find((v) => v.dates && v.dates.start === x.start) || null;
  }
  const IN_STOCK = "https://schema.org/InStock", SOLD_OUT = "https://schema.org/SoldOut", OUT_OF_STOCK = "https://schema.org/OutOfStock";

  const TR_M = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
  const EN_M = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const RU_M = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
  const langCode = (l) => (String(l).toLowerCase().startsWith("en") ? "en" : "tr");
  function range(s, e, lang) {
    const a = new Date(s + "T00:00:00Z"), b = new Date(e + "T00:00:00Z");
    if (isNaN(a) || isNaN(b)) return s + " / " + e;
    const M = lang === "en" ? EN_M : (lang === "ru" ? RU_M : TR_M);
    const y = b.getUTCFullYear();
    if (a.getUTCMonth() === b.getUTCMonth()) return `${a.getUTCDate()}-${b.getUTCDate()} ${M[a.getUTCMonth()]} ${y}`;
    return `${a.getUTCDate()} ${M[a.getUTCMonth()]}-${b.getUTCDate()} ${M[b.getUTCMonth()]} ${y}`;
  }
  function instance(x, c, prod) {
    const lang = langCode(x.lang);
    const days = Math.round((Date.parse(x.end) - Date.parse(x.start)) / 86400000) + 1;
    const productUrl = SITE + "/products/" + c.handle;
    // registration link: the sheet's own URL when it is not just the product page, the English page for
    // English cohorts without one, otherwise the product page deep-linked to the cohort's variant
    const own = (x.url && /^https:\/\//.test(x.url)) ? x.url.replace(/\/+$/, "") : "";
    const custom = own && own !== productUrl ? own : ((!own && lang === "en" && c.enUrl) ? c.enUrl : null);
    const v = variantFor(prod, x);
    const offer = { "@type": "Offer", "category": "Paid", "priceCurrency": "TRY" };
    if (v) offer.availability = v.available ? IN_STOCK : SOLD_OUT; // unknown variant: no stock claim at all
    offer.url = custom ? custom : (v ? productUrl + "?variant=" + v.id : productUrl);
    const price = (v && v.price) || (prod && prod.price) || null;
    if (price) offer.price = price;
    const ci = {
      "@type": "CourseInstance",
      "name": `${x.name} (${lang === "en" ? "English" : "Türkçe"}), ${range(x.start, x.end, lang)}`,
      "courseMode": "Onsite",
      "startDate": x.start,
      "endDate": x.end,
      "inLanguage": lang,
      "location": LOCATION,
      "instructor": INSTRUCTOR,
      "offers": offer,
    };
    if (days > 0 && days < 30) ci.courseWorkload = `P${days}D`;
    return ci;
  }
  // course-level stock claim: InStock only with a purchasable cohort, OutOfStock when Shopify says the
  // whole product is unavailable, otherwise nothing (a placeholder variant is not a class)
  function courseAvailability(prod, inst) {
    if (!prod) return null;
    if (inst.some((i) => i.offers.availability === IN_STOCK)) return IN_STOCK;
    if (prod.available === false) return OUT_OF_STOCK;
    return null;
  }
  function course(key, prod, opts) {
    const c = COURSES[key];
    const productUrl = SITE + "/products/" + c.handle;
    const out = {
      "@type": "Course",
      "@id": productUrl,
      "name": opts && opts.tr ? c.trName : c.name,
      "description": c.description,
      "url": productUrl,
      "provider": PROVIDER,
      "educationalCredentialAwarded": c.credential,
      "courseCode": c.code,
    };
    if (c.prereq) out.coursePrerequisites = c.prereq;
    const inst = trainings
      .filter((x) => x.name === key && x.start && x.end)
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((x) => instance(x, c, prod));
    if (inst.length) out.hasCourseInstance = inst;
    const offer = { "@type": "Offer", "category": "Paid", "priceCurrency": "TRY", "url": productUrl };
    const avail = courseAvailability(prod, inst);
    if (avail) offer.availability = avail;
    if (prod && prod.price) offer.price = prod.price;
    out.offers = offer;
    return out;
  }

  // ---- landing page helpers ----
  function fill(key, html) {
    document.querySelectorAll('[data-cn="' + key + '"]').forEach((el) => { el.innerHTML = html; });
  }
  function fmtTry(price) { return new Intl.NumberFormat("en-US").format(Number(price)) + " ₺"; }
  async function eurRate() {
    try {
      const r = await fetch("https://api.frankfurter.app/latest?from=TRY&to=EUR");
      if (!r.ok) return null;
      const j = await r.json();
      return j && j.rates && typeof j.rates.EUR === "number" ? j.rates.EUR : null;
    } catch (_) { return null; }
  }

  let ld;
  if (landing) {
    const c = COURSES[landing.course];
    const todayIso = new Date().toISOString().slice(0, 10);
    // "next cohort" = not started yet; a class running today is not something a visitor can still join
    const upcoming = (key) => trainings
      .filter((x) => x.name === key && langCode(x.lang) === landing.lang && x.start && x.end && x.start > todayIso)
      .sort((a, b) => a.start.localeCompare(b.start));
    const fi = upcoming(landing.course), pro = landing.pro ? upcoming(landing.pro) : [];
    const [prodFi, prodPro, rate] = await Promise.all([
      productOf(c.handle), landing.pro ? productOf(COURSES[landing.pro].handle) : null, eurRate(),
    ]);
    const priceFi = prodFi ? prodFi.price : null, pricePro = prodPro ? prodPro.price : null;
    const calEn = "https://guide.coffeenutz.net/egitim-takvimi?lang=" + landing.lang;
    const noDate = '<a href="' + calEn + '" target="_blank" rel="noopener">see the live calendar</a>';
    const noDateRu = '<a href="' + calEn + '" target="_blank" rel="noopener">смотрите календарь</a>';
    fill("next-fi", fi.length ? range(fi[0].start, fi[0].end, "en") : noDate);
    fill("next-fi-ru", fi.length ? range(fi[0].start, fi[0].end, "ru") : noDateRu);
    fill("next-pro", pro.length ? range(pro[0].start, pro[0].end, "en") : noDate);
    fill("next-pro-ru", pro.length ? range(pro[0].start, pro[0].end, "ru") : noDateRu);
    if (fi.length > 1) fill("more-fi", "Also " + fi.slice(1).map((x) => range(x.start, x.end, "en")).join(", ") + ".");
    if (priceFi) { fill("price-fi", fmtTry(priceFi)); if (rate) fill("price-fi-eur", "≈ €" + new Intl.NumberFormat("en-US").format(Math.round(priceFi * rate))); }
    if (pricePro) { fill("price-pro", fmtTry(pricePro)); if (rate) fill("price-pro-eur", "≈ €" + new Intl.NumberFormat("en-US").format(Math.round(pricePro * rate))); }
    document.querySelectorAll('[data-cn="cal"]').forEach((el) => { el.setAttribute("href", calEn); });

    const courseLd = {
      "@type": "Course",
      "@id": landingUrl,
      "name": landing.name,
      "description": landing.description,
      "url": landingUrl,
      "provider": PROVIDER,
      "educationalCredentialAwarded": c.credential,
      "courseCode": c.code,
      "inLanguage": landing.lang,
    };
    const fiInst = fi.map((x) => { const i = instance(x, c, prodFi); i.offers.url = landingUrl; return i; });
    const landingOffer = { "@type": "Offer", "category": "Paid", "priceCurrency": "TRY", "url": landingUrl };
    const landingAvail = courseAvailability(prodFi, fiInst);
    if (landingAvail) landingOffer.availability = landingAvail;
    if (priceFi) landingOffer.price = priceFi;
    courseLd.offers = landingOffer;
    if (fiInst.length) courseLd.hasCourseInstance = fiInst;
    const events = fi.map((x, k) => ({
      "@type": "EducationEvent",
      "name": landing.name + ", " + range(x.start, x.end, "en"),
      "startDate": x.start, "endDate": x.end,
      "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
      "eventStatus": "https://schema.org/EventScheduled",
      "inLanguage": landing.lang,
      "location": LOCATION,
      "organizer": PROVIDER,
      "performer": INSTRUCTOR,
      "offers": Object.assign({}, fiInst[k].offers), // same stock claim as the cohort it describes
    }));
    ld = { "@context": "https://schema.org", "@graph": [courseLd].concat(events) };
  } else if (productKey) {
    const prod = await productOf(COURSES[productKey].handle);
    ld = Object.assign({ "@context": "https://schema.org" }, course(productKey, prod, { tr: true }));
  } else {
    const prods = {};
    await Promise.all(ORDER.map(async (k) => { prods[k] = await productOf(COURSES[k].handle); }));
    ld = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "name": "SCA Eğitim Takvimi, CoffeeNutz İzmir",
      "description": "CoffeeNutz İzmir SCA Barista, Sensory Skills, Coffee Roasting, Brewing, CTechP ve SCA Q Grader eğitim takvimi. Canlı takvim: yeni sınıflar açıldıkça burada görünür.",
      "url": PAGE,
      "itemListOrder": "https://schema.org/ItemListOrderAscending",
      "numberOfItems": ORDER.length,
      "itemListElement": ORDER.map((k, i) => ({ "@type": "ListItem", "position": i + 1, "item": course(k, prods[k]) })),
    };
  }

  const s = document.createElement("script");
  s.type = "application/ld+json";
  s.id = "cn-egitim-takvimi-schema";
  s.textContent = JSON.stringify(ld);
  document.head.appendChild(s);
  window.__cnSchema = ld; // for tests and for a quick console check
})();
