import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { LexiconBundle } from "../../src/lib/ingilizce/types";

const ROOT = process.cwd();
const LEXICON_PATH = path.join(ROOT, "public/data/ingilizce-lexicon.v1.json");
const bundle = JSON.parse(fs.readFileSync(LEXICON_PATH, "utf8")) as LexiconBundle;

const BANNED_UK_HEADWORDS = new Set([
  "flat",
  "mobile",
  "mum",
  "trousers",
  "bookshop",
  "cooker",
  "crisp",
  "motorway",
  "pence",
  "petrol",
  "sitting room",
  "swimming costume",
  "washing-up",
  "advert",
  "englishman",
  "fortnight",
  "full stop",
  "ground floor",
  "jumper",
  "lorry",
  "pocket money",
  "railway",
  "rubbish",
  "secondary school",
  "windscreen",
  "amongst",
  "cheeky",
  "daft",
  "inverted commas",
  "nought",
  "tonne",
  "whilst",
  "headmistress",
  "metalled",
  "have a look",
  "have a shower/bath",
  "cinema",
  "mobile phone",
  "car park",
  "footballer",
  "headmaster",
  "penfriend",
  "petrol station",
  "shop assistant",
  "cashpoint",
  "chat show",
  "chest of drawers",
  "courgette",
  "dustbin",
  "postman",
  "primary school",
  "public transport",
  "takeaway",
  "aubergine",
  "burgle",
  "exclamation mark",
  "fire brigade",
  "shopkeeper",
  "waistcoat",
  "prise",
  "sulphuric",
  "do a course",
  "have a rest",
  "colour",
  "favourite",
  "centre",
  "theatre",
  "metre",
  "litre",
  "kilometre",
  "neighbour",
  "flavour",
  "honour",
  "humour",
  "labour",
  "behaviour",
  "organise",
  "realise",
  "recognise",
  "apologise",
  "criticise",
  "emphasise",
  "analyse",
  "grey",
  "cheque",
  "tyre",
  "pyjamas",
  "aeroplane",
  "aluminium",
  "cosy",
  "storey",
  "programme",
  "jewellery",
  "maths",
  "ness",
  "ling",
  "verandah",
  "repellant",
]);

const UK_SPELLING_STRICT =
  /\b(colour(?:s|ed|ing)?|favour(?:s|ed|ing|ite|ites)?|flavour(?:s|ed|ing)?|honour(?:s|ed|ing|able)?|humour(?:s|ed|ing)?|labour(?:s|ed|ing|er|ers)?|neighbour(?:s|ed|ing|hood|hoods)?|odour(?:s)?|rumour(?:s|ed)?|savour(?:s|ed|ing)?|tumour(?:s)?|vapour(?:s)?|behaviour(?:s|al)?|armour(?:ed)?|harbour(?:s|ed|ing)?|endeavour(?:s|ed|ing)?|splendour|vigour|rigour|parlour|valour|clamour|candour|fervour|demeanour|centres?|theatres?|metres?|litres?|kilometres?|millimetres?|centimetres?|fibres?|calibres?|sombres?|meagres?|lustres?|spectres?|realis(?:e|es|ed|ing)|organis(?:e|es|ed|ing|ation|ations)|recognis(?:e|es|ed|ing)|apologis(?:e|es|ed|ing)|criticis(?:e|es|ed|ing)|emphas(?:ise|ises|ised|ising)|summaris(?:e|es|ed|ing)|characteris(?:e|es|ed|ing)|specialis(?:e|es|ed|ing)|prioritis(?:e|es|ed|ing)|stabilis(?:e|es|ed|ing)|maximis(?:e|es|ed|ing)|minimis(?:e|es|ed|ing)|optimis(?:e|es|ed|ing)|modernis(?:e|es|ed|ing)|authoris(?:e|es|ed|ing)|customis(?:e|es|ed|ing)|categoris(?:e|es|ed|ing)|utilis(?:e|es|ed|ing)|finalis(?:e|es|ed|ing)|memorise[ds]?|symbolis(?:e|es|ed|ing)|analys(?:e|es|ed|ing)|paralys(?:e|es|ed|ing)|travell(?:ed|ing|er|ers)|cancell(?:ed|ing)|labell(?:ed|ing)|modell(?:ed|ing)|levell(?:ed|ing)|quarrell(?:ed|ing)|signall(?:ed|ing)|marvell(?:ed|ing)|counsell(?:ed|ing|or|ors)|fuell(?:ed|ing)|channell(?:ed|ing)|jewellery|woollen|fulfil(?:s|ment)?|skilful(?:ly)?|wilful(?:ly)?|enrol(?:s|ment)?|instil(?:s)?|grey(?:s|er|est|ish)?|cheques?|tyres?|pyjamas?|aeroplanes?|aluminium|cosy|storeys?|programmes?|tonnes?|sulphur(?:ic)?|whisky|yoghurt|omelettes?|mould(?:s|ed|ing|y)?|sceptic(?:s|al|ism)?|plough(?:s|ed|ing)?|draught(?:s|y)?|manoeuvre(?:s|d)?|catalogues?|analogues?|towards|afterwards|backwards|forwards|learnt|leapt|burnt|spelt|spoilt|smelt|dreamt|per cent|enquir(?:e|es|ed|ing|y|ies)|specialit(?:y|ies)|defences?|offences?|pretences?|licences?|practis(?:e|es|ed|ing)|moustaches?|chillies?|ageing|judgements?|acknowledgements?|kerbs?|gaols?|verandahs?|repellants?|paediatric\w*|anaesthet\w*|haemorrhag\w*|oestrogen|diarrhoea|foetus\w*|encyclopaedia\w*|artefacts?)\b/i;

const UK_IDIOM_STRICT =
  /\b(at the weekend|at weekends|in hospital|to hospital|at university|to university|have a shower|have a bath|have a look|have a rest|do a course|haven't got|hasn't got|have got|has got|motorway|lorry|lorries|petrol|rubbish|jumper|trousers|bookshop|cinema|sitting room|swimming costume|washing-up|fortnight|full stop|inverted commas|ground floor|windscreen|pocket money|railway|secondary school|primary school|mobile phone|car park|dustbin|rubbish bin|headmaster|headmistress|headteacher|takeaway|aubergine|courgette|beetroot|spring onions?|sweetcorn|crisps|flatmate|back garden|front garden|pensioners?|rucksack|solicitor|barrister|fishmonger|greengrocer|newsagent|return ticket|return bus ticket|single ticket|high street|zebra crossing|cashpoint|cash machine|postcode|nappy|nappies|pram|pushchair|sellotape|paracetamol|maths|wellies|waistcoat|brolly|telly|bin bag|hoover|tea towel|cling film|tin foil|kitchen roll|toilet roll|loo roll|dressing gown|bum bag|bedsit|lay-by|dual carriageway|ring road|estate car|holidaymaker|self-catering|bank holiday|boxing day|cheeky|daft|dodgy|chuffed|knackered|gutted|gobsmacked|bonkers|whilst|amongst|amidst|nought|exclamation mark|covering letter|fiver|tenner|current account|building society|council tax|stamp duty|house of commons|house of lords|downing street|royal mail|oyster card|nhs|bbc|£|€|quid|pence|an historian|an hotel|gearbox|handbrake|opticians?|four-nil|beverage trolley|class timetable|football pitch|bloody umbrella|bloody brilliant|Chicago Underground|Paddington)\b/i;

const UK_META_TR =
  /(İngiltere'de|BK'de|İngiliz İng|Britanya|Birleşik Krallık|İng\.|Cambridge\/IELTS|hem Cambridge hem Oxford|sterlin|şehirler arası otobüs|şehirlerarası otobüs)/i;

test("US English lexicon has exact 9,700 clean items with zero banned UK-only headwords or slash variants", () => {
  assert.equal(bundle.total, 9700);
  assert.equal(bundle.items.length, 9700);

  const violations: string[] = [];
  for (const it of bundle.items) {
    const wl = it.w.toLowerCase();
    if (BANNED_UK_HEADWORDS.has(wl)) {
      if ((wl === "flat" || wl === "crisp" || wl === "mobile") && it.p !== "isim") {
        continue;
      }
      violations.push(`banned headword: ${it.id} (${it.w})`);
    }
    if (it.w.includes("/") && it.t !== "GK" && it.t !== "ED") {
      violations.push(`slash headword: ${it.id} (${it.w})`);
    }
  }
  assert.deepEqual(violations, []);
});

test("US English lexicon contains zero British spellings, UK idioms, physical queues, or UK comparison notes", () => {
  const violations: string[] = [];

  for (const it of bundle.items) {
    const enFields = [
      it.w,
      it.ex ?? "",
      ...(it.exs ?? []).map((e) => `${e.en} ${e.bad ?? ""} ${e.good ?? ""}`),
    ];
    for (const s of enFields) {
      const sm = s.match(UK_SPELLING_STRICT);
      if (sm) violations.push(`UK spelling ${it.id}: ${sm[0]}`);
      const im = s.match(UK_IDIOM_STRICT);
      if (im) violations.push(`UK idiom ${it.id}: ${im[0]}`);
      if (/\b(UK|BrE|U\.K\.)\b/.test(s)) {
        violations.push(`UK abbr EN ${it.id}: ${s.slice(0, 60)}`);
      }
      // Physical standing-in-line queue check (digital print/ticket queues on B1-1525 & C1-0858 are valid US!)
      if (
        it.id !== "B1-1525" &&
        it.id !== "C1-0858" &&
        /\bqueues?\b|\bqueued\b/i.test(s)
      ) {
        violations.push(`UK physical queue ${it.id}: ${s.slice(0, 80)}`);
      }
    }

    const trFields = [
      it.tr,
      it.ext ?? "",
      it.tip ?? "",
      ...(it.exs ?? []).flatMap((e) => [e.tr, e.l ?? "", e.n ?? ""]),
    ];
    for (const s of trFields) {
      if (UK_META_TR.test(s)) violations.push(`UK meta TR ${it.id}: ${s.slice(0, 60)}`);
      if (/\b(UK|BrE|U\.K\.|BK)\b/.test(s)) {
        violations.push(`UK abbr TR ${it.id}: ${s.slice(0, 60)}`);
      }
    }
  }

  assert.deepEqual(violations, []);
});

test("US English lexicon keeps EN/TR currency, city, soccer, and holiday/vacation semantics in sync", () => {
  const violations: string[] = [];

  for (const it of bundle.items) {
    const pairs: Array<[string, string]> = [
      ...(it.ex ? ([[it.ex, it.ext ?? ""]] as Array<[string, string]>) : []),
      ...(it.exs ?? []).map((e): [string, string] => [e.en, e.tr]),
    ];
    for (const [en, tr] of pairs) {
      if (/\bdollars?\b/i.test(en) && /(avro|euroya|sterlin)/i.test(tr)) {
        violations.push(`currency mismatch ${it.id}`);
      }
      if (
        /\b(Chicago|Boston|Seattle|New York|Austin|Denver|Portland)\b/.test(en) &&
        /\b(Londra|Edinburg)\b/.test(tr)
      ) {
        violations.push(`city mismatch ${it.id}`);
      }
      if (/\bfootball\b/i.test(en) && it.id !== "A1-0384") {
        violations.push(`unconverted football ${it.id}`);
      }
      if (
        /\bvacations?\b/i.test(en) &&
        /(resm[îi]\s*tatil|ulusal|mill[îi]|yılbaşı|noel|paskalya|şükran|bayram)/i.test(tr)
      ) {
        violations.push(`vacation/holiday semantic mismatch ${it.id}`);
      }
      if (/\bflats?\b/i.test(en) && /\bdaire/i.test(tr)) {
        violations.push(`contextual UK flat=apartment ${it.id}: ${en}`);
      }
      if (/\blifts?\b/i.test(en) && /\basansör/i.test(tr)) {
        violations.push(`contextual UK lift=elevator ${it.id}: ${en}`);
      }
      if (/\btorch(?:es)?\b/i.test(en) && /\bel feneri/i.test(tr)) {
        violations.push(`contextual UK torch=flashlight ${it.id}: ${en}`);
      }
      if (/\bdischarged from hospital\b/i.test(en)) {
        violations.push(`UK bare 'from hospital' ${it.id}: ${en}`);
      }
      if (/\bis comprised of\b/i.test(en)) {
        violations.push(`nonstandard 'is comprised of' ${it.id}: ${en}`);
      }
    }
  }

  assert.deepEqual(violations, []);
});

test("Key US headwords, CEFR reclassifications, new US essentials, and track counts stay intact", () => {
  const byId = new Map(bundle.items.map((it) => [it.id, it]));
  assert.equal(byId.get("A1-0195")?.w, "movie theater");
  assert.equal(byId.get("A1-0224")?.w, "color");
  assert.equal(byId.get("A1-0350")?.w, "favorite");
  assert.equal(byId.get("A1-0636")?.w, "cell phone");
  assert.equal(byId.get("A2-0168")?.w, "parking lot");
  assert.equal(byId.get("A2-0450")?.w, "soccer player");
  assert.equal(byId.get("A2-0779")?.w, "gas station");
  assert.equal(byId.get("B1-0292")?.w, "ATM");
  assert.equal(byId.get("B1-0603")?.w, "trash can");
  assert.equal(byId.get("B1-1437")?.w, "mail carrier");
  assert.equal(byId.get("B1-1466")?.w, "elementary school");
  assert.equal(byId.get("B1-1506")?.w, "public transportation");
  assert.equal(byId.get("B2-0137")?.w, "eggplant");
  assert.equal(byId.get("B2-0742")?.w, "exclamation point");
  assert.equal(byId.get("B2-0809")?.w, "fire department");
  assert.equal(byId.get("C1-0673")?.w, "repellent");
  assert.equal(byId.get("C1-0881")?.w, "veranda");
  assert.equal(byId.get("ED-043")?.w, "take a course");
  assert.equal(byId.get("ED-076")?.w, "get some rest");

  // CEFR reclassifications preserve existing card IDs
  assert.equal(byId.get("B2-0854")?.t, "A1"); // friendly
  assert.equal(byId.get("B1-0754")?.t, "A1"); // finger
  assert.equal(byId.get("B2-1174")?.t, "A2"); // laptop
  assert.equal(byId.get("A1-0907")?.t, "B2"); // smith
  assert.equal(byId.get("A2-0786")?.t, "C1"); // pilgrim

  // New essential everyday US English cards exist in expected tracks
  const byTrackWord = new Set(bundle.items.map((it) => `${it.t}:${it.w.toLowerCase()}`));
  for (const expected of [
    "A1:fall",
    "A1:restroom",
    "A1:sneakers",
    "A1:closet",
    "A1:faucet",
    "A1:eraser",
    "A2:crosswalk",
    "A2:freeway",
    "A2:flashlight",
    "A2:zip code",
    "B1:interstate",
    "B1:curb",
    "B1:paycheck",
    "B1:comforter",
    "B2:copay",
    "B2:deductible",
    "B2:credit score",
    "A1:drive-thru",
    "A2:curbside",
    "B1:waive",
    "B2:bandwidth",
    "C1:bottleneck",
    "C2:post-mortem",
    "PV:head out",
    "GK:for here or to go",
    "ED:split the check",
  ]) {
    assert.ok(byTrackWord.has(expected), `Missing US essential ${expected}`);
  }

  // No deleted UK archaic or cross-track duplicate IDs remain
  for (const deletedId of ["B1-1258", "B2-1216", "C1-0844", "ED-054", "ED-154", "ED-299", "ED-325"]) {
    assert.equal(byId.has(deletedId), false, `Deleted card ${deletedId} should not exist`);
  }

  // All A1-C2 cards must match their headword's A-Z section letter (catches renamed headwords with stale section buckets)
  for (const it of bundle.items) {
    if (["PV", "GK", "ED"].includes(it.t)) continue;
    const firstAlpha = it.w.replace(/^[^A-Za-z]+/, "")[0]?.toUpperCase();
    assert.equal(
      it.s,
      firstAlpha,
      `Stale section letter on ${it.id} (${it.w}): got "${it.s}", expected "${firstAlpha}"`
    );
  }

  // Subtle UK phrasings & British RP IPA in notes must remain 0
  const subtleUkRe = /\b(wing mirror|off the pitch|onto the pitch|secondhand caravan)\b/i;
  const rpIpaRe = /(əʊ|ɒ|(?<!a)ɪə|(?<!a)ʊə|BBC\/Guardian)/;
  for (const it of bundle.items) {
    assert.equal(subtleUkRe.test(it.ex ?? ""), false, `Subtle UK phrasing in ${it.id}.ex: ${it.ex}`);
    for (const ex of it.exs ?? []) {
      assert.equal(subtleUkRe.test(ex.en ?? ""), false, `Subtle UK phrasing in ${it.id}: ${ex.en}`);
      if (ex.n) {
        assert.equal(rpIpaRe.test(ex.n), false, `British RP IPA / UK press ref in ${it.id} note: ${ex.n}`);
      }
    }
  }

  const actualCounts: Record<string, number> = {};
  for (const it of bundle.items) {
    actualCounts[it.t] = (actualCounts[it.t] ?? 0) + 1;
  }
  assert.deepEqual(bundle.counts, actualCounts);
});

test("Grammar, listening, and phrase content modules contain zero British spellings or UK idioms", () => {
  const libDir = path.join(ROOT, "src/lib/ingilizce");
  const skipFiles = new Set([
    "word-lookup.ts",
    "speech.ts",
    "speech-pronunciation.ts",
    "grammar-turklish-hunter.ts",
    "grammar-voice-reflex.ts",
    "sentence-chunker.ts",
    "turkish-alignment.ts",
    "word-network.ts",
    "audio-quiz.ts",
    "edge-swipe.ts",
    "row-swipe.ts",
    "storage.ts",
  ]);
  const srcUkStrict =
    /\b(colour|favour|favourite|flavour|honour|humour|labour|neighbour|centre|theatre|realise|organise|recognise|apologise|criticise|emphasise|analyse|travelled|travelling|jewellery|cheque|tyre|pyjamas|aeroplane|aluminium|cosy|programme|sulphur|yoghurt|omelette|mould|sceptic|plough|manoeuvre|per cent|licence|practise|moustache|chilli|motorway|lorry|petrol|bookshop|cinema|sitting room|swimming costume|washing-up|fortnight|full stop|inverted commas|ground floor|windscreen|pocket money|secondary school|primary school|mobile phone|car park|dustbin|rubbish bin|headmaster|headmistress|takeaway|aubergine|courgette|beetroot|flatmate|back garden|rucksack|solicitor|fishmonger|ring road|estate car|cash machine|in hospital|to hospital|at university|to university|at the weekend|have a shower|have a bath|have a look|have a rest|do a course|on holiday|go on holiday|maths|optician|avoid queues)\b/i;

  const violations: string[] = [];
  for (const fname of fs.readdirSync(libDir).sort()) {
    if (!fname.endsWith(".ts") || skipFiles.has(fname)) continue;
    const lines = fs.readFileSync(path.join(libDir, fname), "utf8").split("\n");
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;
      const m = line.match(srcUkStrict);
      if (m) violations.push(`${fname}:${idx + 1} (${m[0]})`);
    });
  }
  assert.deepEqual(violations, []);
});
