/* ============================================================
   مُيَسِّر — answer engine
   كل إجابة = نص منقول + سند (قانون/مادة) + سريان + رابط رسمي.
   مفيش توليد نص قانوني. لو المطابقة ضعيفة → تحويل لموظف.
   ============================================================ */
const APP_VERSION="1.9.3";   /* shown in the footer; bump together with CHANGELOG.md */

/* ---------- قاعدة المعرفة: كل مدخل نص منقول + سند + سريان ---------- */
const VERIFIED = "2026-12-09";
/* Decisions can be added without touching this file: entries.json next to the app is fetched at
   boot and every entry is validated before it is used. Source, article, in-force date and a
   verification date are required; an entry that fails is listed in the source log, not answered. */
const REJECTED = [];
function lawIdOf(e){ return (e && e.src && e.src.lawId) || LAW_IDS[e && e.id] || "other"; }
function validEntry(x){
  const bad = m => { REJECTED.push({id:(x&&x.id)||"(no id)", why:m}); return false; };
  if(!x || typeof x!=="object") return bad("not an object");
  if(!x.id || typeof x.id!=="string") return bad("missing id");
  if(KB.some(e=>e.id===x.id)) return bad("id already used");
  for(const lang of ["ar","en"]){
    if(!x[lang] || typeof x[lang]!=="object") return bad("missing "+lang);
    if(!x[lang].t || !x[lang].a) return bad("missing "+lang+" title or answer");
  }
  if(!Array.isArray(x.keys) || !x.keys.length) return bad("missing keywords");
  const s2 = x.src || {};
  for(const f of ["law","art","from","url"]) if(!s2[f] || typeof s2[f]!=="string") return bad("missing source "+f);
  /* a source link is only ever an https page: a javascript: or data: url in a decision file would
     run in the app's own origin the moment the card was drawn (audit 22) */
  if(!/^https:\/\/[^\s]+$/i.test(s2.url)) return bad("source url must be an https link");
  if(["live","ended"].indexOf(s2.status)<0) return bad("source status must be live or ended");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s2.verified||"")) return bad("missing verification date (src.verified)");
  return true;
}
async function loadEntries(){
  let data = null;
  try{
    const r = await fetch("./entries.json", {cache:"no-store"});
    if(!r.ok) return;
    data = await r.json();
  }catch(e){ return; }
  const list = (data && Array.isArray(data.entries)) ? data.entries : [];
  for(const x of list){ if(validEntry(x)) KB.push(x); }
}
/* The law each entry rests on, as a stable id. Entries quote the same law under different
   wording (a consolidated law, an amending law), so counting the wording gave 12 where the
   number of different laws actually cited is 9 (audit 18). One number, computed from data. */
const LAW_IDS = {
  "salary-brackets":"91/2005", "annual-return":"206/2020", "payroll-declaration":"206/2020",
  "sme-simplified":"6/2025", "sme-old-flat":"6/2025", "corporate-rate":"91/2005",
  "vat-rate":"149/2026", "vat-registration":"67/2016", "dividends":"151/2026",
  "realestate":"151/2026", "investment":"72/2017", "tax-card":"150/2026", "einvoice":"30/2023",
  "objection":"206/2020", "tax-refund":"206/2020", "assessment-limit":"206/2020",
  "no-dues":"206/2020", "settle-unregistered":"5/2025",
  "vat-machinery-postponement":"149/2026", "vat-refund-balance":"149/2026",
  "dispute-settlement":"79/2016", "listed-shares":"151/2026",
  "egx-stamp":"153/2026", "listing-incentive":"151/2026",
  "dev-resources-fee":"147/1984", "state-profit-transfer":"154/2026", "solidarity-contribution":"155/2026",
  "delay-cap":"7/2025", "simplified-procedures":"420/2025", "temp-tax-card":"150/2026",
  "white-list":"ann-whitelist", "sme-financing":"ann-financing", "e-clearing":"206/2020"
};
const KB = [
{ id:"salary-brackets",
  ar:{t:"ضريبة المرتبات: الإعفاء الشخصي والشرائح",
      a:"ضريبة المرتبات بتتحسب على صافي الدخل السنوي بعد الإعفاء الشخصي، وبعد كده بتتطبّق الشرائح بالتدريج — مش نسبة واحدة على كل المبلغ.\n- الإعفاء الشخصي: 20,000 جنيه في السنة (المادة 13 بند 1).\n- من 1 جنيه لـ 40,000: 0%.\n- أكثر من 40,000 لـ 55,000: 10%.\n- أكثر من 55,000 لـ 70,000: 15%.\n- أكثر من 70,000 لـ 200,000: 20%.\n- أكثر من 200,000 لـ 400,000: 22.5%.\n- أكثر من 400,000: 25%، ولما الدخل يزيد على 1,200,000: 27.5% على الزيادة.\n- صافي الدخل السنوي بيتقرّب لأقرب 10 جنيهات أقل.\nملحوظة: فوق 600,000 جنيه صافي دخل، المادة 8 بتحوّل لجدول تاني: كل شريحة دخل ليها عمود بيشيل الشرائح الأدنى بالتدريج، وفوق 1,200,000 الزيادة عليها 27.5%. الحاسبة هنا بتحسب لحد 600,000 بس، وفوق كده بتسأل بدل ما تحط رقم."},
  en:{t:"Salary tax: personal exemption and brackets",
      a:"Salary tax is progressive on annual net income after the personal exemption.\n- Personal exemption: EGP 20,000 a year (Art. 13(1)).\n- EGP 1 to 40,000: 0%.\n- Above 40,000 to 55,000: 10%.\n- Above 55,000 to 70,000: 15%.\n- Above 70,000 to 200,000: 20%.\n- Above 200,000 to 400,000: 22.5%.\n- Above 400,000: 25%, and above 1,200,000: 27.5% on the excess.\nNet income is rounded down to the nearest EGP 10. Above EGP 600,000 of net income, Art. 8 switches to a separate column per income band that withdraws the lower bands step by step, and above EGP 1,200,000 the excess is taxed at 27.5%. This calculator covers up to EGP 600,000 and asks above that."},
  keys:["ضريبة المرتبات","شرائح الضريبة","شريحة","الإعفاء الشخصي","اعفاء شخصي","ضريبة الدخل على المرتب","الراتب","المرتب","كام ضريبة على المرتب","الشريحة المعفاة","نسبة الضريبة على الدخل","ضريبة كسب","راتب شهري","خصم الضريبة من المرتب","حساب الضريبة","طريقة الحساب","حساب ضريبة المرتب"],
  keysEn:["salary tax","income tax brackets","personal exemption","payroll tax","tax on salary","monthly salary tax"],
  src:{law:"قانون الضريبة على الدخل 91 لسنة 2005", art:"المادتان 8 و13 (بند 1) كما استُبدلتا بالقانون 7 لسنة 2024", from:"المرتبات: من أول الشهر التالي للنشر (مارس 2024) — النشاط والمهن: من الفترة الضريبية التي تنتهي بعد النشر", status:"live", url:"http://www.alamiria.com/Sec/TashTxt?id=ZCysHHpa8gI%3D", urlLabel:"الهيئة العامة لشئون المطابع الأميرية — نص القانون 7 لسنة 2024 (الجريدة الرسمية 7 مكرر أ، 21 فبراير 2024)", note:"نسخة المصلحة من نفس العدد (eta.gov.eg/.../law_no.7-2024.pdf) تالفة: الملف 376,980 بايت ونهاية PDF عند البايت 152,774، وكل النسخ المطابقة له على الإنترنت تالفة بنفس الطريقة. النص هنا من موقع الهيئة العامة لشئون المطابع الأميرية، وهي الجهة التي تطبع الجريدة الرسمية. لم تتغير المادتان 8 و13 بالقانون 151 لسنة 2026."} },

{ id:"annual-return",
  ar:{t:"ميعاد الإقرار الضريبي السنوي",
      a:"الإقرار السنوي بيتقدم قبل أول أبريل من السنة اللي بعد نهاية الفترة الضريبية للأشخاص الطبيعيين، وقبل أول مايو أو خلال 4 شهور من نهاية السنة المالية للأشخاص الاعتبارية.\n- فترة 2026 (1 يناير – 31 ديسمبر 2026): آخر ميعاد للأفراد 31 مارس 2027، وللشركة اللي سنتها المالية تنتهي 31 ديسمبر 30 أبريل 2027.\n- مش مطالب بإقرار لو دخلك مرتبات بس، أو إيرادات ثروة عقارية في حدود الشريحة المعفاة، أو الاتنين مع بعض في الحد ده.\n- الإقرار بيتقدم على النموذج المعد (نموذج 27 للأفراد) عن طريق البوابة الإلكترونية للمصلحة."},
  en:{t:"Annual tax return deadline",
      a:"The annual return is due before 1 April of the year following the tax period for individuals, and before 1 May or within four months of the financial year end for legal persons.\n- Tax period 2026: individuals by 31 March 2027; companies with a 31 December year end by 30 April 2027.\n- No return is required if income is salaries only, or property income within the exempt band, or both together within it.\n- Filed on form 27 (individuals) through the Authority's e-portal."},
  keys:["ميعاد الإقرار","الاقرار الضريبي","تقديم الاقرار","اخر ميعاد","امتى اقدم الاقرار","الاقرار السنوي","مهلة الاقرار","موعد الاقرار","التسوية السنوية","نموذج 27","اقرار ضريبي سنوي","هل لازم اقدم اقرار","إقرار الشركة","إقرار الشركات","تقديم إقرار الشركة","إقرار السنة المالية","إقرار الشركة للسنة","إقرار الشركات السنوي"],
  keysEn:["tax return deadline","annual return","file tax return","when is the tax return due","form 27"],
  src:{law:"قانون الإجراءات الضريبية الموحد 206 لسنة 2020", art:"المادة 31 (ج) — ولائحته التنفيذية (قرار وزير المالية 286 لسنة 2021)", from:"ساري من اليوم التالي للنشر (20 أكتوبر 2020)", status:"live", url:"https://www.eta.gov.eg/sites/default/files/2024-03/law_no.206-2020.pdf", urlLabel:"نص القانون 206 لسنة 2020 — مصلحة الضرائب المصرية", note:""} },

{ id:"payroll-declaration",
  ar:{t:"إقرار ضريبة المرتبات (النموذج 4)",
      a:"أصحاب الأعمال والملتزمون بدفع إيرادات خاضعة للضريبة على المرتبات — بما في ذلك الشركات والمشروعات — عليهم إقرار ربع سنوي (المادة 31 بند ب من قانون الإجراءات الضريبية الموحد).\n- الإقرار على النموذج رقم (4 مرتبات) من خلال البوابة الإلكترونية للمصلحة، وبيبيّن عدد العاملين وبياناتهم كاملة وإجمالي المرتبات المنصرفة خلال الأشهر الثلاثة السابقة، ومعه ما يفيد سداد الضريبة المستحقة (اللائحة التنفيذية).\n- صاحب العمل مسؤول عما يقدمه مسؤولية كاملة، وبيعمل تسجيل وياخد كلمة مرور سرية على البوابة.\n- المواعيد التفصيلية للسداد الشهري وطريقة حساب الخصم لكل شهر بترجع للائحة والقرارات المنفذة؛ لو محتاج تاريخ محدد لشهر معيّن، حوّل السؤال لموظف."},
  en:{t:"Payroll tax declaration (form 4)",
      a:"Employers and anyone paying salary income subject to payroll tax, including companies, file a quarterly declaration (Art. 31(b) of the Unified Tax Procedures Law).\n- It is filed on form 4 through the Authority's e-portal, showing the number of employees, their details and total salaries paid over the previous three months, with proof of payment (the executive regulations).\n- The employer is fully responsible for what it files and registers for a portal password.\n- Detailed monthly payment dates and withholding mechanics sit in the regulations and implementing decisions; for a specific month's date, hand the question to a person."},
  keys:["اقرار المرتبات","النموذج 4","سداد ضريبة المرتبات","ميعاد سداد ضريبة المرتبات","اقرار ربع سنوي","صاحب العمل","خصم ضريبة المرتبات","توريد ضريبة المرتبات"],
  keysEn:["payroll declaration","form 4","withholding return","payroll tax payment"],
  src:{law:"قانون الإجراءات الضريبية الموحد 206 لسنة 2020", art:"المادة 31 (ب) — ولائحته التنفيذية (نموذج 4 مرتبات)", from:"ساري", status:"live", url:"https://www.eta.gov.eg/sites/default/files/2024-03/law_no.206-2020.pdf", urlLabel:"نص القانون 206 لسنة 2020 — مصلحة الضرائب المصرية", note:"الإقرار ربع سنوي؛ المواعيد التفصيلية للسداد في اللائحة والقرارات المنفذة."} },

{ id:"sme-simplified",
  ar:{t:"النظام المبسط للمشروعات لحد 20 مليون جنيه (القانون 6 لسنة 2025)",
      a:"المشروعات اللي حجم أعمالها السنوي ما يزيدش على 20 مليون جنيه — بما فيها الأنشطة المهنية، مسجلة أو غير مسجلة — تقدر تطلب الاستفادة من القانون 6 لسنة 2025، والضريبة على الدخل بتبقى نسبة من حجم الأعمال مش على الربح:\n- أقل من 500 ألف جنيه: 0.4%.\n- من 500 ألف لأقل من 2 مليون: 0.5%.\n- من 2 مليون لأقل من 3 مليون: 0.75%.\n- من 3 مليون لأقل من 10 مليون: 1%.\n- من 10 مليون لـ 20 مليون: 1.5%.\nمعاها: مفيش خصم ولا دفعات مقدمة تحت حساب الضريبة (م 11)، وإقرار سنوي على نموذج مستقل وإقرار القيمة المضافة كل 3 شهور (م 12)، وإعفاء من إمساك الدفاتر مع الالتزام بالنظم المبسطة (م 13)، وإعفاء من رسم تنمية الموارد المالية وضريبة الدمغة ورسوم التوثيق لعقود التأسيس (م 7)، والأرباح الرأسمالية على التصرف في الأصول الثابتة معفاة (م 8)، وتوزيعات الأرباح مش خاضعة لضريبة التوزيعات (م 9).\n- شرط الاستفادة: تقديم الإقرارات في مواعيدها والانضمام لمنظومة الفاتورة أو الإيصال الإلكتروني (م 3)، ومش مسموح تعدل عن الطلب قبل 5 سنين (م 5).\n- مستثنى: أنشطة الاستشارات المهنية اللي 90% من أعمالها على الأقل لشخص أو شخصين، وتقسيم النشاط بغير مبرر اقتصادي (م 4).\n- لو عدّيت 20 مليون بنسبة لحد 20% مرة واحدة تفضل على 1.5%، ولو زادت النسبة أو تكررت تنتهي الاستفادة من السنة اللي بعدها."},
  en:{t:"Simplified regime for businesses up to EGP 20m (Law 6 of 2025)",
      a:"Businesses with annual turnover up to EGP 20 million, including professional activities, may opt into Law 6 of 2025 and pay income tax on turnover rather than profit:\n- Under 500,000: 0.4%.\n- 500,000 to under 2m: 0.5%.\n- 2m to under 3m: 0.75%.\n- 3m to under 10m: 1%.\n- 10m to 20m: 1.5%.\nAlso: no withholding or advance payments (Art. 11), a separate annual return plus quarterly VAT returns (Art. 12), relief from keeping statutory books (Art. 13), exemption from the state resources development fee, stamp duty and registration fees on incorporation contracts (Art. 7), capital gains on fixed assets exempt (Art. 8), profit distributions not subject to dividend tax (Art. 9). Conditions: file returns on time and join the e-invoice or e-receipt system (Art. 3); no opting out for five years (Art. 5). Excluded: professional consultancies earning 90%+ from one or two clients, and unjustified splitting of activity (Art. 4).\nArt. 10 also lets a project that goes over EGP 20m in any year within five years of opting in keep the 1.5% rate, if the excess is no more than 20% and happens once only; exceeding that margin or repeating the overrun ends the benefit from the following year."},
  keys:["مشروع صغير","المشروعات الصغيرة","ضريبة المشروعات","حجم الاعمال","ضريبة مبسطة","النظام المبسط","20 مليون","عشرين مليون","ضريبة المنشأة الفردية","ضريبة الفريلانس","العمل الحر","ضريبة على المبيعات للمشروع","شركة صغيرة","نسبة ضريبة المشروع","القانون 6 لسنة 2025","ضريبة النشاط التجاري","ضريبة المهنة","خصم تحت حساب الضريبة","دفعات مقدمة","دفعات تحت الحساب","الشركة الصغيرة","ضريبة المنشأة","مشروع","اعمال","تيرن اوفر"],
  keysEn:["small business tax","simplified tax regime","turnover tax","freelance tax","sole proprietorship tax","Law 6 of 2025","turnover","freelance","sme","small business"],
  src:{law:"قانون 6 لسنة 2025 بشأن بعض الحوافز والتيسيرات الضريبية", art:"المواد 3 و4 و5 و7–13", from:"من أول الشهر التالي للنشر — أي من 1 مارس 2025", status:"live", url:"https://www.eta.gov.eg/sites/default/files/2025-02/law_no.6.of_.2025.pdf", urlLabel:"نص القانون 6 لسنة 2025 (مصلحة الضرائب)", note:""} },

{ id:"sme-old-flat",
  ar:{t:"المبالغ القطعية القديمة للمشروعات الصغيرة (ملغاة)",
      a:"النظام القديم كان بيحدد مبلغ ضريبة قطعي حسب حجم الأعمال: 1,000 جنيه لو أقل من 250 ألف، 2,500 جنيه من 250 ألف لأقل من 500 ألف، و5,000 جنيه من 500 ألف لأقل من مليون.\nالنظام ده كان في المواد 85 و86 و87 والمواد 93–99 من قانون تنمية المشروعات 152 لسنة 2020، واتلغت بالمادة 15 من القانون 6 لسنة 2025 اللي بيشتغل من 1 مارس 2025. يعني من التاريخ ده المبالغ القطعية مش سارية، واللي ينطبق هو نِسب القانون 6 لسنة 2025 على حجم الأعمال لو المشروع طلب الاستفادة.\nللفترات القديمة فيه معالجة انتقالية في المادة الرابعة من القانون 151 لسنة 2026 بتربط الضرائب غير النهائية للمنشآت اللي رقم أعمالها أقل من 10 مليون عن الفترات الضريبية اللي تبدأ من 1 يناير 2023 لحد ما قبل مارس 2025 — مش من 2022، والتاريخ ده اتصلح باستدراك الجريدة الرسمية عدد 32 مكرر (8 أغسطس 2026). والأرقام مش كلها قطعية: المشروعات اللي حجم أعمالها لحد مليون جنيه بتتحاسب بالمبالغ القطعية القديمة (1,000 / 2,500 / 5,000)، واللي بين مليون و10 مليون بتتحاسب بنسبة من حجم الأعمال: 0.5% من مليون لأقل من 2 مليون، 0.75% من 2 مليون لأقل من 3 مليون، و1% من 3 مليون لـ10 مليون. يعني سؤال «ضريبة 2023» إجابته غير سؤال «ضريبة 2026»."},
  en:{t:"The old flat-amount SME tax (repealed)",
      a:"The former system set a flat amount by turnover: EGP 1,000 under 250,000; EGP 2,500 from 250,000 to under 500,000; EGP 5,000 from 500,000 to under 1m. It sat in Arts. 85, 86, 87 and 93–99 of the SME Development Law 152 of 2020 and was repealed by Art. 15 of Law 6 of 2025, in force from 1 March 2025. For earlier periods, Art. 4 of Law 151 of 2026 sets transitional assessments for businesses with turnover under EGP 10m for tax periods starting on or after 1 January 2023 up to before March 2025 (not 2022: a Gazette erratum of 8 August 2026 corrected that date). The old flat amounts apply only up to EGP 1m of turnover; between EGP 1m and 10m the assessment is a percentage of turnover: 0.5% from 1m to under 2m, 0.75% from 2m to under 3m, and 1% from 3m to 10m."},
  keys:["النظام القديم","قانون 152","المبلغ القطعي","الف جنيه ضريبة","5000 جنيه","2500 جنيه","ضريبة قطعية","قانون تنمية المشروعات","هل النظام القديم لسه شغال","اتلغى","المواد 85","قطعي","المبالغ القطعية","مبلغ قطعي"],
  keysEn:["old sme tax","flat tax 152","repealed sme tax","law 152 of 2020"],
  src:{law:"قانون 6 لسنة 2025 — المادة 15 (تلغي المواد 85 و86 و87 والمواد 93–99 من قانون 152 لسنة 2020)", art:"المادة 15، والمادة الرابعة من القانون 151 لسنة 2026 (المعالجة الانتقالية)", from:"انتهى سريان المبالغ القطعية في 28 فبراير 2025", status:"ended", url:"https://www.eta.gov.eg/sites/default/files/2025-02/law_no.6.of_.2025.pdf", urlLabel:"نص القانون 6 لسنة 2025 (المادة 15)", note:"المادة الرابعة من القانون 151 لسنة 2026 تسري على الفترات التي تبدأ من 1 يناير 2023 — صُحّح التاريخ باستدراك الجريدة الرسمية عدد 32 مكرر (8 أغسطس 2026). مدخل مقصود للعرض: نفس السؤال كان له جواب مختلف قبل 1 مارس 2025."} },

{ id:"settle-unregistered",
  ar:{t:"تسوية أوضاع غير المسجلين (قانون 5 لسنة 2025): انتهت مواعيدها",
      a:"قانون 5 لسنة 2025 اتعمل عشان اللي بيزاول نشاط ومش مسجل في الضرايب، وسريانه بدأ 13 فبراير 2025، يعني اليوم اللي بعد نشره في الجريدة الرسمية عدد 6 مكرر (و) بتاريخ 12 فبراير 2025 (م 11).\n- م 2: مفيش محاسبة ضريبية لغير المسجلين عن الفترات اللي قبل 13 فبراير 2025 (ضريبة دخل، قيمة مضافة، دمغة، رسم تنمية موارد مالية)، والتاريخ ده بيتحسب بداية مزاولة النشاط حكمًا في تطبيق قانوني الدخل والقيمة المضافة. بشروط: تقديم طلب التسجيل خلال 3 شهور من تاريخ العمل بالقانون، وميكونش المصلحة بدأت إجراءات ضد طالب التسجيل قبل التاريخ ده، وتقديم كل مستندات التسجيل على المنظومات الإلكترونية.\n- م 3: اللي مقدمش إقرارات عن أي فترة من 2020 لحد ما قبل 13 فبراير 2025 يقدر يقدمها، واللي قدم يقدر يقدم إقرارات معدلة، من غير مقابل تأخير ولا ضريبة إضافية عن الفترة اللي بين الإقرار الأصلي والمعدل، بشرط التقديم خلال 6 شهور من تاريخ العمل بالقانون.\n- م 4–7 (كلها عن فترات انتهت قبل 1 يناير 2020): اللي كان عنده فحص تقديري كان يقدر يطلب إنهاء المنازعة مقابل 30% من الضريبة المستحقة بواقع الإقرار المقدم، أو قيمة الضريبة بواقع آخر اتفاق سابق مضافًا إليها 40% في حالات عدم تقديم الإقرار أو تقديمه بدون ضريبة مستحقة أو منتهيًا بخسائر؛ واللي كان عنده فحص كان يقدر يطلب إنهاء المنازعة مقابل التجاوز عن 100% من مقابل التأخير والضريبة الإضافية والمبالغ الإضافية بشرط سداد أصل دين الضريبة كاملًا خلال 3 شهور من تقديم الطلب. وكل ده كان مشروط بتقديم الطلب في الميعاد اللي تحت، ومبقاش متاح دلوقتي.\nالمواعيد: 3 شهور من 13 فبراير 2025، واتمدت مرة واحدة بقرار وزير المالية 167 لسنة 2025 ثلاثة شهور كمان، من 13 مايو 2025 لحد 12 أغسطس 2025، والقرار شمل ميعاد طلب التسجيل في م 2 وميعاد طلبات إنهاء المنازعة في م 6. القانون ما بيسمحش بمد تاني.\nيعني النهارده المواعيد قفلت: اللي سجل وسوّى في الميعاد استفاد وحقه ثابت، واللي مدخلش في الميعاد مبقى ليه استفادة من القانون ده. والمادة 8 بتنص إن إنهاء المنازعة مش بيرجّع فلوس اتدفعت قبل كده.\nواللي لسه مفتوح: الانضمام للنظام المبسط بالقانون 6 لسنة 2025 (حجم أعمال لحد 20 مليون جنيه) مستمر ومفيش له مدة، والنسب المخفضة بتبدأ من تاريخ الانضمام — لكن العفو عن الفترات اللي قبل الانضمام كان مشروط بالتسجيل حتى 12 أغسطس 2025، فمش متاح دلوقتي."},
  en:{t:"Settling unregistered taxpayers (Law 5 of 2025): the deadlines have passed",
      a:"Law 5 of 2025 was made for people carrying on an activity without being registered for tax. It took effect on 13 February 2025, the day after it was published in the Official Gazette, issue 6 bis (و) of 12 February 2025 (Art. 11).\n- Art. 2: no tax assessment against unregistered persons for periods before 13 February 2025 (income tax, VAT, stamp duty, the state resources development fee), and that date counts as the start of activity under the income tax and VAT laws. Conditions: apply to register within three months of the law taking effect, no action had been taken against the applicant before that date, and all registration documents filed on the Authority's electronic systems.\n- Art. 3: anyone who had not filed returns for any period from 2020 up to before 13 February 2025 may file them, and anyone who did file may file amended returns, with no delay compensation or additional tax for the gap between the original and the amended return, provided the filing is done within six months of the law taking effect.\n- Arts. 4-7 (all about periods that ended before 1 January 2020): a taxpayer who had an estimated assessment could ask to close the dispute against 30% of the tax due on the return filed, or the tax due under the last previous agreement plus 40% where no return was filed, the return showed no tax due, or it ended in tax losses; a taxpayer who had been inspected could ask to close it against a waiver of 100% of the delay compensation, additional tax and additional amounts, provided the principal was paid in full within three months of filing the request. All of it was conditional on filing inside the window below, and none of it is available now.\nDeadlines: three months from 13 February 2025, extended once by the Minister of Finance's Decision 167 of 2025 for three more months, from 13 May 2025 to 12 August 2025, and that decision covered the registration application in Art. 2 and the dispute-closing requests in Art. 6. The law allows no second extension.\nSo the windows have closed: whoever registered and settled in time keeps the benefit, and whoever did not gets nothing from this law now. Art. 8 also says that closing a dispute gives no right to a refund of money already paid.\nWhat is still open: joining the simplified regime under Law 6 of 2025 (turnover up to EGP 20m) has no deadline, and the reduced rates run from the date of joining. The wipe of periods before joining was conditional on registering by 12 August 2025, so it is not available now."},
  keys:["تسوية","تسوية الأوضاع","تسوية الممولين","تسوية الملف الضريبي","غير المسجلين","غير مسجل","مش مسجل","مش مسجل في الضرايب","قانون 5 لسنة 2025","قانون 5","التسجيل المتأخر","تسجيل متأخر","بداية مزاولة النشاط","فترات سابقة","سنين فاتت","ضريبة عن سنين فاتت","إقرارات معدلة","قرار 167 لسنة 2025","مد المدة"],
  keysEn:["settle unregistered","unregistered taxpayer","law 5 of 2025","late registration","start of activity","previous tax periods","amended returns","settlement of status","ministerial decision 167 of 2025"],
  src:{law:"قانون 5 لسنة 2025 في شأن تسوية أوضاع بعض الممولين والمكلفين، ومعه قرار وزير المالية 167 لسنة 2025 بمد المدة", art:"المواد 2 و3 و6 و8 و11 (ومعاها المواد 4–7 لإنهاء المنازعات)", from:"من 13 فبراير 2025 (اليوم التالي للنشر)، والمواعيد انتهت في 12 أغسطس 2025", status:"ended", verified:"2026-12-09", url:"https://eta.gov.eg/sites/default/files/2025-02/law_no.5.of_.2025.pdf", urlLabel:"نص القانون 5 لسنة 2025 (مصلحة الضرائب)", note:"القانون نفسه ساري، لكن المواعيد اللي كان بيمنحها انتهت. المدة اتمدت مرة واحدة بقرار وزير المالية 167 لسنة 2025 المنشور في الجريدة الرسمية 10 مايو 2025، وبيان المصلحة بتاريخ 10 مايو 2025 بيحدد المد من 13 مايو 2025 لحد 12 أغسطس 2025."} },

{ id:"corporate-rate",
  short:"سعر الضريبة على أرباح الشركات 22.5%", ar:{t:"سعر الضريبة على أرباح الشركات",
      a:"السعر العام على صافي أرباح الأشخاص الاعتبارية 22.5% من صافي الأرباح السنوية، ووعاء الضريبة بيتقرّب لأقرب 10 جنيهات أقل (المادة 49).\n- استثناءات بسعر 40%: هيئة قناة السويس، والهيئة المصرية العامة للبترول، والبنك المركزي.\n- شركات البحث عن البترول والغاز وإنتاجها: 40.55%.\n- لو الشركة داخلة في النظام المبسط بالقانون 6 لسنة 2025، الضريبة بتبقى نسبة من حجم الأعمال مش 22.5% على الربح."},
  en:{t:"Corporate income tax rate",
      a:"The general rate on the net annual profits of legal persons is 22.5% (Art. 49), with the tax base rounded down to the nearest EGP 10. Exceptions at 40%: the Suez Canal Authority, the Egyptian General Petroleum Corporation and the Central Bank; oil and gas exploration and production companies pay 40.55%. A company inside the Law 6 of 2025 simplified regime pays a percentage of turnover instead."},
  keys:["ضريبة أرباح الشركات","نسبة الضريبة على الأرباح","ضريبة الشركات","ضريبة الارباح","ارباح الشركة","22.5","ضريبة الاشخاص الاعتبارية","شركة مساهمة","ضريبة الدخل للشركة","نسبة الشركات"],
  keysEn:["corporate tax","company tax rate","22.5 percent","legal persons tax","corporate","company"],
  src:{law:"قانون الضريبة على الدخل 91 لسنة 2005 — المادة 49", art:"المادة 49: الفقرة الأولى (22.5%) كما استُبدلت بالقانون 96 لسنة 2015، والفقرة الثانية (40% و40.55%) بنص القانون 91 لسنة 2005 نفسه", from:"ساري", status:"live", url:"https://www.wipo.int/wipolex/ar/legislation/details/20194", urlLabel:"قانون 91 لسنة 2005 — النص المعدل (WIPO Lex)", textAsOf:"16 لسنة 2020", note:"النسخة المعدلة حتى القانون 16 لسنة 2020: 22.5% في الفقرة الأولى، و40% لهيئة قناة السويس والهيئة المصرية العامة للبترول والبنك المركزي، و40.55% لشركات البحث عن البترول والغاز وإنتاجها في الفقرة الثانية."} },

{ id:"vat-rate",
  ar:{t:"سعر ضريبة القيمة المضافة",
      a:"السعر العام 14% على السلع والخدمات (من العام المالي 2017/2018، وكان 13% في 2016/2017).\n- استثناء: 5% على الآلات والمعدات المستخدمة في إنتاج سلعة أو أداء خدمة، ما عدا الأتوبيسات وسيارات الركوب، والأجهزة المستخدمة في الأغراض الطبية في حكمها.\n- التصدير: صفر% بشروط وأوضاع اللائحة التنفيذية.\n- في الجدول المرافق للقانون سلع وخدمات بسعر خاص (ضريبة الجدول)، فلازم تراجع بندها قبل الحساب."},
  en:{t:"VAT rate",
      a:"The general VAT rate is 14% (since FY2017/2018; it was 13% in FY2016/2017). Machinery and equipment used in producing goods or performing a service are at 5%, except buses and passenger cars, with medical devices treated the same. Exports are zero-rated subject to the executive regulations. The annexed schedule carries special rates for listed goods and services."},
  keys:["ضريبة القيمة المضافة كام","كام في المية الضريبة","هل انا مطالب اسجل","مطالب اسجل","اسجل ولا لاء","هل اسجل","حد التسجيل","التسجيل في ضريبة القيمة المضافة","الزام التسجيل","تسجيل الممول","vat registration","registration threshold"],
  keysEn:["vat rate","value added tax","vat 14","vat on services"],
  src:{law:"قانون الضريبة على القيمة المضافة 67 لسنة 2016 — المادة 3 (الفقرة الأولى) كما استُبدلت بالقانون 149 لسنة 2026", art:"المادة 3 (الفقرة الأولى)", from:"14% من العام المالي 2017/2018", status:"live", url:"https://portal.eta.gov.eg/sites/default/files/2026-08/law.no_.149.of_.2026.pdf", urlLabel:"نص القانون 149 لسنة 2026 (الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)", note:"النص الحالي للمادة 3/1 كما أعاد القانون 149 لسنة 2026 كتابته: 13% في 2016/2017 و14% من 2017/2018، و5% للآلات والمعدات والأجهزة الطبية. النسب لم تتغير."} },
{ id:"vat-machinery-postponement",
  ar:{t:"تأجيل ضريبة الماكينات والأجهزة الطبية للمصانع (م 28 مكررًا)",
      a:"قانون 149 لسنة 2026 زوّد مادة 28 مكررًا على قانون القيمة المضافة 67 لسنة 2016: أداء الضريبة المستحقة على الآلات والمعدات والأجهزة الطبية الواردة من الخارج أو المشتراة من السوق المحلية للمصانع والوحدات الإنتاجية لاستخدامها في الإنتاج الصناعي بيتعلق لمدة سنة من تاريخ الإفراج عنها جمركيًا أو الشراء من السوق المحلية.\n- المصلحة تقدر تمد المدة لأسباب مبررة تقبلها، لمدة أو مدد أخرى بحد أقصى 3 سنوات في مجموعها.\n- لو ثبت للمصلحة إنها استُخدمت في الإنتاج الصناعي خلال المدة دي، بتُعفى من الضريبة.\n- وفي الحالة دي يحظر على المنتج الصناعي يتصرف فيها في غير الأغراض اللي اتعفت عشانها خلال الخمس سنوات التالية للإعفاء، قبل إخطار المصلحة وسداد الضريبة المستحقة على حالتها وقيمتها والفئة السارية في تاريخ السداد.\n- ولو المدة عدّت من غير استخدام في الإنتاج الصناعي، الضريبة والضريبة الإضافية تبقى واجبة الأداء من تاريخ الإفراج الجمركي أو الشراء لحد تاريخ السداد.\n- والأجهزة اللي تُستخدم في الأغراض الطبية في حكم الأجهزة الطبية في تطبيق المادة.\n- السعر اللي بيتحسب عليه في الأصل 5% على الآلات والمعدات والأجهزة الطبية المستخدمة في إنتاج سلعة أو أداء خدمة، ما عدا الأتوبيسات وسيارات الركوب (م 3/1).\nملحوظة: القواعد والإجراءات التفصيلية بتحددها اللائحة التنفيذية."},
  en:{t:"Deferring VAT on machinery and medical devices for factories (Art. 28 bis)",
      a:"Law 149 of 2026 added Article 28 bis to VAT Law 67 of 2016: payment of the VAT due on machinery, equipment and medical devices imported from abroad or bought in the local market by factories and production units, for use in industrial production, is suspended for one year from customs release or from the local purchase.\n- The Authority may extend the period, for justified reasons it accepts, by one or more further periods, up to three years in total.\n- If the Authority establishes that they were used in industrial production during that period, they are exempt from the tax.\n- The industrial producer may then not dispose of them for purposes other than those they were exempted for during the five years following the exemption, before notifying the Authority and paying the tax due on their condition, value and the rate in force on the date of payment.\n- If the period passes without use in industrial production, the tax and the additional tax are due from the customs release or purchase date until the payment date.\n- Devices used for medical purposes are treated as medical devices under this article.\n- The rate they carry is 5% for machinery, equipment and medical devices used in producing a good or performing a service, except buses and passenger cars (Art. 3(1)).\nNote: the executive regulations set the detailed rules and procedures."},
  keys:["تأجيل ضريبة الماكينات","الأجهزة الطبية","الآلات والمعدات","الإنتاج الصناعي","المصانع","مادة 28 مكرر","ضريبة الماكينات","إعفاء الأجهزة الطبية","معدات المصنع","الوحدات الإنتاجية"],
  keysEn:["vat on machinery","deferral of vat","medical devices vat","machinery for industrial production","article 28 bis"],
  src:{law:"قانون الضريبة على القيمة المضافة 67 لسنة 2016 — المادة 28 مكررًا (أُضيفت بالقانون 149 لسنة 2026)، ومعها المادة 3 (الفقرة الأولى)", art:"المادة 28 مكررًا — والمادة 3/1", from:"ساري من 29 يوليو 2026 (اليوم التالي للنشر في الجريدة الرسمية 30 مكرر أ بتاريخ 28 يوليو 2026)", status:"live", verified:"2026-12-09", url:"https://eta.gov.eg/sites/default/files/2026-08/law.no_.149.of_.2026.pdf", urlLabel:"نص القانون 149 لسنة 2026 (الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)", note:"المادة 28 مكررًا جديدة بالكامل، والنص منقول من الجريدة الرسمية: تعليق سنة قابلة للامتداد لثلاث سنوات، وإعفاء مشروط بإثبات الاستخدام في الإنتاج الصناعي، وحظر تصرف 5 سنوات قبل الإخطار والسداد."} },

{ id:"vat-refund-balance",
  short:"استرداد رصيد ضريبة القيمة المضافة الدائن", ar:{t:"استرداد الرصيد الدائن في القيمة المضافة: 3 شهور للمشروعات الصغيرة",
      a:"الرصيد الدائن (الضريبة اللي اتدفعت زيادة على اللي مستحق) بيتطلب استرداده بعد ما يمر عليه أكثر من أربع فترات ضريبية متتالية (م 30 — الفقرة الأولى — بند 3 من قانون القيمة المضافة 67 لسنة 2016، كما استُبدل بالقانون 149 لسنة 2026).\n- استثناء: الرصيد الدائن للمكلفين من المشروعات الخاضعة لقانون 6 لسنة 2025 (المشروعات اللي حجم أعمالها السنوي ما يتجاوزش 20 مليون جنيه) بيكفي إن يمر عليه أكثر من ثلاثة أشهر.\n- يعني المشروع الصغير اللي داخل القانون ده ميعاد استرداد رصيده أقصر من غيره.\nملحوظة: المستندات وإجراءات طلب الاسترداد التفصيلية في قرارات الوزير واللائحة."},
  en:{t:"Refunding a VAT credit balance: three months for small businesses",
      a:"A credit balance (VAT paid in excess of what is due) can be claimed for refund once more than four consecutive tax periods have passed over it (Art. 30, paragraph 1, item 3 of VAT Law 67 of 2016, as substituted by Law 149 of 2026).\n- Exception: for a credit balance held by taxpayers under Law 6 of 2025 (businesses whose annual turnover does not exceed EGP 20 million), it is enough that more than three months have passed.\n- So a small business under that law reaches its refund sooner than anyone else.\nNote: the detailed documents and steps for a refund request sit in ministerial decisions and the executive regulations."},
  keys:["رصيد القيمة المضافة","استرداد ضريبة القيمة المضافة","استرداد الضريبة الزيادة","الرصيد الدائن","استرداد الرصيد","رصيد ضريبة المضافة","رد رصيد القيمة المضافة","استرداد رصيد ضريبة المبيعات","الرصيد الدائن في القيمة المضافة","رصيد ضريبة القيمة المضافة","استرداد رصيد ضريبة القيمة المضافة","أربع فترات ضريبية","ثلاثة أشهر"],
  keysEn:["vat credit balance","refund credit balance","vat refund threshold","four tax periods","credit balance refund"],
  src:{law:"قانون الضريبة على القيمة المضافة 67 لسنة 2016 — المادة 30 (الفقرة الأولى — بند 3) كما استُبدلت بالقانون 149 لسنة 2026", art:"المادة 30 — الفقرة الأولى — بند 3", from:"ساري من 29 يوليو 2026 (اليوم التالي للنشر في الجريدة الرسمية 30 مكرر أ بتاريخ 28 يوليو 2026)", status:"live", verified:"2026-12-09", url:"https://eta.gov.eg/sites/default/files/2026-08/law.no_.149.of_.2026.pdf", urlLabel:"نص القانون 149 لسنة 2026 (الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)", note:"النص بيقول «أكثر من ثلاثة أشهر» للمكلفين الخاضعين للقانون 6 لسنة 2025، مش ثلاث فترات."} },

{ id:"vat-registration",
  ar:{t:"حد التسجيل في ضريبة القيمة المضافة",
      a:"لو إجمالي مبيعاتك من السلع والخدمات الخاضعة (والمعفاة منها) وصل 500 ألف جنيه خلال 12 شهر، لازم تتقدم للمصلحة بطلب تسجيل خلال 30 يوم من تاريخ بلوغ الحد.\n- المستورد أو المصدر أو وكيل التوزيع بيسجل مهما كان حجم معاملاته.\n- الشخص الطبيعي اللي مش بيمارس نشاط بيع سلعة أو أداء خدمة مش ملزم بالتسجيل لو وصل الحد.\n- يجوز بقرار من الوزير تعديل حد التسجيل."},
  en:{t:"VAT registration threshold",
      a:"Once total sales of taxable and exempt goods and services reach EGP 500,000 in twelve months, you must apply to register within 30 days of reaching the threshold. Importers, exporters and distributors must register regardless of volume; an individual not carrying on a supply activity is not caught by the threshold. The Minister may amend the threshold."},
  keys:["حد التسجيل في ضريبة القيمة المضافة","حد التسجيل","التسجيل في القيمة المضافة","500 الف","متى اسجل","تسجيل ضريبة المبيعات","حد المبيعات","لازم اسجل ضرايب",
        "ملزم بالتسجيل","امتى اكون ملزم","التسجيل في ضريبة المبيعات","ملزم","الزام بالتسجيل","اسجل في الضريبة","حد الاعفاء من التسجيل"],
  keysEn:["vat registration","registration threshold","500000 vat","when to register for vat","registration","threshold",
          "when must i register","liable to register","must i register for vat","sales tax registration"],
  src:{law:"قانون الضريبة على القيمة المضافة 67 لسنة 2016", art:"المادة 16", from:"ساري", status:"live", url:"https://portal.eta.gov.eg/sites/default/files/2024-03/vat-law_no.67-2016.pdf", urlLabel:"نص قانون 67 لسنة 2016", note:""} },

{ id:"dividends",
  ar:{t:"ضريبة توزيعات الأرباح",
      a:"توزيعات الأرباح بتخضع لضريبة 10% بدون خصم أي تكاليف، وبتنزل لـ 5% لو الأوراق المالية مقيدة في بورصة الأوراق المالية المصرية (المادة 56 مكررًا كما استُبدلت بالقانون 151 لسنة 2026).\n- التوزيعات في صورة أسهم مجانية مش خاضعة.\n- اللي بيوزع بيحجز الضريبة ويوردها للإدارة المركزية للخصم والتحصيل خلال 5 أيام عمل من بداية الشهر التالي للشهر اللي تم فيه التحصيل.\n- أرباح المنشأة الدائمة لغير المقيم بتعتبر موزعة حكمًا خلال 60 يوم من ختام السنة المالية."},
  en:{t:"Dividend tax",
      a:"Profit distributions are taxed at 10% with no deduction of costs, reduced to 5% where the securities are listed on the Egyptian Exchange (Art. 56 bis as replaced by Law 151 of 2026). Distributions in the form of bonus shares are not taxed. The distributor withholds and remits within five working days from the start of the month following collection. A non-resident's permanent establishment profits are deemed distributed within 60 days of the financial year end."},
  keys:["الشركة بتوزع أرباح","بتوزع أرباح","توزيع أرباح الشركة","توزيعات الارباح","ارباح الاسهم","الاسهم المجانية","ضريبة التوزيعات","حصة الارباح","الارباح الموزعة","توزيع ارباح","ارباح موزعة","ارباح المساهمين","المساهمين","الارباح اللي بتتوزع","dividend","shareholders"],
  keysEn:["dividend tax","profit distribution","bonus shares"],
  src:{law:"قانون 91 لسنة 2005 — المادة 56 مكررًا كما استُبدلت بالقانون 151 لسنة 2026", art:"المادة 56 مكررًا", from:"من 29 يوليو 2026 (اليوم التالي لنشر القانون 151 لسنة 2026)", status:"live", url:"https://eta.gov.eg/sites/default/files/2026-08/law.no_.151.of_.2026.pdf", urlLabel:"نص القانون 151 لسنة 2026 (الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)", note:""} },

{ id:"realestate",
  ar:{t:"ضريبة التصرف في العقارات (2.5%)",
      a:"من 29 يوليو 2026 بقى في ضريبة 2.5% على إجمالي قيمة التصرف في العقارات المبنية أو الأراضي المعدة للبناء، مهما تعددت التصرفات، سواء العقود مشهرة أو غير مشهرة (قانون 151 لسنة 2026، المادة 42 — وردت في النص المنشور برقم 43 وصُحّح ترقيمها باستدراك الجريدة الرسمية عدد 32 مكرر في 8 أغسطس 2026).\n- الخاضع للضريبة: البيع أو الوصية أو التبرع أو الهبة لغير الأصول والأزواج والفروع، أو تقرير حق انتفاع، أو تأجير لمدة تزيد على 50 سنة. أما التصرف للأصول أو الأزواج أو الفروع فمش خاضع.\n- بتسري على تصرف الوارث في العقارات اللي آلت له بالميراث.\n- اللي بيدفع: المتصرف، خلال 60 يوم من تاريخ التصرف، ومقابل التأخير بيسري من اليوم التالي لانتهاء المدة.\n- مش خاضع: البيوع الجبرية إدارية أو قضائية، نزع الملكية للمنفعة العامة أو للتحسين، والتبرع للحكومة ووحدات الإدارة المحلية والأشخاص الاعتبارية العامة والمشروعات ذات النفع العام. والقرى مستثناة.\n- تقديم العقار كحصة عينية في شركة مساهمة مستثنى بشرط عدم التصرف في الأسهم المقابلة 5 سنين.\n- القيمة بتتحدد بما هو مدرج بعقد التصرف، والعبء على المصلحة لو مش ملتزم بالقيمة."},
  en:{t:"Real property disposal tax (2.5%)",
      a:"From 29 July 2026 a 2.5% tax applies to the total disposal value of built property or building land, however many disposals, registered or not (Law 151 of 2026, Article 42; the published text numbered it 43, and a Gazette supplement of 8 August 2026 corrected the numbering). Taxable: sale, will, donation or gift to anyone other than ascendants, spouses and descendants; granting a usufruct; or a lease over 50 years. An heir's disposal of inherited property is covered. The disposer pays within 60 days of the disposal, with delay compensation running from the day after. Forced sales, expropriation, and donations to the state or public bodies are excluded, as are villages. Property contributed as an in-kind share in a joint-stock company is exempt if the matching shares are held five years."},
  keys:["التصرفات العقارية","بيع شقة","بيع عقار","2.5%","ضريبة العقار","ضريبة الشقة","ضريبة الارض","بيع الارض","العقارات","ضريبة التصرف","شهر العقاري","هبة عقار","ضريبة الميراث العقاري","بعت شقة","بعت عقار","شقة","عقار","تمليك","البيع في العقار"],
  keysEn:["property disposal tax","real estate tax 2.5","selling an apartment tax","land sale tax","apartment","property","land","real estate","flat","selling property"],
  src:{law:"قانون 151 لسنة 2026 بتعديل قانون 91 لسنة 2005 — المادة 42", art:"المادة 42 (وردت في النص المنشور برقم 43 وصُحّح ترقيمها باستدراك الجريدة 32 مكرر — 8 أغسطس 2026)", from:"من 29 يوليو 2026 (اليوم التالي للنشر)", status:"live", url:"https://eta.gov.eg/sites/default/files/2026-08/law.no_.151.of_.2026.pdf", urlLabel:"نص القانون 151 لسنة 2026", note:"الترقيم وحده هو ما صُحّح (43 ← 42)؛ الحكم الموضوعي (2.5% وسداد خلال 60 يومًا) ثابت في النص."} },

{ id:"investment",
  ar:{t:"الحوافز الاستثمارية في قانون الاستثمار 72 لسنة 2017",
      a:"المشروعات اللي بتقام بعد العمل بالقانون وبتتفق مع الخريطة الاستثمارية ليها حافز استثماري خصم من صافي الأرباح الخاضعة للضريبة:\n- القطاع (أ) — المناطق الأكثر احتياجًا للتنمية: خصم 50% من التكاليف الاستثمارية.\n- القطاع (ب) — باقي الجمهورية لأنشطة محددة (منها المشروعات المتوسطة والصغيرة، وكثيفة العمالة، والطاقة الجديدة والمتجددة، والمشروعات اللي إنتاجها بيصدّر، وصناعات محددة): خصم 30%.\n- الحافز ما يزيدش على 80% من رأس المال المدفوع حتى بدء النشاط، ومدة الخصم ما تزيدش على 7 سنين من بدء مزاولة النشاط.\n- شرط: شركة أو منشأة جديدة، تتأسس خلال 3 سنين من العمل باللائحة (يجوز مدها لمدد مجموعها 9 سنين)، حسابات منتظمة، وميكونش استخدم أصول منشأة قائمة أو صفّاها عشان المشروع الجديد.\n- وفي المادة 11 مكررًا حافز نقدي من 35% لـ 55% من الضريبة المسددة لأنشطة صناعية بتحددها قرارات مجلس الوزراء، بشرط تمويل بالنقد الأجنبي من الخارج بنسبة 50% على الأقل وبدء النشاط خلال 6 سنين."},
  en:{t:"Investment incentives under Law 72 of 2017",
      a:"Projects established after the law and matching the investment map get an incentive deducted from taxable net profits: 50% of investment costs in Sector A (areas most in need of development) and 30% in Sector B for listed activities including SMEs, labour-intensive projects, renewables, export-oriented projects and named industries. The incentive may not exceed 80% of paid-in capital at commencement and the deduction period may not exceed seven years. Conditions: a new company, incorporated within three years of the regulations (extendable to nine), proper books, and no use of assets of an existing entity or its liquidation. Art. 11 bis adds a cash incentive of 35–55% of tax paid for designated industrial activities, requiring at least 50% foreign-currency financing and commencement within six years."},
  keys:["الحوافز الاستثمارية","قانون الاستثمار","حافز استثماري","القطاع أ","الخريطة الاستثمارية","اعفاءات المستثمرين","مشروع صناعي","الحافز النقدي","72 لسنة 2017","حوافز","حافز","اعفاءات"],
  keysEn:["investment incentives","investment law 72","sector a incentive","cash incentive 35 55","incentive","incentives"],
  src:{law:"قانون الاستثمار 72 لسنة 2017", art:"المواد 11 و11 مكررًا و12 (بآخر تعديل بالقانون 160 لسنة 2023)", from:"ساري", status:"live", url:"https://gafiadmin.gafi.gov.eg/media/p5edrscs/investmentlaw72_ar-final.pdf", urlLabel:"نص قانون الاستثمار (الهيئة العامة للاستثمار)", note:""} },

{ id:"tax-card",
  short:"البطاقة الضريبية الدائمة (5 سنوات) لمشروع جاهز بمستنداته", ar:{t:"البطاقة الضريبية",
      a:"مأمورية الضرائب بتصدر البطاقة الضريبية للممول المسجل خلال 5 أيام عمل من الطلب، ومدة سريانها 5 سنين من تاريخ الإصدار، وليك حق التجديد أو استخراج بدل فاقد أو تالف.\n- مفيش جهة حكومية أو غير حكومية تتعامل معاك إلا بالبطاقة الضريبية أو شهادة التسجيل، والبطاقة بقت ضمن إجراءات التأسيس أو الترخيص بمزاولة النشاط أو تجديده.\n- شهادة التسجيل بتتفيد تسجيلك وبتتصدر خلال 5 أيام عمل من التسجيل.\n- من 29 يوليو 2026 (القانون 150 لسنة 2026) بقى للمصلحة إنها تمنح، بناءً على طلب الممول، بطاقة ضريبية مؤقتة لمدة 8 شهور لأغراض استكمال إجراءات تأسيس النشاط وترخيصه (المادة 27 مكررًا). البطاقة المؤقتة مش مسموح استخدامها في إصدار فواتير أو إيصالات إلكترونية، وأي مستحقات للمصلحة خلال مدة سريانها بتتوفي من تاريخ انتهاء صلاحيتها."},
  en:{t:"Tax card",
      a:"The tax office issues a tax card to a registered taxpayer within five working days of the request; it is valid for five years and can be renewed or replaced if lost or damaged. No government or private body may deal with you without the tax card or registration certificate, and the card is now part of incorporation or activity licensing and renewal. The registration certificate is issued within five working days of registration.\n- Since 29 July 2026 (Law 150 of 2026) the Authority may, on the taxpayer's request, issue a temporary tax card valid eight months to complete incorporation and licensing procedures (Art. 27 bis). The temporary card may not be used to issue e-invoices or e-receipts, and amounts due to the Authority during its validity are paid from its expiry."},
  keys:["البطاقة الضريبية","بطاقة ضريبية","شهادة التسجيل","ازاي اطلع بطاقة","تأسيس شركة ورق","السجل التجاري والضريبي"],
  keysEn:["tax card","registration certificate","tax registration","card"],
  src:{law:"قانون الإجراءات الضريبية الموحد 206 لسنة 2020 — المادتان 27 و27 مكررًا (المضافة بالقانون 150 لسنة 2026)", art:"المادتان 27 و27 مكررًا", from:"ساري — المادة 27 مكررًا من 29 يوليو 2026", status:"live", url:"https://eta.gov.eg/sites/default/files/2026-08/law.no_.150.of_.2026.pdf", urlLabel:"نص القانون 150 لسنة 2026 (المادة 27 مكررًا — مصلحة الضرائب)", note:"مدد إصدار البطاقة (5 أيام عمل) وسريانها (5 سنين) في المادة 27 من قانون 206 لسنة 2020."} },

{ id:"einvoice",
  ar:{t:"حافز 5% للفاتورة والإيصال الإلكتروني",
      a:"الممول من الأشخاص الطبيعيين بيستحق حافز ما يجاوزش 5% من الضريبة المستحقة سنويًا لو قدّم فواتير وإيصالات إلكترونية (المادة 149، سارية من 16 يونيو 2023 بالقانون 30 لسنة 2023).\n- الضوابط والإجراءات التنفيذية بيصدرها وزير المالية، فالنسبة الفعلية وطريقة الصرف بيتحددوا بالقرار.\n- من نفس القانون: التكاليف والمصروفات لازم تكون مؤيدة بفاتورة إلكترونية من يوليو 2023، وبإيصال إلكتروني من يناير 2025، ويجوز للوزير مد المهلتين سنة."},
  en:{t:"5% incentive for e-invoices and e-receipts",
      a:"An individual taxpayer earns an incentive of up to 5% of the annual tax due when issuing e-invoices and e-receipts (Art. 149, in force from 16 June 2023 under Law 30 of 2023). The Minister of Finance sets the implementing rules, so the actual rate and payment method come from that decision. The same law requires costs and expenses to be supported by e-invoices from July 2023 and e-receipts from January 2025, each extendable by a year."},
  keys:["الفاتورة الالكترونية","الايصال الالكتروني","حافز 5%","منظومة الفاتورة","الفاتورة الإلكترونية","ايوصل الكتروني","خصم 5% من الضريبة","الفواتير الالكترونية","الزامية الفاتورة","الفاتورة بقت الزامية","الايصالات الالكترونية"],
  keysEn:["e-invoice","e-receipt","einvoice incentive 5","invoice","receipt"],
  src:{law:"قانون 91 لسنة 2005 — المادة 149 (أُضيفت بالقانون 30 لسنة 2023)", art:"المادة 149", from:"من 16 يونيو 2023", status:"live", url:"https://eta.gov.eg/sites/default/files/2024-03/law_no.30-2023.pdf", urlLabel:"نص القانون 30 لسنة 2023 (مصلحة الضرائب)", note:""} },

{ id:"objection",
  ar:{t:"الاعتراض على ربط الضريبة (الطعن) — 30 يومًا",
      a:"لو المصلحة أخطرتك بنموذج ربط الضريبة بتقدير أو تعديل، ليك حق الطعن عليه خلال 30 يومًا من تاريخ علمك بيه (م 55).\n- الطعن بيتقدم بصحيفة طعن على النموذج المعد، أصل و3 صور، بتودعها المأمورية المختصة أو المنظومة الإلكترونية للمصلحة، ولازم تحدد فيها كل أوجه الخلاف والأسباب الجوهرية اللي الطعن بيقوم عليها؛ والطعن اللي مش بيحدد أوجه الخلاف مايتعدش طعنًا (م 56).\n- المأمورية بتحيل الطعن للجنة الداخلية المختصة، واللجنة بتحدد جلسة خلال 30 يومًا من إيداع الصحيفة، وبتخطرك بالكتاب الموصى عليه أو بوسيلة إلكترونية لها حجية في الإثبات.\n- المأمورية بترسل الملف والأوراق والمستندات مع مذكرة بالرد على أسباب الطعن خلال 15 يومًا، واللجنة بتبت في الطعن خلال 60 يومًا من استلام الملف والمذكرة، وليها تمدد لمدة مماثلة مرة واحدة لو الأسباب جدية.\n- لو تم حجز أموال، ليك أن تطعن في قرار المصلحة أو قرار لجنة الطعن خلال 60 يومًا من تاريخ توقيع الحجز.\n- الـ30 يوم ميعاد سقوط: لو الطعن ماتقدمش في الميعاد، الربط بيبقى نهائيًا.\nملحوظة: النماذج وقرارات وزير المالية المنظمة للطعن بتتغير، فلو عندك ميعاد محدد في ملفك راجعه مع مأموريتك أو محاسبك."},
  en:{t:"Objection to a tax assessment: 30 days",
      a:"If the Authority notified you of an assessment (rabet) by estimate or amendment, you may object within 30 days of the date you knew of it (Art. 55).\n- The objection is filed on the prescribed objection statement, one original and three copies, lodged with the competent tax office or through the Authority's electronic system. It must set out every point of disagreement and the substantive grounds; an objection that does not state the points of disagreement is not treated as an objection (Art. 56).\n- The office refers it to the competent internal committee, which sets a hearing within 30 days of filing and notifies you by registered letter or by an electronic means with evidential value.\n- The office sends the file, papers and documents with a reply memorandum within 15 days; the committee decides within 60 days of receiving the file and memorandum, extendable once for a similar period where the grounds are serious.\n- Where money has been attached, you may challenge the Authority's decision or the committee's decision within 60 days of the date the attachment was signed.\n- The 30 days is a time limit: an objection not filed in time leaves the assessment final.\nNote: the forms and ministerial decisions regulating objections change, so check any date in your own file with your tax office or accountant."},
  keys:["الاعتراض على التقدير","الطعن على الربط","طعن","اعتراض","اعترض","اعترضت","صحيفة طعن","نموذج ربط الضريبة","ربط الضريبة","لجنة الطعن","اللجنة الداخلية","تقدير الضريبة","تعديل الضريبة","ميعاد الطعن","حجز اموال","ربط نهائي","التظلم من التقدير","إخطار بمبلغ","إخطار بتعديل","إخطار بتقدير","إخطار بربط الضريبة"],
  keysEn:["objection to assessment","appeal against assessment","tax assessment objection","objection statement","appeal committee","assessment became final","object to the assessment"],
  src:{law:"قانون الإجراءات الضريبية الموحد 206 لسنة 2020", art:"المادتان 55 و56 (مع المادتين 54 و57)", from:"ساري من اليوم التالي للنشر (20 أكتوبر 2020)", status:"live", verified:"2026-12-09", url:"https://www.eta.gov.eg/sites/default/files/2024-03/law_no.206-2020.pdf", urlLabel:"نص القانون 206 لسنة 2020 — مصلحة الضرائب المصرية", note:"لم تُعدَّل المادتان 55 و56 بالقانون 7 لسنة 2025 ولا بالقانون 150 لسنة 2026 (تعديل 28 يوليو 2026 مس المادة 38 فقرة أولى وأضاف 27 مكررًا)."} },

{ id:"tax-refund",
  short:"رد ضريبة دخل اتدفعت زيادة", ar:{t:"رد الضريبة المسددة بالزيادة — 45 يومًا",
      a:"لو سددت ضريبة زيادة، المصلحة ملزمة تردها في الحالات اللي القانون الضريبي حددها، والرد بيتم خلال 45 يومًا من تاريخ تقديم طلب الاسترداد مستوفيًا المستندات اللازمة قانونًا (م 53).\n- لو الرد اتأخر عن الـ45 يوم، بيستحق عليه مقابل تأخير محسوب على أساس سعر الائتمان والخصم المعلن من البنك المركزي في أول يناير السابق على تاريخ استحقاق رد الضريبة، مضافًا إليه 2%، مع استبعاد كسور الشهر والجنيه، وكله وفق الضوابط اللي بيصدر بها قرار من الوزير.\n- ولو الضرائب المخصومة أو المحصلة أكبر من الضريبة المستحقة على إقرارك، الزيادة بتتسوى على المستحقات الضريبية السابقة، ولو مفيش مستحقات المصلحة بترد الزيادة، إلا لو طلبت كتابةً إنها تتستخدم لسداد مستحقات مستقبلية (م 32).\nملحوظة: إجراءات ومستندات طلب الاسترداد التفصيلية في قرارات الوزير؛ لو الملف قديم أو كبير، حوّل السؤال لموظف."},
  en:{t:"Refund of tax paid in excess: 45 days",
      a:"Where you have paid more tax than is due, the Authority must refund it in the cases the tax law sets out, and the refund is made within 45 days of a refund request that carries the documents the law requires (Art. 53).\n- If the refund is later than 45 days, delay compensation is due, calculated on the credit and discount rate announced by the Central Bank on 1 January before the refund fell due, plus 2%, excluding fractions of a month and of a pound, all under rules issued by ministerial decision.\n- Where tax withheld or collected exceeds the tax due on your return, the excess is set against earlier tax liabilities; if there are none, the Authority refunds it unless you asked in writing for it to be kept against future liabilities (Art. 32).\nNote: the detailed steps and documents for a refund request sit in ministerial decisions; for an old or large file, hand the question to a person."},
  keys:["رد الضريبة","استرداد الضريبة","الضريبة الزائدة","طلب استرداد","رد الزيادة","فلوس زيادة","الضريبة المسددة بالزيادة","بترجع الضريبة","استرداد","ترجيع الضريبة"],
  keysEn:["tax refund","refund of excess tax","refund request","refund delay compensation","overpaid tax","how long does a tax refund take"],
  src:{law:"قانون الإجراءات الضريبية الموحد 206 لسنة 2020", art:"المادة 53 (ومعها المادة 32)", from:"ساري من اليوم التالي للنشر (20 أكتوبر 2020)", status:"live", verified:"2026-12-09", url:"https://www.eta.gov.eg/sites/default/files/2024-03/law_no.206-2020.pdf", urlLabel:"نص القانون 206 لسنة 2020 — مصلحة الضرائب المصرية", note:"المادة 53 لم تُعدَّل بتعديل 28 يوليو 2026 (القانون 150 لسنة 2026)."} },

{ id:"assessment-limit",
  ar:{t:"مدة حق المصلحة في التقدير أو التعديل — 5 سنوات",
      a:"المصلحة ماينفعش تجري تقدير أو تعديل للضريبة بعد 5 سنوات من تاريخ انتهاء المدة المحددة قانونًا لتقديم الإقرار عن الفترة الضريبية، والمدة بتبقى 6 سنوات في حالات التهرب (م 44).\n- التقادم بينقطع بأي سبب من الأسباب المنصوص عليها في القانون المدني، أو بالإخطار بربط الضريبة، أو بالتنبيه على الممول أو المكلف بأدائها، أو بالإحالة إلى لجان الطعن.\n- يعني فترة ضريبية عدّت مدتها من غير تقدير ولا إخطار ولا تنبيه ولا إحالة، حق المصلحة في التقدير عنها بيتقادم.\nملحوظة: الميعاد بيتحسب من انتهاء مدة تقديم الإقرار عن الفترة نفسها، مش من تاريخ الفترة؛ ولو في الملف إخطارات سابقة، راجع التواريخ مع مأموريتك."},
  en:{t:"Time limit on assessment or amendment: five years",
      a:"The Authority may not assess or amend tax more than five years after the end of the period the law sets for filing the return for that tax period; the period is six years in cases of evasion (Art. 44).\n- The limitation is interrupted by any ground set out in the Civil Code, or by notification of an assessment, by a notice to the taxpayer to pay, or by referral to the appeal committees.\n- So a tax period whose period has run without an assessment, notification, notice or referral is one the Authority can no longer assess.\nNote: the clock runs from the end of the filing period for that tax period, not from the period itself; if the file holds earlier notifications, check the dates with your tax office."},
  keys:["التقادم الضريبي","التقادم","تقادم","خمس سنوات","مدة التقدير","سقوط الحق في التقدير","مرور الزمن","التهرب الضريبي","بعد كام سنة","تقدير قديم","مسموح بعد كل الوقت","رجعولي على سنة"],
  keysEn:["statute of limitations","time limit for assessment","five years","assessment period","six years evasion","old assessment","how many years can the tax authority assess"],
  src:{law:"قانون الإجراءات الضريبية الموحد 206 لسنة 2020", art:"المادة 44", from:"ساري من اليوم التالي للنشر (20 أكتوبر 2020)", status:"live", verified:"2026-12-09", url:"https://www.eta.gov.eg/sites/default/files/2024-03/law_no.206-2020.pdf", urlLabel:"نص القانون 206 لسنة 2020 — مصلحة الضرائب المصرية", note:"المادة 44 لم تُعدَّل بتعديل 28 يوليو 2026 (القانون 150 لسنة 2026)."} },

{ id:"no-dues",
  ar:{t:"شهادة براءة الذمة — 40 يومًا",
      a:"ليك حق تطلب من المصلحة شهادة تفيد براءة ذمتك من الضريبة والمبالغ الأخرى، والمصلحة ملزمة تصدرها خلال 40 يومًا من تاريخ الطلب، بعد التحقق من عدم وجود مستحقات ضريبية عليك (م 50).\n- المقاصة بتقع بقوة القانون بين اللي مستحق ليك عند المصلحة واللي مستحق عليك بموجب أي قانون ضريبي تطبقه المصلحة أو أي مصلحة إدارية تابعة لوزارة المالية.\n- وحدات الجهاز الإداري للدولة ووحدات الإدارة المحلية والهيئات العامة وشركات القطاع العام وقطاع الأعمال العام ماينفعش تصرف لك مستحقات مالية إلا بعد التحقق من براءة ذمتك من الضريبة واجبة الأداء والمبالغ الأخرى.\n- يعني لو عليك مستحقات، الشهادة مش بتطلع إلا بعد سدادها أو بعد المقاصة؛ هي إثبات إن مفيش عليك، مش بديل عن السداد."},
  en:{t:"Certificate of no outstanding tax: 40 days",
      a:"You may ask the Authority for a certificate that you owe no tax or other amounts, and it must issue the certificate within 40 days of the request, after checking that nothing is outstanding (Art. 50).\n- Set-off applies by force of law between what the Authority owes you and what you owe under any tax law the Authority applies or any administrative body under the Ministry of Finance.\n- Government units, local administration units, public bodies, public-sector companies and public-business-sector companies may not pay you any money before checking that you owe no tax or other amounts.\n- So where something is outstanding, the certificate is not issued until it is paid or set off; it is proof that nothing is due, not a way around paying."},
  keys:["براءة ذمة","شهادة براءة الذمة","براءه ذمه","مستحقات ضريبية","مقاصة","شهادة عدم وجود مستحقات","مخالصة","ورقة من الضرايب","ورقة من مصلحة الضرائب"],
  keysEn:["certificate of no dues","tax clearance","clearance certificate","set-off","outstanding tax"],
  src:{law:"قانون الإجراءات الضريبية الموحد 206 لسنة 2020", art:"المادة 50", from:"ساري من اليوم التالي للنشر (20 أكتوبر 2020)", status:"live", verified:"2026-12-09", url:"https://www.eta.gov.eg/sites/default/files/2024-03/law_no.206-2020.pdf", urlLabel:"نص القانون 206 لسنة 2020 — مصلحة الضرائب المصرية", note:"المادة 50 لم تُعدَّل بتعديل 28 يوليو 2026 (القانون 150 لسنة 2026)."} },
{ id:"dispute-settlement",
  ar:{t:"إنهاء المنازعات الضريبية: المهلة مفتوحة لحد 31 ديسمبر 2026",
      a:"لو عندك نزاع مع الضرايب — قدام المحاكم على اختلاف درجاتها أو لجان الطعن أو لجان التوفيق أو لجان التظلمات — ينفع تنهيه بالاتفاق بدل ما يفضل في التقاضي، والمهلة مفتوحة لحد 31 ديسمبر 2026.\n- القانون 152 لسنة 2026 جدّد العمل بالقانون 79 لسنة 2016 (إنهاء المنازعات الضريبية) لحد 31 ديسمبر 2026، واللجان المشكّلة بموجبه مستمرة: بتنظر الطلبات اللي ما اتفصلتش، وبتستقبل طلبات جديدة لحد التاريخ ده.\n- الطلب بيتقدم للمصلحة على النموذج اللي بيحدده وزير المالية، وفيه موضوع النزاع ورقم الدعوى أو طلب التوفيق أو التظلم أو الطعن وأسباب الطلب، ومعاه صور المستندات المؤيدة.\n- المصلحة بتقيّد الطلب وتحيله للجنة خلال أسبوع على الأكثر، واللجنة بتقدّر جدية الطلب خلال 30 يوم على الأكثر، وبعدها بتتبلغ المحكمة أو اللجنة المختصة.\n- الإخطار بيوقف الدعوى أو الطعن بقوة القانون 3 شهور من اليوم التالي لانقضاء مدة الخمسة أيام، وبيتجدد تلقائيًا 3 شهور تانية إلا لو المصلحة أخطرت إن ما تمّش إنهاء المنازعة.\n- اللجنة بتطلع توصية، وبتتعرض عليك خلال 5 أيام؛ لو قبلتها كتابة خلال 5 أيام بتتثبت في محضر بيتعرض على وزير المالية أو من يفوضه، ولو اعتمده بيبقى له قوة السند التنفيذي وتعتبر المنازعة منتهية بقوة القانون. لو رفضت أو ما ردّتش، الدعوى بترجع للتداول.\n- النزاع لازم يكون ناشئ عن تطبيق القوانين اللي المصلحة بتطبقها: الضرائب على الدخل والقيمة المضافة وغيرها، والضريبة العقارية.\nملحوظة: ده إنهاء لنزاع قائم بالاتفاق، مش مد لميعاد الاعتراض، والنص ما بيقولش إن الغرامات بتتشال تلقائيًا — اللي بيحدد التسوية هو توصية اللجنة والقواعد اللي بيصدرها وزير المالية."},
  en:{t:"Ending a tax dispute: the window is open until 31 December 2026",
      a:"If you have a dispute with the tax authority — before courts of any degree, tax appeal committees, conciliation committees or grievance committees — it can be ended by agreement instead of going through litigation, and the window is open until 31 December 2026.\n- Law 152 of 2026 renewed Law 79 of 2016 (ending tax disputes) until 31 December 2026, and the committees formed under it continue: they hear requests not yet decided and accept new requests until that date.\n- The request goes to the Authority on the form the Minister of Finance sets, stating the subject of the dispute, the number of the case, conciliation request, grievance or appeal, and the reasons, with copies of the supporting documents.\n- The Authority registers it and refers it to the committee within a week at most; the committee decides within 30 days at most whether the request is serious, and the court or committee is then notified.\n- The notification suspends the case or appeal by operation of law for three months from the day after that five-day period ends, and is renewed automatically for a further three months unless the Authority notifies that no settlement was reached.\n- The committee issues a recommendation, put to you within five days; if you accept it in writing within the following five days it is recorded in minutes put to the Minister of Finance or his delegate, and once approved it has the force of an enforceable instrument and the dispute is ended by operation of law. If you refuse or do not reply, the case resumes.\n- The dispute must arise from applying the laws the Authority administers: income tax, VAT and the rest, and property tax.\nNote: this ends an existing dispute by agreement; it is not an extension of the objection period, and the text does not say penalties are waived automatically — the terms come from the committee's recommendation and the Minister of Finance's rules."},
  keys:["انهاء المنازعات","انهاء المنازعات الضريبية","منازعه ضريبيه","نزاع مع الضرايب","نزاع ضريبي","لجنة انهاء المنازعات","لجان الطعن","لجنة التوفيق","لجنة التظلمات","تسوية النزاع","دعوى ضريبيه","قضيه مع المصلحه","مشكله مع الضرايب","محتاج اتفق مع المصلحه","انهي الخلاف مع الضرايب","استئناف ضريبي","31 ديسمبر 2026","79 لسنة 2016","152 لسنة 2026"],
  keysEn:["end a tax dispute","tax dispute","ending tax disputes","dispute committee","settle with the tax authority","appeal committee","conciliation committee","grievance committee","court case with the tax office","law 79 of 2016","law 152 of 2026","31 december 2026"],
  src:{law:"قانون 152 لسنة 2026 بتجديد العمل بقانون 79 لسنة 2016 في شأن إنهاء المنازعات الضريبية", art:"المادة الأولى (ومعها إجراءات القانون 79 لسنة 2016: المواد 2–5)", from:"من 29 يوليو 2026 (اليوم التالي للنشر في الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)، والطلبات مفتوحة حتى 31 ديسمبر 2026", status:"live", verified:"2026-12-10", url:"https://eta.gov.eg/sites/default/files/2026-08/law.no_.152.of_.2026.pdf", urlLabel:"نص القانون 152 لسنة 2026 (الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)", note:"إجراءات الطلب واللجان والوقف من القانون 79 لسنة 2016 كما عدله القانونان 15 و174 لسنة 2018. المصلحة أعلنت التجديد حتى 31 ديسمبر 2026 في بيانها المنشور في 24 يونيو 2026."} },

{ id:"listed-shares",
  ar:{t:"بيع الأسهم المقيدة في البورصة: الأرباح الرأسمالية والتجاوز عن الفترات السابقة",
      a:"من 29 يوليو 2026 (القانون 151 لسنة 2026) الأرباح الرأسمالية من التصرف في الأوراق المالية المقيدة في بورصة الأوراق المالية المصرية معفاة من الضريبة على الدخل (المادة 50 بند 7 بعد إضافته).\n- الإعفاء بيغطي الأرباح الرأسمالية من التصرف في الأوراق المالية المقيدة، ومعاها عوائد السندات غير الحكومية المقيدة في جداول البورصات المصرية.\n- الخسائر الناجمة عن التصرف ده مش مسموح بخصمها من الأرباح ولا بترحيلها لسنين تانية (المادة 31 بند 7).\n- الاستثناء: لو التصرف في أوراق مالية مقيدة ترتب عليه شطب قيد أسهم الشركة من البورصة، الأرباح دي مش داخلة في الإعفاء.\n- اللي فات: القانون نفسه تجاوز عن الضريبة على الأرباح الرأسمالية المستحقة على التصرف في الأسهم المقيدة خلال الفترة من 16 يونيو 2023 لحد 29 يوليو 2026 (المادة 5) — يعني اللي ما اتسددش عن الفترة دي اتجاوز عنه.\nملحوظة: الكلام ده عن الأوراق المالية المقيدة في البورصة بس. التصرف في حصص أو أسهم شركة غير مقيدة ليه حكم تاني ومش داخل في المدخل ده، والدمغة على تنفيذ عملية التداول نفسها حاجة منفصلة (مدخل دمغة البورصة)."},
  en:{t:"Selling shares listed on the exchange: capital gains and the waiver for earlier years",
      a:"From 29 July 2026 (Law 151 of 2026) capital gains from disposing of securities listed on the Egyptian Exchange are exempt from income tax (Article 50, item 7, as added).\n- The exemption covers capital gains on disposing of listed securities, together with the returns on non-government bonds listed on the Egyptian exchanges.\n- Losses from that disposal may not be deducted from the gains or carried forward to later years (Article 31, item 7).\n- The exception: where disposing of listed securities results in the company's shares being struck from the exchange, those gains fall outside the exemption.\n- Earlier years: the same law waived the capital gains tax due on disposing of listed shares between 16 June 2023 and 29 July 2026 (Article 5), so anything unpaid for that period is waived.\nNote: this is about securities listed on the exchange only. Disposing of shares or stakes in an unlisted company follows a different rule and is not covered by this entry, and the stamp duty on executing the trade itself is separate (see the exchange stamp duty entry)."},
  keys:["بعت اسهم","بيع اسهم","بيع الاسهم","الاسهم المقيدة","اسهم مقيدة","ارباح راسماليه","الارباح الراسماليه","كسبت من الاسهم","مكسب من البورصة","خسارة في البورصة","بخسر في البورصة","الخسارة مش بتتخصم","مش بخصم الخساره","التصرف في الاسهم","متاجرة في الاسهم","استثمار في البورصة","شطب القيد","اوراق ماليه مقيدة","سندات مقيدة","بعت اسهمي في البورصة"],
  keysEn:["sold shares","selling shares","capital gains on shares","capital gains","profit from shares","loss on shares","lost money on the exchange","deduct the loss","cannot deduct losses","listed shares","securities listed on the exchange","trading shares","share sale","stock market profit","delisting"],
  src:{law:"قانون 151 لسنة 2026 بتعديل قانون الضريبة على الدخل 91 لسنة 2005 — المادتان 2 و5", art:"المادة 2 (المادة 50 بند 7 والمادة 31 بند 7 من قانون 91 لسنة 2005) والمادة 5", from:"من 29 يوليو 2026 (اليوم التالي للنشر في الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)", status:"live", verified:"2026-12-10", url:"https://eta.gov.eg/sites/default/files/2026-08/law.no_.151.of_.2026.pdf", urlLabel:"نص القانون 151 لسنة 2026 (الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)", note:"المادة 5 بتتجاوز عن الضريبة على الأرباح الرأسمالية المستحقة على التصرف في الأسهم المقيدة من 16 يونيو 2023 لحد تاريخ العمل بالقانون."} },

{ id:"egx-stamp",
  ar:{t:"دمغة تداولات البورصة (قانون 153 لسنة 2026)",
      a:"من 29 يوليو 2026 بقى في ضريبة دمغة على إجمالي عمليات بيع الأوراق المالية المقيدة في بورصة الأوراق المالية المصرية، بدون خصم أي تكاليف، ومستثنى منها وثائق صناديق الاستثمار المقيدة بالبورصة (المادة 83 مكررًا من قانون الدمغة 111 لسنة 1980 بعد استبدالها بالقانون 153 لسنة 2026).\n- بيتحملها البائع والمشتري مع بعض: 0.5 في الألف على المشتري و0.5 في الألف على البائع، ولو العملية شراء وبيع في نفس اليوم بتبقى 0.25 في الألف على كل واحد منهم.\n- مش بتسري على العمليات اللي بتعملها الشركات المرخص لها بمزاولة نشاط صانع السوق المعتمد طبقًا لقانون سوق رأس المال 95 لسنة 1992.\n- الجهة المسؤولة عن تسوية عمليات البيع بتحجز الضريبة وتوردها لمأمورية الضرائب المختصة خلال 5 أيام من بداية الشهر التالي للشهر اللي تمت فيه العملية، على النموذج المعد لده، وبتكون مسؤولة بالتضامن مع البائع والمشتري عن أداء الضريبة ومقابل التأخير.\n- القانون ألغى المادة 5 من القانون 199 لسنة 2020.\nملحوظة: دي الدمغة على تنفيذ عملية التداول نفسها، وحكمها منفصل عن الضريبة على الأرباح الرأسمالية (مدخل بيع الأسهم المقيدة)."},
  en:{t:"Stamp duty on exchange trades (Law 153 of 2026)",
      a:"From 29 July 2026 a stamp duty applies to the total sale transactions of securities listed on the Egyptian Exchange, with no deduction of any costs, excluding documents of investment funds listed on the exchange (Article 83 bis of Stamp Duty Law 111 of 1980 as replaced by Law 153 of 2026).\n- Seller and buyer bear it together: 0.5 per mille on the buyer and 0.5 per mille on the seller, or 0.25 per mille each where the purchase and sale happen on the same day.\n- It does not apply to transactions carried out by companies licensed as approved market makers under Capital Market Law 95 of 1992.\n- The entity responsible for settling the sale withholds the duty and remits it to the competent tax office within five days from the start of the month following the month of the transaction, on the prescribed form, and is jointly liable with seller and buyer for the duty and any delay compensation.\n- The law repealed Article 5 of Law 199 of 2020.\nNote: this is the duty on executing the trade itself, separate from the tax on capital gains (see the listed-shares entry)."},
  keys:["دمغة","دمغة البورصة","ضريبة على التداول","تداول الاسهم","شراء وبيع في نفس اليوم","نفس اليوم","صانع السوق","عمليات البورصة","تسوية العمليات","ضريبة التداول","نصف في الالف","0.5 في الالف","0.25 في الالف","دمغة على بيع الاسهم","ضريبة على عمليات البيع"],
  keysEn:["stamp duty on shares","exchange stamp duty","stamp duty","trading levy","market maker","same day trade","securities transactions","0.5 per mille","stamp on the trade","stock exchange duty"],
  src:{law:"قانون ضريبة الدمغة 111 لسنة 1980 — المادة 83 مكررًا كما استُبدلت بالقانون 153 لسنة 2026", art:"المادة 83 مكررًا (والمادة الثانية من القانون 153 لسنة 2026)", from:"من 29 يوليو 2026 (اليوم التالي للنشر في الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)", status:"live", verified:"2026-12-10", url:"https://eta.gov.eg/sites/default/files/2026-08/law.no_.153.of_.2026.pdf", urlLabel:"نص القانون 153 لسنة 2026 (الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)", note:"المادة الثانية من القانون 153 لسنة 2026 ألغت المادة 5 من القانون 199 لسنة 2020."} },

{ id:"listing-incentive",
  ar:{t:"حافز 15% للشركات اللي بتطرح أسهمها في البورصة",
      a:"الشركات اللي بتطرح أسهمها في البورصة المصرية بناءً على نشرة معتمدة من الهيئة العامة للرقابة المالية ليها حافز استثماري 15% خصمًا من الضريبة المستحقة بالإقرار الضريبي على الدخل، لمدة 3 سنين من تاريخ الطرح (المادة الثالثة من القانون 151 لسنة 2026).\n- الشرط الأول: القيمة السوقية لأسهم الشركة عند الطرح، بناءً على قيمة عادلة، ما تقلش عن 50 مليار جنيه.\n- الشرط الثاني: نسبة الأسهم المطروحة ما تقلش عن 20% من أسهم الشركة، أو طرح أسهم قيمتها ما تقلش عن 10 مليار جنيه.\n- الحافز بيتمنح مرة واحدة بس طول عمر الشركة، واللائحة التنفيذية بتحدد إجراءات المراجعة والتحقق وقواعد إيقاف الحافز أو استرداد اللي اتمنح لو أي شرط من الشرطين اختل.\n- ما ينفعش الجمع بينه وبين أي حافز ضريبي تاني منصوص عليه في أي قانون آخر.\n- يجوز مد مدة الحافز لمدة مماثلة بقرار من وزير المالية، بالتنسيق مع الهيئة العامة للرقابة المالية.\nملحوظة: ده حافز للشركات اللي بتتطرح في البورصة، مش حافز للمشروعات الصغيرة؛ حوافز قانون الاستثمار 72 لسنة 2017 ليها مدخل تاني."},
  en:{t:"15% incentive for companies listing on the exchange",
      a:"Companies that offer their shares on the Egyptian Exchange on the basis of a prospectus approved by the Financial Regulatory Authority get an investment incentive of 15% deducted from the income tax due in the tax return, for three years from the listing date (Article 3 of Law 151 of 2026).\n- First condition: the market value of the company's shares at listing, on a fair value basis, is not less than EGP 50 billion.\n- Second condition: the shares offered are at least 20% of the company's shares, or the shares offered are worth at least EGP 10 billion.\n- The incentive is granted once only in the company's lifetime, and the executive regulations set the review and verification procedures and the rules for stopping the incentive or recovering what was granted if either condition fails.\n- It may not be combined with any other tax incentive in any other law.\n- The period may be extended for a similar term by decision of the Minister of Finance, in coordination with the Financial Regulatory Authority.\nNote: this is an incentive for companies listing on the exchange, not for small businesses; the incentives under Investment Law 72 of 2017 have their own entry."},
  keys:["طرح اسهم في البورصة","الطرح في البورصة","قيد الشركة في البورصة","ادراج في البورصة","حافز الطرح","حافز 15%","نشرة معتمدة","الرقابة المالية","الاكتتاب","القيمة السوقية للاسهم","حافز استثماري للشركات","شركة عايزة تدخل البورصة","تطرح اسهمها","خصم 15 في المية من الضريبة"],
  keysEn:["listing on the exchange","listing shares","ipo","ipo incentive","15 percent incentive","capital market authority prospectus","fair value 50 billion","going public","list the company"],
  src:{law:"قانون 151 لسنة 2026 بتعديل قانون الضريبة على الدخل 91 لسنة 2005 — المادة الثالثة", art:"المادة الثالثة", from:"من 29 يوليو 2026 (اليوم التالي للنشر في الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)", status:"live", verified:"2026-12-10", url:"https://eta.gov.eg/sites/default/files/2026-08/law.no_.151.of_.2026.pdf", urlLabel:"نص القانون 151 لسنة 2026 (الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)", note:"الحافز مرة واحدة طول عمر الشركة، وما ينفعش الجمع بينه وبين أي حافز تاني، ويجوز مده بقرار من وزير المالية."} }
];
/* ---------- 1.8.0: the rest of the track's own source list ---------- */
KB.push(
{ id:"dev-resources-fee",
  ar:{t:"رسم تنمية الموارد المالية للدولة: رسم المغادرة ورسم الأسمنت (قانون 148 لسنة 2026)",
      a:"القانون 148 لسنة 2026 استبدل نص البندين (5) و(19) من المادة الأولى من القانون 147 لسنة 1984 بفرض رسم تنمية الموارد المالية للدولة:\n- بند (5) عند مغادرة أراضي الجمهورية: 100 جنيه عند مغادرة أراضي الجمهورية، ويُستثنى من ذلك سائقو سيارات نقل الركاب والبضائع العمومية المصريون والأجانب والعاملون على خطوط أو شاحنات تعتاد عبور حدود جمهورية مصر العربية.\n- بند (19) منتج الأسمنت بكافة أنواعه: 35 جنيهًا عن كل طن أسمنت يتم إنتاجه، وتلتزم المصانع بتوريد قيمة الرسم المستحق إلى مصلحة الضرائب المصرية عما تنتجه من أسمنت.\n- ساري من 29 يوليو 2026 (اليوم التالي للنشر في الجريدة الرسمية عدد 30 مكرر أ بتاريخ 28 يوليو 2026).\nملاحظة: الرسم على المغادرة يُحصَّل عند المنافذ، والرسم على الأسمنت التزام على المصنع لا على المشتري."},
  en:{t:"State resources development fee: departure fee and cement fee (Law 148 of 2026)",
      a:"Law 148 of 2026 replaced items (5) and (19) of Article 1 of Law 147 of 1984 imposing the state resources development fee:\n- Item (5), on leaving Egypt: EGP 100 on leaving the territory of the Republic, excluding drivers of public passenger and freight vehicles, Egyptians and foreigners, and those working on lines or trucks that regularly cross Egypt's borders.\n- Item (19), cement: EGP 35 for every tonne of cement produced, and factories must remit the duty due to the Egyptian Tax Authority on what they produce.\n- In force from 29 July 2026 (the day after publication in the Official Gazette, issue 30 bis (a) of 28 July 2026).\nNote: the departure fee is collected at the ports, and the cement fee is an obligation on the factory, not on the buyer."},
  keys:["رسم المغادرة","رسم تنمية الموارد المالية","رسم الاسمنت","100 جنيه مغادرة","35 جنيه طن الاسمنت","رسم السفر","مغادرة البلاد","رسم تنمية موارد الدولة","القانون 148 لسنة 2026","رسم على الاسمنت"],
  keysEn:["departure fee","airport departure tax","state resources development fee","cement levy","law 148 of 2026","leaving the country fee"],
  src:{law:"قانون 148 لسنة 2026 بتعديل بعض أحكام القانون 147 لسنة 1984 بفرض رسم تنمية الموارد المالية للدولة", art:"المادة الأولى (البندان 5 و19 من المادة الأولى من القانون 147 لسنة 1984)، والمادة الثانية (النفاذ)", from:"من 29 يوليو 2026 (اليوم التالي للنشر في الجريدة الرسمية عدد 30 مكرر أ — 28 يوليو 2026)", status:"live", verified:"2026-12-18", url:"https://eta.gov.eg/sites/default/files/2026-08/law.no_.148.of_.2026.pdf", urlLabel:"نص القانون 148 لسنة 2026 (الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)", note:"النص منقول من نسخة المصلحة للجريدة الرسمية: 100 جنيه عند المغادرة مع استثناء سائقي النقل والعاملين على الخطوط العابرة، و35 جنيهًا عن كل طن أسمنت منتج."} },

{ id:"state-profit-transfer",
  short:"نسبة من أرباح الشركات المملوكة للدولة للخزانة", ar:{t:"قانون 154 لسنة 2026: أيلولة أرباح الشركات المملوكة للدولة إلى الخزانة",
      a:"القانون 154 لسنة 2026 ألزم الشركات التي يكون رأسمالها مملوكًا بالكامل للدولة أو للأشخاص الاعتبارية العامة بتجنيد نسبة من أرباحها الصافية لصالح الخزانة العامة:\n- الشركات المملوكة بالكامل: تجنّب نسبة 5% من الأرباح الصافية القابلة للتوزيع، بعد تغطية الخسائر المرحلة وقبل تجنيب أي احتياطات، وتُعد هذه النسبة إيرادات ضريبية وتؤول حصيلتها خلال أربعة أشهر من تاريخ إقفال السنة المالية إلى الخزانة العامة لدعم مواردها.\n- الشركات التي تساهم فيها الدولة أو الأشخاص الاعتبارية العامة بنسبة تجاوز 50% من رأسمالها: تلتزم مجالس إدارتها بتحصيل نسبة تعادل 4% من الأرباح الصافية القابلة للتوزيع بعد اعتماد القوائم المالية من الجمعية العمومية، وبما لا يجاوز حصة الدولة في هذه الأرباح، وتُخصم النسبة كاملة من نصيب الدولة، وتؤول حصيلتها إلى الخزانة العامة خلال أربعة أشهر من إقفال السنة المالية.\n- ويجوز لضرورات اجتماعية أو اقتصادية يقتضيها الصالح العام استثناء بعض الشركات لفترة مؤقتة بقرار من مجلس الوزراء بناءً على عرض وزير المالية.\n- ساري من 29 يوليو 2026.\nملاحظة: هذا التزام على الشركات المملوكة للدولة، وليس تيسيرًا للممولين؛ ووجوده في قاعدة المعرفة لأن دليل المسار يعدّه داخل النطاق فيما يخص المصلحة."},
  en:{t:"Transfer of a share of state-owned companies' profits to the Treasury (Law 154 of 2026)",
      a:"Law 154 of 2026 requires companies whose capital is wholly owned by the state or by public juridical persons to set aside a share of their net profits for the public Treasury:\n- Wholly owned companies: 5% of net distributable profits, after covering carried losses and before any reserves; that share is tax revenue and reaches the Treasury within four months of the financial year end.\n- Companies in which the state or public bodies hold more than 50%: their boards must collect an amount equal to 4% of net distributable profits after the general assembly approves the financial statements, capped at the state's share of those profits; it is deducted in full from the state's share and reaches the Treasury within four months of the year end.\n- The Cabinet may exempt companies temporarily for social or economic reasons on the Minister of Finance's proposal.\n- In force from 29 July 2026.\nNote: this is an obligation on state-owned companies, not a facilitation for taxpayers; it is here because the track brief puts it inside the scope."},
  keys:["مملوكة للدولة","بتورد","الخزانة العامة للدولة","شركة مملوكة للدولة","أرباح شركات الدولة","بتورد نسبة من أرباحها للخزانة","أيلولة نسبة من أرباح الشركات المملوكة للدولة","أرباح الشركات المملوكة للدولة","أيلولة الأرباح إلى الخزانة العامة","ارباح الشركات المملوكة للدولة","الخزانة العامة","نسبة 5%","نسبة 4%","قانون 154 لسنة 2026","شركات الدولة","أيلولة الأرباح","الاحتياطات","ارباح قابلة للتوزيع"],
  keysEn:["state owned companies profits","law 154 of 2026","5 percent to treasury","4 percent profits","public treasury share","public juridical persons"],
  src:{law:"قانون 154 لسنة 2026 بشأن أيلولة نسبة من الأرباح الصافية للشركات المملوكة للدولة أو للأشخاص الاعتبارية العامة إلى الخزانة العامة للدولة", art:"المادة الأولى (الفقرات الثلاث) والمادة الثانية (النفاذ)", from:"من 29 يوليو 2026 (اليوم التالي للنشر في الجريدة الرسمية عدد 30 مكرر أ — 28 يوليو 2026)", status:"live", verified:"2026-12-18", url:"https://eta.gov.eg/sites/default/files/2026-08/law.no_.154.of_.2026.pdf", urlLabel:"نص القانون 154 لسنة 2026 (الجريدة الرسمية 30 مكرر أ — 28 يوليو 2026)", note:"النص منقول من نسخة المصلحة: 5% للمملوكة بالكامل و4% لما تزيد فيه مساهمة الدولة على 50%، مع إيرادها إلى الخزانة خلال أربعة أشهر من إقفال السنة المالية."} },

{ id:"solidarity-contribution",
  ar:{t:"المساهمة التكافلية للتأمين الصحي: تحصيلها وتكلفتها الواجبة الخصم (قانون 155 لسنة 2026)",
      a:"القانون 155 لسنة 2026 عدّل المادة 42 من قانون نظام التأمين الصحي الشامل 2 لسنة 2018، وأضاف فقرتين ثانية وثالثة:\n- المساهمة التكافلية المنصوص عليها بالبند تاسعًا من المادة 40 من القانون تصبح إيرادًا ضريبيًا، وتتولى مصلحة الضرائب المصرية مسؤولية فحصها وربطها وتحصيل قيمتها من المخاطبين بها، في موعد غايته نهاية الأجل المحدد لتقديم الإقرار الضريبي للضريبة على الدخل.\n- وتؤول حصيلتها إلى الخزانة العامة للدولة، على أن تلتزم الخزانة بتخصيص قيمة ما يعادل حصيلتها وتوريدها تلقائيًا إلى هيئة التأمين الصحي لدعم مواردها دون أي استقطاعات.\n- والمادة الثانية حذفت من البند تاسعًا عبارة أن المساهمة لا تُعد من التكاليف واجبة الخصم وأنها تُحصَّل وفقًا للضوابط والإجراءات التي تحددها اللائحة؛ أي أنها صارت تكلفة واجبة الخصم في تطبيق قانون الضريبة على الدخل.\n- ويصدر وزير المالية بالاتفاق مع الهيئة العامة للتأمين الصحي الشامل القرارات اللازمة لتنفيذ القانون خلال 60 يومًا من تاريخ العمل به.\n- ساري من 3 أغسطس 2026 (اليوم التالي للنشر في الجريدة الرسمية عدد 31 مكرر أ بتاريخ 2 أغسطس 2026).\nملاحظة: مقدار المساهمة نفسه (٢,٥ في الألف من جملة الإيرادات السنوية للمنشآت الفردية والشركات) لم يتغير بهذا القانون؛ تغيّر جهة التحصيل وخصمها من الوعاء."},
  en:{t:"Health insurance solidarity contribution: who collects it, and its deductibility (Law 155 of 2026)",
      a:"Law 155 of 2026 amended Article 42 of the Comprehensive Health Insurance Law 2 of 2018, adding second and third paragraphs:\n- The solidarity contribution under Article 40, item 9 becomes tax revenue; the Egyptian Tax Authority examines, assesses and collects it from those liable, by the deadline for filing the income tax return.\n- Its proceeds go to the public Treasury, which must allocate and transfer an equivalent amount automatically to the Health Insurance Authority, with no deductions.\n- Article 2 deleted the sentence in item 9 saying the contribution is not a deductible cost and is collected under the executive regulations' rules; it is now a deductible cost for income tax.\n- The Minister of Finance, in agreement with the Health Insurance Authority, issues the implementing decisions within 60 days.\n- In force from 3 August 2026 (day after publication, Official Gazette issue 31 bis (a) of 2 August 2026).\nNote: the amount itself (2.5 per thousand of the annual revenue of sole establishments and companies) did not change here; what changed is who collects it and its deductibility."},
  keys:["المساهمة التكافلية","التأمين الصحي الشامل","المادة 42","البند تاسعا","تحصيل المساهمة","2.5 في الألف","تكلفة واجبة الخصم","قانون 155 لسنة 2026","هيئة التأمين الصحي"],
  keysEn:["solidarity contribution","health insurance contribution","law 155 of 2026","2.5 per thousand","deductible cost","universal health insurance"],
  src:{law:"قانون 155 لسنة 2026 بتعديل بعض أحكام قانون نظام التأمين الصحي الشامل 2 لسنة 2018", art:"المادة الأولى (المادة 42 فقرتان ثانية وثالثة)، والمادة الثانية (الحذف)، والمواد الثالثة والرابعة", from:"من 3 أغسطس 2026 (اليوم التالي للنشر في الجريدة الرسمية عدد 31 مكرر أ — 2 أغسطس 2026)", status:"live", verified:"2026-12-18", url:"https://lawhub.info/eg/wp-content/uploads/2026/08/lawhub.info-eg-law-155-2026.pdf", urlLabel:"نص القانون 155 لسنة 2026 — صورة الجريدة الرسمية عدد 31 مكرر أ (2 أغسطس 2026)", note:"صفحة قوانين المصلحة لا تنشر هذا القانون؛ النص مقروء من صورة الجريدة الرسمية، ومقدار المساهمة نفسه في البند تاسعًا من المادة 40 من القانون 2 لسنة 2018 ولم يتغير بهذا القانون."} }
);
KB.push(
{ id:"delay-cap",
  ar:{t:"قانون 7 لسنة 2025: سقف مقابل التأخير، الضريبة الإضافية، التصالح في الجرائم الضريبية",
      a:"القانون 7 لسنة 2025 أضاف إلى قانون الإجراءات الضريبية الموحد 206 لسنة 2020 مواد جديدة:\n- مادة 45 مكررًا: في تطبيق أحكام القوانين الضريبية لا يجوز أن يتجاوز مقابل التأخير أو الضريبة الإضافية نسبة 100% من أصل الضريبة المستحق عليها مقابل التأخير أو الضريبة الإضافية. أي أن مقابل التأخير لا يزيد على أصل الضريبة.\n- مادة 75 مكررًا: يجوز للوزير أو من يفوضه التصالح في الجرائم المنصوص عليها في هذا القانون أو القانون الضريبي التي ليس محلها مستحقات ضريبية، مقابل تعويض لا يقل عن نصف الحد الأدنى للغرامة ولا يجاوز ضعفه، وذلك قبل رفع الدعوى الجنائية. وإذا رُفعت الدعوى كان التعويض بين الحد الأدنى وثلاثة أمثاله قبل صدور حكم في الموضوع، وبعد الحكم البات بين أربعة أمثاله والحد الأقصى للغرامة.\n- مادة 75 مكررًا (1): للوزير أو من يفوضه التصالح في الجريمة المنصوص عليها في المادة 135 من قانون الضريبة على الدخل 91 لسنة 2005 مقابل: تعويض 12.5% من المبالغ التي لم تُستقطع أو تُخصم أو تُحصّل، أو تعويض 12.5% من المبالغ التي استُقطعت أو خُصمت أو حُصّلت ولم تُورد، بالإضافة إلى أصل هذه المبالغ ومقابل التأخير.\n- ساري من 13 فبراير 2025 (اليوم التالي للنشر في الجريدة الرسمية عدد 6 مكرر و بتاريخ 12 فبراير 2025).\nملاحظة: السقف يسري على مقابل التأخير والضريبة الإضافية لا على أصل الضريبة، والتصالح إجراء تقديري من الوزير لا حق تلقائي."},
  en:{t:"Cap on delay compensation and additional tax, and settling tax offences (Law 7 of 2025)",
      a:"Law 7 of 2025 added new articles to the Unified Tax Procedures Law 206 of 2020:\n- Article 45 bis: delay compensation or additional tax may not exceed 100% of the principal tax it is charged on.\n- Article 75 bis: the Minister or his delegate may settle offences under this law or the tax laws that carry no tax dues, against compensation between half the minimum fine and twice it, before a criminal case is filed; after filing, between the minimum and three times it before judgment on the merits, and after a final judgment between four times it and the maximum fine.\n- Article 75 bis (1): settlement of the offence under Article 135 of Income Tax Law 91 of 2005 against 12.5% of amounts not withheld, deducted or collected, or 12.5% of amounts withheld or collected but not remitted, plus the principal and delay compensation.\n- In force from 13 February 2025 (day after publication, Official Gazette issue 6 bis (w) of 12 February 2025).\nNote: the cap applies to delay compensation and additional tax, not to the principal; settlement is a discretionary decision of the Minister, not an automatic right."},
  keys:["اكتر من الضريبة","اكتر من اصل الضريبة","مقابل التأخير اكتر","سقف","التصالح","غرامة","سقف مقابل التأخير والضريبة الإضافية","التصالح في الجرائم الضريبية","مقابل التأخير","الضريبة الإضافية","سقف مقابل التأخير","100% من اصل الضريبة","التصالح","الغرامة","الدعوى الجنائية","المادة 45 مكرر","قانون 7 لسنة 2025","تصالح في جريمة ضريبية"],
  keysEn:["delay compensation cap","additional tax cap","law 7 of 2025","settling a tax offence","fine settlement","article 45 bis","penalty cap"],
  src:{law:"قانون 7 لسنة 2025 بتعديل بعض أحكام قانون الإجراءات الضريبية الموحد 206 لسنة 2020", art:"المواد 45 مكررًا و75 مكررًا و75 مكررًا (1) المضافة، والمادة الثانية (النفاذ)", from:"من 13 فبراير 2025 (اليوم التالي للنشر في الجريدة الرسمية عدد 6 مكرر و — 12 فبراير 2025)", status:"live", verified:"2026-12-18", url:"https://eta.gov.eg/sites/default/files/2025-02/law_no.7.of_.2025.pdf", urlLabel:"نص القانون 7 لسنة 2025 (مصلحة الضرائب)", note:"النص منقول من نسخة المصلحة: السقف 100% من أصل الضريبة، وحدود التصالح نصف الحد الأدنى إلى ضعفه قبل الدعوى."} },

{ id:"simplified-procedures",
  ar:{t:"إجراءات النظام المبسط: النماذج والسجلات والدفاتر (قرار وزير المالية 420 لسنة 2025)",
      a:"قرار وزير المالية 420 لسنة 2025 نظّم آليات التعامل لمن يطلب الاستفادة من النظام المبسط بالقانون 6 لسنة 2025:\n- المادة الأولى: تقديم طلب الاستفادة إلكترونيًا من خلال النموذج (1/10 طلبات) على الموقع الإلكتروني للمصلحة، وطلب العدول عن النظام بعد خمس سنوات على الأقل من تاريخ الانضمام من خلال النموذج (1/11 طلبات).\n- المادة الثانية: الإقرار السنوي لضريبة الدخل عن النشاط التجاري أو الصناعي أو المهني على النموذج رقم (20 إقرارات).\n- المادة الثالثة: السجلات والدفاتر والمستندات المبسطة التي يلتزم بها المشروع: السجلات — سجل الأصول الثابتة وسجل مخزون الخامات؛ الدفاتر — دفتر يومية المبيعات ودفتر يومية المشتريات ودفتر ملخص الضريبة؛ المستندات — الفاتورة الإلكترونية أو الإيصال الإلكتروني بحسب الأحوال. ويجوز إمساكها في الصورة الإلكترونية أو الورقية.\n- ساري من اليوم التالي للنشر في الوقائع المصرية عدد 237 تابع د بتاريخ 23 أكتوبر 2025.\nملاحظة: هذه هي الحد الأدنى من الدفاتر، والاستفادة تبدأ من اليوم التالي لتقديم طلب الانضمام."},
  en:{t:"Simplified regime procedures: forms, records and books (MoF Decision 420 of 2025)",
      a:"Minister of Finance Decision 420 of 2025 sets how a business applies for the Law 6 of 2025 simplified regime:\n- Article 1: the application is filed electronically on form 1/10 on the Authority's website, and an application to opt out after at least five years on form 1/11.\n- Article 2: the annual income tax return on form 20.\n- Article 3: the minimum records, books and documents: a fixed-asset register and a raw-material inventory register; a sales journal, a purchases journal and a tax-summary book; and e-invoices or e-receipts as the case may be. They may be kept electronically or on paper.\n- In force from the day after publication in the Official Gazette (Al-Waqa'i' al-Misriyya) issue 237, appendix D, of 23 October 2025.\nNote: this is the minimum, and the benefit starts the day after the application is filed."},
  keys:["أقدم طلب النظام المبسط على أي نموذج","الدفاتر المطلوبة في النظام المبسط","السجلات المطلوبة","نموذج 1/10","نموذج 1/11","النظام المبسط إجراءات","دفاتر مبسطة","سجل الأصول الثابتة","دفتر يومية المبيعات","قرار 420 لسنة 2025","نموذج 20 اقرارات","طلب الاستفادة من النظام المبسط","العدول عن النظام المبسط"],
  keysEn:["form 1/10","form 1/11","simplified regime procedures","simplified books","decision 420 of 2025","form 20 return","opt out simplified"],
  src:{law:"قرار وزير المالية 420 لسنة 2025 بشأن إجراءات تطبيق النظام الضريبي المبسط", art:"المواد الأولى والثانية والثالثة", from:"من اليوم التالي للنشر في الوقائع المصرية عدد 237 تابع د — 23 أكتوبر 2025", status:"live", verified:"2026-12-18", url:"https://portal.eta.gov.eg/sites/default/files/2025-12/mof.decision.no_.420.of_.2025.pdf", urlLabel:"قرار وزير المالية 420 لسنة 2025 (مصلحة الضرائب)", note:"نسخة القرار على موقع المصلحة صورة ممسوحة بلا طبقة نص، فالنص مأخوذ من بيان المصلحة المنشور 12 نوفمبر 2025 ومن نص القرار على موقع الهيئة العامة لشئون المطابع الأميرية."} }
);
KB.push(
{ id:"temp-tax-card",
  short:"البطاقة المؤقتة (8 شهور) لمشروع لسه بيأسس ومحتاج تراخيص", ar:{t:"البطاقة الضريبية المؤقتة لمدة 8 أشهر (إعلان مصلحة الضرائب)",
      a:"أعلنت مصلحة الضرائب المصرية في 2 سبتمبر 2026 إصدار بطاقات ضريبية مؤقتة لمدة ثمانية أشهر، في إطار الحزمة الثانية للتسهيلات الضريبية:\n- الغرض: مساندة المستثمرين في إنهاء الإجراءات التأسيسية لمشروعاتهم، ثم الحصول على البطاقة الضريبية لمدة خمس سنوات بمجرد توفيق الأوضاع.\n- تُمنح فقط للأنشطة التي تتطلب موافقات وتراخيص وتوفير سند حيازة ومهلة زمنية لتأسيس موقع ممارسة النشاط، مثل المصانع والأنشطة الاستراتيجية التي يكون فيها المقر الإداري منفصلًا عن موقع النشاط الفعلي.\n- الأنشطة الخدمية والتجارية النمطية التي تعتمد على مقر واحد ومستوفية لعقود الإيجار والسند القانوني للحيازة غير معنية بالبطاقة المؤقتة، وتستمر في استخراج البطاقة الدائمة (صلاحيتها خمس سنوات) فور تقديم المستندات.\n- حظر التعامل بالفواتير والإيصالات الإلكترونية لحاملي البطاقة المؤقتة، وتُغلق المنظومة الإلكترونية أمامهم إلا بعد توفيق الأوضاع والتحول إلى البطاقة الدائمة.\n- إصدار البطاقة المؤقتة يقع في نطاق تقدير المصلحة بحسب طبيعة النشاط، وجارٍ التنسيق مع مكاتب الهيئة العامة للاستثمار لتحديد قائمة الأنشطة المستحقة بدقة.\nملاحظة: الإعلان لا يحدد مدة أو مستندات مستقلة عن إجراءات البطاقة الدائمة؛ التقدير للمصلحة بحسب النشاط."},
  en:{t:"The eight-month temporary tax card (Tax Authority announcement)",
      a:"On 2 September 2026 the Egyptian Tax Authority announced temporary tax cards valid eight months, part of the second tax facilitation package:\n- Purpose: help investors finish incorporation procedures and then get the five-year card once their position is regularised.\n- Granted only to activities that need approvals, licences and proof of possession, and time to establish the actual place of business, such as factories and strategic activities whose administrative office is separate from the operating site.\n- Ordinary service and commercial activities operating from one premises with lease contracts and legal possession are not covered; they keep getting the permanent five-year card as soon as documents are filed.\n- Holders of the temporary card may not issue e-invoices or e-receipts; the electronic system is closed to them until they regularise and move to the permanent card.\n- Issuing the temporary card is at the Authority's discretion by type of activity, and it is coordinating with Investment Authority offices to fix the list.\nNote: the announcement sets no separate documents or deadline; the assessment is the Authority's, by activity."},
  keys:["مؤقتة","بطاقة مؤقتة للمشروعات تحت التأسيس","البطاقة الضريبية المؤقتة","البطاقة الضريبية المؤقتة مدتها كام","مدة البطاقة المؤقتة","البطاقة الضريبية المؤقتة لمدة 8 أشهر","بطاقة ضريبية مؤقتة لمدة ثمانية أشهر","بطاقة ضريبية مؤقتة","8 شهور","بطاقة مؤقتة","توفيق الاوضاع","سند حيازة","البطاقة الدائمة","خمس سنوات","انشطة تحت التأسيس","مصنع جديد","تأسيس شركة بطاقة ضريبية"],
  keysEn:["temporary tax card","eight months card","provisional tax card","regularise","new factory","five year tax card"],
  src:{law:"إعلان مصلحة الضرائب المصرية بشأن البطاقة الضريبية المؤقتة لمدة ثمانية أشهر", art:"بيان رئيس المصلحة المنشور على موقعها", from:"2 سبتمبر 2026", status:"live", verified:"2026-12-18", url:"https://eta.gov.eg/ar/news/btaqat-drybyt-mwqtt-lmdt-8-ashhr-lmsandt-almstthmryn-fy-srt-anha-alajraat-altasysyt-lmshrwathm", urlLabel:"بيان مصلحة الضرائب — 2 سبتمبر 2026", note:"إعلان إجرائي لا نص قانوني؛ أساسه المادة 27 مكررًا من قانون الإجراءات الضريبية الموحد المضافة بالقانون 150 لسنة 2026 (مدخل البطاقة الضريبية)."} },

{ id:"white-list",
  ar:{t:"القائمة البيضاء وكارت التميز الضريبي للممولين الملتزمين",
      a:"أعلنت مصلحة الضرائب المصرية في 28 يوليو 2026 عن «القائمة البيضاء» و«كارت التميز الضريبي» ضمن الحزمة الثانية للتسهيلات الضريبية:\n- القائمة البيضاء: تُختار لها الممولون الأكثر التزامًا وفق معايير موضوعية تعتمد على المخاطر، ويتم الاختيار آليًا دون تدخل بشري.\n- مزايا المدرجين فيها: الرد الفوري لضريبة القيمة المضافة، وشهادات تقدير وأوسمة، والأولوية في خدمات الوحدات المتخصصة مثل وحدة الرأي المسبق ووحدة دعم المستثمرين، وخط ساخن مستقل.\n- كارت التميز الضريبي يُمنح للمدرجين في القائمة بثلاث فئات: بلاتينيوم وذهبي وفضي، لتسهيل إجراءات عملهم داخل المصلحة والحصول على خدمات أسرع.\n- أُعلنت أسماء المدرجين وكُرّموا في مؤتمر «شكرًا 2»، واستُكمل تسليم الكروت للمستحقين في ديسمبر 2026.\nملاحظة: الإعلان لا ينشر معايير الاختيار بالأرقام ولا إجراء تقديم؛ الاختيار آلي من المصلحة، فمن يرى أنه مستحق يسأل مأموريته."},
  en:{t:"The white list and the tax excellence card for compliant taxpayers",
      a:"On 28 July 2026 the Egyptian Tax Authority announced the white list and the tax excellence card under the second facilitation package:\n- The white list is drawn from the most compliant taxpayers on objective, risk-based criteria, selected automatically with no human intervention.\n- Benefits: immediate VAT refunds, certificates of appreciation and medals, priority in specialised units such as the advance ruling and investor support units, and a dedicated hotline.\n- The excellence card is issued to listed taxpayers in three tiers, platinum, gold and silver, for faster service inside the Authority.\n- Names were announced and honoured at the Shukran 2 conference, and card delivery to those entitled continued through December 2026.\nNote: the announcement publishes no numeric criteria and no application route; selection is automatic, so a taxpayer who believes they qualify should ask their tax office."},
  keys:["القائمة البيضاء","كارت التميز","كارت التميز الضريبي","الممولين الملتزمين","رد فوري للقيمة المضافة","بلاتينيوم","ذهبي","فضي","شكرا 2","خط ساخن مستقل"],
  keysEn:["white list","excellence card","tax excellence card","compliant taxpayers","immediate vat refund","platinum gold silver"],
  src:{law:"إعلان مصلحة الضرائب المصرية بشأن القائمة البيضاء وكروت التميز الضريبي", art:"بيان رئيس المصلحة المنشور على موقعها", from:"28 يوليو 2026", status:"live", verified:"2026-12-18", url:"https://eta.gov.eg/ar/news/qaymt-byda-wkart-tmyz-wmwbayl-ablykyshn", urlLabel:"بيان مصلحة الضرائب — 28 يوليو 2026", note:"إعلان إجرائي؛ المزايا المذكورة هي ما أعلنته المصلحة، ولم تُنشر معايير رقمية للاختيار."} },

{ id:"sme-financing",
  ar:{t:"التمويل الميسر للمنضمين إلى النظام الضريبي المبسط (إعلان مصلحة الضرائب)",
      a:"أعلنت مصلحة الضرائب المصرية في 8 أبريل 2026 ميزة تمويلية جديدة للمنشآت والشركات المنضمين إلى النظام الضريبي المبسط التي لا يتجاوز حجم أعمالها السنوي 20 مليون جنيه:\n- الميزة تُقدَّم بالتنسيق مع جهاز تنمية المشروعات المتوسطة والصغيرة ومتناهية الصغر، دعمًا للمشروعات الصغيرة ومتناهية الصغر وتشجيعها على الانضمام إلى الاقتصاد الرسمي.\n- وفي بيانات وزارة المالية المتكررة: تمويلات ميسرة منخفضة التكلفة لأول 100 ألف ممول ينضمون إلى النظام المبسط والمتكامل.\n- الإعلان لا ينشر سعر العائد ولا حدود التمويل ولا الضمانات ولا مدد السداد؛ هذه تُحدد في برنامج التمويل نفسه مع الجهاز أو البنك الوسيط.\nملاحظة: التطبيق لا يذكر رقمًا غير منشور؛ من يريد الشروط يبدأ من مأموريته أو من جهاز تنمية المشروعات."},
  en:{t:"Concessional financing for businesses in the simplified regime (Tax Authority announcement)",
      a:"On 8 April 2026 the Egyptian Tax Authority announced a new financing facility for establishments and companies in the simplified regime with annual turnover up to EGP 20 million:\n- It is delivered in coordination with the Medium, Small and Micro Enterprise Development Agency, to support small and micro projects and encourage them into the formal economy.\n- Ministry of Finance statements repeat the same figure: concessional, low-cost financing for the first 100,000 taxpayers joining the simplified and integrated regime.\n- The announcement publishes no interest rate, limits, security or repayment terms; those come from the financing programme itself with the agency or the intermediary bank.\nNote: the app states no unpublished number; terms start from the tax office or the development agency."},
  keys:["فيه تمويل للمشروعات","تمويل المشروعات اللي في النظام المبسط","تمويل ميسر","تمويل المشروعات الصغيرة","جهاز تنمية المشروعات","قرض للمشروع الصغير","تمويل منخفض التكلفة","اول 100 الف ممول","تمويل النظام المبسط","قرض بضمان المشروع"],
  keysEn:["concessional financing","sme financing","msmeda","small business loan","low cost finance","first 100000 taxpayers"],
  src:{law:"إعلان مصلحة الضرائب المصرية بشأن الحوافز التمويلية للمنضمين إلى النظام الضريبي المبسط", art:"بيان رئيس المصلحة المنشور على موقعها", from:"8 أبريل 2026", status:"live", verified:"2026-12-18", url:"https://portal.eta.gov.eg/ar/news/altws-fy-altshylat-aldrybyt-wtzyz-alhwar-m-mjtm-alamal", urlLabel:"بيان مصلحة الضرائب — 8 أبريل 2026", note:"إعلان إجرائي بلا شروط مالية منشورة؛ الشروط في برنامج التمويل مع جهاز تنمية المشروعات."} },

{ id:"e-clearing",
  ar:{t:"المقاصة الإلكترونية بين الأرصدة الدائنة والمدينة (تعليمات 46 لسنة 2025)",
      a:"أصدرت مصلحة الضرائب المصرية التعليمات رقم 46 لسنة 2025 بشأن إجراء المقاصة بين الأرصدة الدائنة والمدينة للمسجلين، وفقًا للمادة 50 من القانون 206 لسنة 2020:\n- تمنح التعليمات للمسجل الحق في إجراء مقاصة بين رصيده الدائن الوارد بنموذج (15 فحص) وبين المديونية المستحقة عليه لدى المصلحة.\n- المدة: 20 يوم عمل في الحالات التي سبق فحصها، وبحد أقصى شهرين للحالات التي لم يسبق لها الفحص.\n- الطلب يُقدم على النموذج رقم (1 مقاصة) محددًا به الرصيد الدائن والفترات الخاصة به والمديونيات المراد إجراء المقاصة بشأنها، وتبت المصلحة في الطلب بالقبول أو الرفض خلال المدة نفسها.\n- الميزة الأساسية: المقاصة تجري دون الدخول في إجراءات واشتراطات رد الضريبة الواردة بالقانون، فتوفّر السيولة على المستثمر.\n- وفي بيان 8 أبريل 2026 أعلنت المصلحة تطوير منظومة المقاصة المركزية بما يسمح بإجراء المقاصة الإلكترونية بين الأرصدة.\nملاحظة: المقاصة لا ترد نقدًا؛ تُسدد بها مديونيات قائمة. ورد الضريبة نفسه له مدخل مستقل بمدد أخرى."},
  en:{t:"Electronic set-off between credit and debit balances (Instruction 46 of 2025)",
      a:"The Egyptian Tax Authority issued Instruction 46 of 2025 on setting off credit balances against debit balances for registered taxpayers, under Article 50 of Law 206 of 2020:\n- A registered taxpayer may set off the credit balance shown in form 15 (inspection) against amounts due to the Authority.\n- Timing: 20 working days where the taxpayer has been inspected, and at most two months where not.\n- The request is filed on form 1 (set-off), stating the credit balance, its periods and the liabilities to be set off; the Authority decides within the same period.\n- The main gain: the set-off runs without going through the refund conditions in the law, freeing up cash.\n- A 8 April 2026 statement announced the central set-off system being developed to allow this electronically.\nNote: a set-off does not pay cash out; it settles existing liabilities. A refund is a separate entry with its own time limits."},
  keys:["مقاصة","المقاصة الالكترونية","رصيد دائن","رصيد مدين","نموذج 1 مقاصة","نموذج 15 فحص","تعليمات 46 لسنة 2025","تسوية الارصدة","بدل ما استرد الضريبة","مقاصة ضريبية"],
  keysEn:["set off","offset credit balance","electronic clearing","form 1 set off","instruction 46 of 2025","credit balance against dues"],
  src:{law:"تعليمات مصلحة الضرائب المصرية رقم 46 لسنة 2025 بشأن إجراءات المقاصة بين الأرصدة الدائنة والمدينة", art:"التعليمات (وفقًا للمادة 50 من القانون 206 لسنة 2020)", from:"3 ديسمبر 2025", status:"live", verified:"2026-12-18", url:"https://www.eta.gov.eg/sites/default/files/2025-12/instructions.no_.46.of_.2025.pdf", urlLabel:"تعليمات 46 لسنة 2025 (مصلحة الضرائب)", note:"بيان المصلحة بتاريخ 3 ديسمبر 2025 ينشر التعليمات ونصها على موقعها؛ وبيان 8 أبريل 2026 يعلن تطوير المقاصة المركزية إلكترونيًا."} }
);

/* ---------- كيف بيتكلم الممول فعلًا ----------
   The keys inside each entry above are the words the law uses. A taxpayer does not type those:
   they type «بيتخصم من مرتبي» or «باقي ليا فلوس عندهم». This table adds the everyday Egyptian
   and English phrasings to the entry they genuinely belong to, and nothing else: every key here
   names the subject of its own entry, so a question that matches it can only be about that entry.
   It is kept apart from the entries so the two vocabularies can be read and reviewed separately,
   and tools/build-index.mjs embeds both (the index must be rebuilt after any change here).
   Added 1.6.0, after 30 colloquial questions routed only 7 of 25 to the intended entry. */
const EVERYDAY_KEYS = {
  "salary-brackets":{
    ar:["بيتخصم من مرتبي","بينقص من الراتب كل شهر","المرتب بينزل ناقص","خصم الضريبة من الراتب","الضريبة على المرتب","المرتب قبل الضريبة","الاعفاء الشخصي من المرتب","الشريحة اللي مش عليها ضريبة","المرتب لازم يوصل كام","شرائح المرتبات","ضريبة كسب الشغل","الضريبة على الاجر","ضريبة المرتب الشهري","حساب الضريبة على المرتب","دخل من المرتب بس"],
    en:["money taken off my pay","deducted from my salary","salary after tax","how much of my salary is taxed","tax free amount on salary","which bracket is my salary in","tax on my wages","pay before and after tax","monthly salary deduction","why is my pay less","something taken off my pay","something off my pay","money off my pay","pay is less every month","how much tax on my pay","tax on pay","pay tax on my salary","how much does pay have to reach"]},
  "annual-return":{
    ar:["ورق السنة اللي فاتت","اقدم ورق السنة","لحد امتى اقدم","اخر يوم لتقديم الاقرار","موعد تقديم الاقرار","الاقرار السنوي امتى","تسليم الاقرار","اقدم اقرار ولا لاء","الميعاد القانوني للاقرار","اقرار السنة","هل لازم اقدم اقرار","الاقرار في مارس"],
    en:["hand in last year papers","deadline to submit my return","last day to file","annual return date","when do I file my return","submit the yearly return","do I have to file a return"]},
  "payroll-declaration":{
    ar:["بادفع مرتبات لعمال","عندي عمال وبدفع مرتبات","ابلغ عن العمال","اقرار المرتبات كل 3 شهور","المرتبات اللي بدفعها","موظفين عندي وعايز اورد الضريبة","ضريبة مرتبات العمال","كشف المرتبات","النموذج 4 مرتبات","صاحب عمل بيخصم ضريبة","توريد ضريبة المرتبات","مرتبات الصنايعية"],
    en:["I pay wages to workers","report my employees","employer withholding return","payroll return every three months","withhold tax from wages","my workers wages tax","quarterly payroll","pay workers","I have workers","report workers to the tax office","wages of my employees","workshop with workers"]},
  "sme-simplified":{
    ar:["محل صغير","لسه فاتح مشروع","ادفع على البيعه مش على المكسب","نسبة من حجم الاعمال","ضريبة مبسطة للمشروع","حجم اعمالي تحت 20 مليون","الفريلانس بتاعي","شغل حر من البيت","نظام اسهل للضرايب","دفعات تحت الحساب","مش عايز امسك دفاتر","ضريبة على المبيعات للمشروع","مشروع فردي","ورشة صغيرة"],
    en:["I just opened a small shop","pay on what I sell","percentage of turnover","simple tax for a small business","freelance income tax","under 20 million turnover","no books to keep","sole trader tax","get into something simpler","simpler system for tax","less paperwork","business makes 700 thousand","small business making under a million","simpler tax system"]},
  "sme-old-flat":{
    ar:["المبلغ القطعي القديم","الف جنيه في السنة","2500 جنيه","5000 جنيه","النظام القديم للمشروعات","قانون تنمية المشروعات القديم","الضريبة القطعية اتلغت","لسه بدفع مبلغ ثابت","المبالغ القديمة","مبلغ ثابت في السنة"],
    en:["old flat amount","1000 pounds a year","repealed flat tax","law 152 old system","fixed amount a year","is the old system still on","thousand pounds a year","fixed thousand pounds","still paying a fixed amount"]},
  "settle-unregistered":{
    ar:["مش مسجل في الضرايب","شغال من غير تسجيل","اسوي وضعي","تسوية الملف","فترات قبل التسجيل","مش عندي ملف ضريبي","اسجل متأخر","ضريبة سنين فاتت","بداية مزاولة النشاط","تسوية مع المصلحة","فاتورة من غير تسجيل"],
    en:["not registered for tax","working without registering","put my tax file in order","late registration","years before I registered","settle my status","start of my activity"]},
  "corporate-rate":{
    ar:["شركة كبيرة","شركة مساهمة","كام في المية على الشركة","ضريبة ارباح الشركات","وعاء ضريبة الشركة","شركة بترول","الاشخاص الاعتبارية","نسبة الضريبة على الربح","الدولة بتاخد كام من ارباح الشركة"],
    en:["company profit tax","what percentage do companies pay","corporate rate","big company tax","legal person tax","rate on company profits"]},
  "vat-rate":{
    ar:["الضريبة اللي بزودها على السعر","كام في المية على البيع","ضريبة على الخدمة","14 في المية","ضريبة الجدول","نسبة القيمة المضافة","بزود ضريبة على الفاتورة","الضريبة على السلع","سعر الضريبة على البيع"],
    en:["percentage I add on the price","tax added to the invoice","14 percent","sales tax rate","tax on goods and services","what rate do I charge"]},
  "vat-machinery-postponement":{
    ar:["جبت ماكينات للمصنع","خط انتاج جديد","معدات المصنع","اجهزة طبية للمستشفى","تأجيل ضريبة المعدات","ضريبة الماكينات بتتدفع امتي","الافراج الجمركي على المعدات","استخدام صناعي للمعدات","الوحدات الانتاجية","تأجيل ضريبة الماكينات"],
    en:["machinery for my factory","equipment tax deferred","production line tax","medical devices tax","when do I pay the tax on the machines","industrial use of equipment"]},
  "vat-refund-balance":{
    ar:["رصيد ليا عندهم","فلوس زيادة عند المصلحة","استرداد رصيد ضريبة المبيعات","الرصيد الدائن","بعد كام فترة اقدر استرد","ضريبة المشتريات اكتر من المبيعات","فلوس واقفة في الرصيد","مش بيسدد الرصيد","رصيد دايمًا ليا","فلوس ليا عندهم","بيبقى ليا فلوس عندهم","بعد قد ايه يحق ليا اطلبها","اطلب فلوسي من المصلحه","فلوس ليا عند المصلحه مش عليّا"],
    en:["they owe me vat","credit balance refund","input tax more than output","claim back the balance","money stuck in the balance","how many periods before I can claim","they owe me money","the tax office owes me","money owed to me by the tax office","how long before I can claim it","ask for my money back from the tax office"]},
  "vat-registration":{
    ar:["لازم اسجل في الضريبة","امتي اسجل","حد التسجيل كام","مبيعاتي وصلت النص مليون","اسجل ولا لاء","الزام التسجيل","مطالب بالتسجيل","المبيعات توصل كام","قبل ما اسجل وادفع على البيع","طلبات التسجيل","مبلغ المبيعات اللي يلزمني بالتسجيل"],
    en:["when do I have to register","registration threshold","sales reached 500 thousand","do I need to register","required to register","how much sales before I register"]},
  "dividends":{
    ar:["توزيع ارباح على الشركاء","نصيبي من الارباح","الارباح الموزعة","اسهم مجانية","ضريبة على التوزيعات","حصة الشريك من الربح","ارباح الاسهم المجانية","توزيعات للمساهمين","نصيبي من المكسب","خدت نصيبي من الربح","الدولة بتاخد من الارباح","شريك في شركة وخد ارباح"],
    en:["my share of the profit","profit distributed to partners","dividend withholding","bonus shares","shareholder profit share","my share of the earnings","took my share of the profit","partner taking profit"]},
  "realestate":{
    ar:["بعت شقة","بعت ارض","عقار اتباع","بيع عقار","هبة عقار","وصية بعقار","2.5 في المية على العقار","ضريبة البيع العقاري","تحويل ملكية عقار","الشهر العقاري","عايز ابيع شقتي","ارض فاضية للبيع"],
    en:["sold my flat","sold a plot","property sale tax","transferring property ownership","2.5 percent property","selling an apartment","land for sale","sold an apartment","sold a flat","sold a house","selling land","sold my land"]},
  "investment":{
    ar:["تسهيلات للمشروع الصناعي","حوافز الاستثمار","الخريطة الاستثمارية","القطاع أ","مشروع صناعي كبير","حافز نقدي","مزايا للمستثمر","اعفاءات المستثمرين","مشروع جديد بيفيد البلد"],
    en:["incentives for investors","industrial project advantages","sector a","cash incentive","investment map","advantages for a new project"]},
  "tax-card":{
    ar:["البطاقة الضريبية","اطلع بطاقة ضريبية","شهادة التسجيل","اول حاجة اطلعها","ورق التأسيس","اتعامل مع الحكومة بالبطاقة","تجديد البطاقة الضريبية","بدل فاقد للبطاقة","بطاقة للمحل"],
    en:["tax card","registration certificate","first paper to get","company registration papers","renew my tax card","card for my shop","first thing I need from the tax office","what do I need from the tax office","papers to deal with people","registration certificate for a new company"]},
  "einvoice":{
    ar:["فواتير الكترونية","فاتورة على المنظومة","ايوصل الكتروني","حافز الفاتورة","خصم 5 في المية","طلعت فواتير على الكمبيوتر","الفاتورة بقت اجبارية","فواتيري على السيستم","بدل الفواتير الورق","فواتير ورقيه","فاتوره ورقيه","فواتير الكترونيه","فاتوره الكترونيه","اصدر فواتير الكترونيه","بطلع فواتير ورقيه","الفاتوره الالكترونيه بتغير الضريبه","الفواتير الالكترونيه بتقلل الضريبه"],
    en:["electronic invoice","e-receipt","invoice discount","issuing invoices on the computer","invoices on the system","paper invoices instead","paper invoices","paper invoice","issue invoices electronically","invoices electronically","issue an electronic invoice","electronic invoices","e-invoicing","invoice on paper","electronic receipts"]},
  "objection":{
    ar:["مش مقتنع بالمبلغ","اعترض على التقدير","طعن على الربط","نموذج ربط الضريبة","المصلحة طلعت عليّا مبلغ","لجنة الطعن","صحيفة طعن","30 يوم للاعتراض","مبلغ مش مقتنع بيه","اعترض على المصلحة"],
    en:["I do not accept the amount","object to the assessment","appeal the bill","assessment notice","not convinced by the amount","appeal committee"]},
  "tax-refund":{
    ar:["دفعت زيادة","ارجع فلوسي","استرداد الضريبة","ضريبة مسددة زيادة","طلب رد الضريبة","فلوسي هترجع امتي","رجوع الضريبة","زيادة في السداد"],
    en:["I overpaid","get my money back","refund of tax","paid too much tax","money back from the tax office"]},
  "assessment-limit":{
    ar:["سنة قديمة","يرجعلي على سنة قديمة","بعد كام سنة","التقادم","تعدل على اقرار قديم","مدة التقدير","تهرب ضريبي 6 سنين","سقوط الحق في التقدير","فتح ملف قديم"],
    en:["old tax year","how far back can they go","statute of limitations","years limit","reopen an old year","time limit on assessment"]},
  "no-dues":{
    ar:["براءة ذمة","ورقة تثبت اني مش عليّا حاجة","مخالصة ضريبية","شهادة عدم وجود مستحقات","مقاصة","عايز اخلص اجراءات","مش عليّا فلوس للضرايب","ورقة للمصلحة"],
    en:["proof I owe nothing","tax clearance certificate","no dues","clearance paper","owe the tax office nothing","finish my paperwork"]}
};
for(const e of KB){
  const x = EVERYDAY_KEYS[e.id];
  if(!x) continue;
  e.keys = (e.keys||[]).concat(x.ar||[]);
  e.keysEn = (e.keysEn||[]).concat(x.en||[]);
}
const EVERYDAY_COUNT = KB.reduce(function(n,e){ const x=EVERYDAY_KEYS[e.id]; return n + (x ? (x.ar||[]).length + (x.en||[]).length : 0); }, 0);

/* ================= i18n ================= */
const T = {
  ar:{ brand:"ميسر", sub:"مساعد التيسيرات الضريبية — كل إجابة مربوطة بنص قانوني منشور وتاريخ سريان",
    bVerified:KB.length+" مدخل موثّق", bAsOf:"آخر تحقق: 10 ديسمبر 2026",
    tabChat:"المحادثة", tabCalc:"الحاسبة", tabSrc:"سجل المصادر", tabHand:"تصدير الأسئلة",
    ph:"اسأل عن ضريبة أو حافز… مثال: ضريبة مشروع صغير حجم أعماله 800 ألف", send:"اسأل",
    sideScope:"نطاق التغطية", k1:"مدخلات موثّقة", k2:"قوانين مصدرها", k3:"أسئلة للتصدير",
    sideNote:"النظام بيجاوب من قاعدة معرفة مُنسوخة يدويًا من نصوص منشورة، ومش بيولّد نص قانوني من عنده. أي سؤال خارج التغطية بيتسجل في قائمة تصدير محلية بدل ما يخمّن.",
    sideTry:"جرّب دي", sideGap:"حالات مقصودة للعرض",
    gapNote:"اسأل سؤال خارج التغطية أو عن قانون اتلغى، وشوف الفرق بين الإجابة الموثّقة والتحويل.",
    verified:"ملخص على نص منشور", confHigh:"مطابقة عالية", confMid:"مطابقة متوسطة",
    srcHead:"السند", law:"القانون", art:"المادة", from:"السريان", checked:"آخر تحقق", status:"الحالة",
    live:"ساري", ended:"منتهي السريان", openSrc:"افتح النص الرسمي", openSrcOther:"افتح المصدر", notMine:"دي مش إجابتي", copy:"انسخ الإجابة",
    copied:"تم النسخ", matched:"الكلمات اللي طابقت", 
    declinePill:"مفيش إجابة موثّقة", declineT:"مش لاقي إجابة موثّقة للسؤال ده",
    declineBody:"قاعدة المعرفة فيها "+KB.length+" مدخل موثّق بس، والسؤال ده مش داخل فيهم. مش هخمّن ومش هألّف نص قانوني.",
    declineMaybe:"يمكن تقصد واحد من دول:", declineHand:"صدّر السؤال",
    declineNote:"اللي بيحصل هنا تصدير محلي على جهازك: السؤال بيتسجل في تبويب «تصدير الأسئلة» عندك بس، ومفيش إرسال تلقائي ولا طابور موظفين متصل. لو قررت تبعته، أنت اللي بتختار المستلم وبتضغط إرسال من بريدك أو واتساب.",
    clarifyT:"السؤال ينفع لأكتر من مدخل — تحب أوضّح أنهي واحد؟",
    handAdded:"اتضاف لقائمة التصدير", calcHand:"حساب ضريبة على ", 
    privNote:"متكتبش رقم قومي ولا رقم تسجيل ضريبي ولا أي بيانات شخصية — التطبيق بيرفض الأسئلة اللي فيها أرقام زي دي.",
    privPill:"اتحجب للخصوصية", privT:"السؤال ده فيه أرقام شكلها بيانات شخصية",
    privNid:"الرسالة فيها أرقام شكلها رقم قومي (١٤ رقم).", privTax:"الرسالة فيها أرقام شكلها رقم تسجيل ضريبي (٩ أرقام).",
    privBody:"مُيَسِّر مش بيعالج بيانات شخصية زي الرقم القومي أو رقم التسجيل الضريبي، فالسؤال اتحجب قبل ما يوصل للموديل أو يتسجل أو يتصدّر. اكتب سؤالك من غير الرقم.",
    privBlockedToast:"الرسالة اتحجبت: فيها أرقام شخصية.",
    salOverShort:"فوق ٦٠٠ ألف: جدول المادة ٨ بيتغيّر — مفيش رقم معروض",
    smeOverShort:"عدّى ٢٠ مليون: محتاج تأكيد الحالة — مفيش رقم معروض",
    hoTitle:"تصدير الأسئلة (محلي)", hoIntro:"الأسئلة اللي مُيَسِّر مش لاقي لها إجابة موثّقة بتتسجل هنا على جهازك، في قائمة تصدير بتتحكم فيها أنت — مش طابور موظفين ولا اتصال بسيرفر. تقدر تنزّلها أو تبعتها بنفسك لو حبيت.",
    hoEmpty:"مفيش أسئلة محوّلة لحد الآن.", hoCopy:"انسخ القائمة", hoDl:"نزّل ملف نصي", hoClear:"امسح القائمة", hoCleared:"اتمسحت",
    hoMail:"ابعت بالبريد", hoWa:"ابعت على واتساب", hoSubject:"سؤال من مُيَسِّر",
    hoSendNote:"المستلم تختاره أنت: محاسبك أو مكتب الضرائب اللي بتتعامل معاه. التطبيق نفسه مش بيبعت حاجة لأي سيرفر؛ الإرسال بيحصل من بريدك أو واتساب لما تضغط أنت.",
    tabRev:"مكتب الموظف", revTitle:"مكتب الموظف — الأسئلة المحوّلة",
    ocrBtn:"من صورة", ocrConsentBtn:"نزّل أدوات القراءة (15 ميجا)", ocrCancelBtn:"من صورة",
    ocrHint:"قراءة الصور تجريبية: اقرأ سؤال من صورة أو سكرين شوت — القراءة بتحصل على جهازك، والصورة مش بتتبعت لأي مكان.",
    ocrMetered:"قراءة الصور محتاجة تنزيل أدوات قرابة 15 ميجا مرة واحدة. اتصالك مش واي فاي، فمش هينزّلها غير لما توافق.",
    ocrLoading:"بننزّل أدوات القراءة", ocrReading:"بنقرأ الصورة على جهازك",
    ocrExp:"قراءة الصور تجريبية، وأدق حاجة فيها لسه النص المكتوب. راجع النص اللي طلع قبل ما تسأل.",
    ocrDigits:"النص ده كان فيه أرقام عربية، فاتحولت لأرقام إنجليزية (0-9). قراءة الأرقام من الصور مش دقيقة، فراجع كل رقم وعدّله قبل ما تسأل.",
    ocrConfirm:"راجعت الأرقام اللي في النص وعدّلتها. (في اختبارنا، القارئ قرأ ٨٠٠ كـ «00/» و١٠ كـ «٠١»، فالأرقام هي أضعف حاجة فيه.)",
    ocrUse:"اسأل بالنص ده", ocrCancel:"إلغاء", ocrNoText:"مفيش نص واضح في الصورة.", ocrErr:"حصلت مشكلة في قراءة الصورة. جرّب صورة أوضح أو اكتب السؤال.",
    revIntro:"الموظف بيفتح هنا ملف التصدير اللي الممول نزّله، يحدد حالة كل سؤال، يرفق إجابة موثّقة من قاعدة المعرفة، ويكتب ملاحظته، وبعدين ينزّل ملف الرد. الممول بيفتح نفس الملف من تبويب «تصدير الأسئلة» فيشوف الإجابة بسندها. كله على الجهاز — مفيش سيرفر.",
    revPickLabel:"افتح ملف تصدير أو ادمج طابور", revDl:"نزّل الطابور للمشاركة", revClear:"امسح الطابور",
    revPriv:"الملف بيتقرأ ويتحفظ في المتصفح على جهازك بس. التطبيق مش بيبعت حاجة لأي سيرفر، ولو الملف فيه رقم قومي أو رقم تسجيل ضريبي بيترفض ومش بيتحفظ.",
    revEmpty:"مفيش ملف مفتوح. نزّل التصدير من تبويب «تصدير الأسئلة» وافتحه هنا.",
    revNotePh:"ملاحظتك على السؤال…", revStatus:"الحالة", revNoteLabel:"الملاحظة",
    revStOpen:"مفتوح", revStAnswered:"اتجاوب", revStNoSource:"محتاج مصدر",
    revImported:"اتفتح: ", revBlocked:"الملف فيه رقم قومي أو رقم تسجيل ضريبي. امسحه من الملف الأول وبعدين افتحه تاني.",
    revBadFile:"الملف مش مفهوم. افتح ملف التصدير زي ما نزّلته من التطبيق.",
    revCleared:"اتمسحت المراجعة", revSaved:"الملف نزل", revEmptyFile:"الملف فاضي.",
    revStaffLabel:"اسم الموظف أو المكتب (اختياري)", revEntryLabel:"أرفق إجابة موثّقة من القاعدة", revEntryNone:"بدون إجابة من القاعدة",
    revTally:"مفتوح: {o} · اتجاوب: {a} · محتاج مصدر: {n}",
    revNoServer:"الطابور مشترك بتبادل الملف: كل موظف بيفتح نسخة، بيستلم ويجاوب ويكتب ملاحظته، والملف بيتدمج مع نسخة زميله من غير ما يضيع استلام ولا سطر من سجل التغييرات. اللي لسه محتاج سيرفر: إن الاتنين يشوفوا شغل بعض في نفس اللحظة، وإشعار الممول إن الرد وصل، وتسجيل دخول متحقق منه مش مجرد اسم مكتوب على الجهاز.",
    hoReplyLabel:"افتح رد الموظف",
    replyPill:"رد موظف", replyT:"رد على الأسئلة اللي صدّرتها", replyIntro:"الملف ده جاله رد على {n} سؤال. كل إجابة مربوطة بنص منشور ومصدره، والملاحظة اللي تحتها من الموظف نفسه.",
    replyNote:"ملاحظة الموظف", replyStill:"لسه من غير إجابة", replyStillBody:"السؤال ده اتفتح ولسه محتاج مصدر أو رد.",
    replyDone:"الرد اتفتح في المحادثة", replyBad:"الملف مش ملف رد من مُيَسِّر.", replyAnswer:"الإجابة الموثّقة", replySource:"السند",
    statsMergedTotal:"إجمالي مدموج", statsMergedFrom:"مدموج من {f} ملف — {a} سؤال. عدّاد الجهاز ده لوحده: {d}.",
    statsLocalOnly:"العدّاد ده على الجهاز ده بس، مجهول ومفيهوش نص السؤال. تقدر تصدّره وتدمج ملفات أجهزة تانية هنا.",
    statsExport:"صدّر الملخص", statsMergeLabel:"ادمج ملخص", statsExported:"الملخص نزل كملف", statsMerged:"اتدمج", statsBadFile:"الملف مش ملخص مُيَسِّر.", statsDup:"الملف ده مدموج قبل كده.",
    notMineWhy:"الإجابة الموثّقة اللي ظهرت مش مطابقة لسؤالي.",
    srcTitle:"سجل المصادر — كل رقم في النظام له نص ومصدر وتاريخ",
    srcIntro:"القاعدة اتنسخت من النصوص المنشورة في الجريدة الرسمية وموقع مصلحة الضرائب المصرية، وكل مدخل متسجل بمدة سريان، وتاريخ التحقق واحد للقاعدة كلها ومكتوب تحت الجدول. المدخل اللي اتلغى بيظهر بلون مختلف مع تاريخ انتهاء سريانه بدل ما يتشال، عشان أي حد يشوف إجابة قديمة يعرف إنها بقت قديمة.",
    th1:"المدخل", th2:"السند", th3:"السريان", th4:"الحالة", th5:"الرابط",
    calcNoteTitle:"إيه اللي الحاسبة بتعمله بالظبط",
    calcNote:"الحاسبة مش بتفسّر قانون، هي بتطبّق الأرقام المنشورة في المواد المذكورة تحت كل حاسبة: شرائح المادة 8، ونِسب المادة 10 من القانون 6 لسنة 2025، وسعر المادة 3 من قانون القيمة المضافة. أي بند مش داخل في الحساب (خصومات، إعفاءات إضافية، جدول السلع) مذكور تحت كل نتيجة عشان تعرف حدود الرقم.",
    calcSideTitle:"ليه الحاسبة جزء من الفكرة",
    calcSide:"السؤال اللي بيتكرر من أصحاب المشروعات الصغيرة مش «إيه القانون؟» بل «أنا عليّا كام؟». الحاسبة بتربط الرقم بالنص، فالممول أو الموظف يقدر يتأكد من مصدر كل خانة.",
    foot1:"مُيَسِّر بيجاوب من نصوص قانونية منشورة بس، وكل إجابة معاها قانونها ومادتها وتاريخ سريانها. النظام مش استشارة ضريبية ومش بديل عن مصلحة الضرائب المصرية؛ الرقم النهائي المستحق بيتحدد على إقرارك وفي مأموريتك.",
    foot2:"الخط الساخن لمصلحة الضرائب: 16395 — البوابة: eservice.incometax.gov.eg",
    intro:"أهلاً. أنا مُيَسِّر — بجاوب على أسئلة الضرايب والتيسيرات من نصوص قانونية منشورة بس، وكل إجابة معاها قانونها ومادتها وتاريخ سريانها.\n- لو السؤال مش مغطّى، مش هخمّن: بيتسجل في قائمة تصدير محلية مع وقت السؤال، وتقدر تبعته بنفسك.\n- لو في قانون اتغيّر، ببيّن التاريخ اللي الحكم اتغيّر فيه.\n- مش بديل عن المصلحة ولا عن محاسبك في الحالات المركّبة.",
    ex1:"ضريبة مشروع صغير حجم أعماله 800 ألف", ex2:"شرائح ضريبة المرتبات والإعفاء الشخصي",
    ex3:"ميعاد الإقرار السنوي", ex4:"حد التسجيل في القيمة المضافة", ex5:"ضريبة بيع شقة",
    ex6:"حافز الفاتورة الإلكترونية",
    gap1:"كام ضريبة على شركة في السعودية؟", gap2:"المبالغ القطعية القديمة للمشروعات الصغيرة",
    gap3:"هل في إعفاء ضريبي للشركات الناشئة؟", gap4:"نسبة ضريبة التصرف في الأسهم المقيدة"},
  en:{ brand:"Muyassir", sub:"Tax-facilitation assistant — every answer tied to a published legal text and a validity date",
    bVerified:KB.length+" verified entries", bAsOf:"Last verified: 10 Dec 2026",
    tabChat:"Chat", tabCalc:"Calculator", tabSrc:"Source log", tabHand:"Export",
    ph:"Ask about a tax or incentive… e.g. small business with turnover 800,000", send:"Ask",
    sideScope:"Coverage", k1:"Verified entries", k2:"Source laws", k3:"Questions to export",
    sideNote:"Answers come from a hand-copied knowledge base of published texts. The system never generates legal text. Anything outside coverage goes into a local export list instead of being guessed.",
    sideTry:"Try these", sideGap:"Deliberate demo cases",
    gapNote:"Ask something out of scope, or about a repealed rule, and compare a sourced answer with a handoff.",
    verified:"Sourced answer", confHigh:"strong match", confMid:"moderate match",
    srcHead:"Source", law:"Law", art:"Article", from:"In force", checked:"Last verified", status:"Status",
    live:"in force", ended:"no longer in force", openSrc:"Open the official text", openSrcOther:"Open the source", notMine:"Not my answer", copy:"Copy answer",
    copied:"Copied", matched:"Matched terms",
    declinePill:"No sourced answer", declineT:"I have no sourced answer for that",
    declineBody:"The knowledge base holds "+KB.length+" verified entries and this question is outside them. I will not guess or compose legal text.",
    declineMaybe:"Did you mean one of these?", declineHand:"Export the question",
    declineNote:"What happens here is a local export on your device: the question is logged in the Export tab on your device only, with no automatic sending and no connected staff queue. If you decide to send it, you choose the recipient and press send in your own mail app or WhatsApp.",
    clarifyT:"That could match more than one entry — which one?",
    handAdded:"Added to the export list", calcHand:"Tax computation for ",
    privNote:"Do not type a national ID, a tax registration number or any personal data — the app refuses questions that contain them.",
    privPill:"Blocked for privacy", privT:"This question looks like it contains personal data",
    privNid:"The message contains digits shaped like a national ID (14 digits).", privTax:"The message contains digits shaped like a tax registration number (9 digits).",
    privBody:"Muyassir does not process personal data such as a national ID or a tax registration number, so the question was blocked before it reached the model, before it was stored and before any export. Ask again without the number.",
    privBlockedToast:"Blocked: the message contains personal numbers.",
    salOverShort:"Above 600,000: the Art. 8 table changes — no figure shown",
    smeOverShort:"Above EGP 20m: needs a case check — no figure shown",
    hoTitle:"Export list (local)", hoIntro:"Questions Muyassir has no sourced answer for are logged here on your device, in an export list you control — not a staff queue and no server connection. You can download it or send it yourself.",
    hoEmpty:"Nothing handed off yet.", hoCopy:"Copy list", hoDl:"Download .txt", hoClear:"Clear", hoCleared:"Cleared",
    hoMail:"Send by email", hoWa:"Send on WhatsApp", hoSubject:"A question from Muyassir",
    hoSendNote:"You choose the recipient: your accountant or the tax office you deal with. The app itself sends nothing to any server; the message goes out from your own mail app or WhatsApp when you press send.",
    tabRev:"Staff desk", revTitle:"Staff desk - handed-off questions",
    ocrBtn:"From an image", ocrConsentBtn:"Download the reading tools (15 MB)", ocrCancelBtn:"From an image",
    ocrHint:"Reading images is experimental: read a question from a photo or screenshot - it happens on your device and the image is never sent anywhere.",
    ocrMetered:"Reading images needs a one-time download of about 15 MB. You are not on wifi, so it will not download unless you agree.",
    ocrLoading:"Downloading the reading tools", ocrReading:"Reading the image on your device",
    ocrExp:"Reading images is experimental, and typing is still the most accurate. Check the text it produced before you ask.",
    ocrDigits:"This text contained Arabic digits, so they were converted to 0-9. Digits are where reading images is least accurate, so check and fix every number before you ask.",
    ocrConfirm:"I checked and corrected the numbers in this text. (In our own test the reader turned ٨٠٠ into \"00/\" and ١٠ into \"٠١\", so digits are its weakest part.)",
    ocrUse:"Ask with this text", ocrCancel:"Cancel", ocrNoText:"No clear text was found in the image.", ocrErr:"Something went wrong reading the image. Try a clearer picture or type the question.",
    revIntro:"A staff member opens the export file the citizen downloaded, sets each question's status, attaches a sourced answer from the knowledge base, writes a note, and downloads the reply file. The citizen opens the same file from the Export tab and sees the answer with its source. All on the device - no server.",
    revPickLabel:"Open an export file or merge a queue", revDl:"Download the queue to share", revClear:"Clear the queue",
    revPriv:"The file is read and kept in this browser on your device only. The app sends nothing to any server, and a file containing a national ID or tax registration number is refused rather than stored.",
    revEmpty:"No file open. Download the export from the export tab and open it here.",
    revNotePh:"Your note on this question...", revStatus:"Status", revNoteLabel:"Note",
    revStOpen:"Open", revStAnswered:"Answered", revStNoSource:"Needs a source",
    revImported:"Opened: ", revBlocked:"This file contains a national ID or tax registration number. Remove it from the file, then open it again.",
    revBadFile:"That file was not recognised. Open the export file exactly as the app downloaded it.",
    revCleared:"Review cleared", revSaved:"File downloaded", revEmptyFile:"The file is empty.",
    revStaffLabel:"Staff member or office (optional)", revEntryLabel:"Attach a sourced answer from the base", revEntryNone:"No answer from the base",
    revTally:"Open: {o} · Answered: {a} · Needs a source: {n}",
    revNoServer:"The queue is shared by exchanging the file: each staff member opens a copy, claims, answers and notes, and the file merges with a colleague's copy without losing a claim or a line of the change log. What still needs a server: both people seeing each other's work at the same moment, telling the citizen a reply arrived, and a verified sign-in rather than a name typed on the device.",
    hoReplyLabel:"Open a staff reply",
    replyPill:"Staff reply", replyT:"Reply to the questions you exported", replyIntro:"This file carries a reply on {n} question(s). Each answer is tied to a published text and its source, and the note under it is the staff member's own.",
    replyNote:"Staff note", replyStill:"Still unanswered", replyStillBody:"This question was opened and still needs a source or a reply.",
    replyDone:"The reply is open in the chat", replyBad:"That file is not a Muyassir reply.", replyAnswer:"Sourced answer", replySource:"Source",
    statsMergedTotal:"Merged total", statsMergedFrom:"Merged from {f} file(s) - {a} questions. This device alone: {d}.",
    statsLocalOnly:"This counter is on this device only, anonymous, and holds no question text. You can export it and merge other devices' files here.",
    statsExport:"Export summary", statsMergeLabel:"Merge a summary", statsExported:"Summary downloaded", statsMerged:"Merged", statsBadFile:"That file is not a Muyassir summary.", statsDup:"That file is already merged.",
    notMineWhy:"The sourced answer shown did not match my question.",
    srcTitle:"Source log — every number traces to a text, a source and a date",
    srcIntro:"The base was copied from texts published in the Official Gazette and on the Egyptian Tax Authority site. Each entry carries a validity period, and one verification date for the whole base is printed under the table. Repealed entries stay visible with their end date instead of disappearing, so an outdated answer is recognisable as outdated.",
    th1:"Entry", th2:"Legal basis", th3:"In force", th4:"Status", th5:"Link",
    calcNoteTitle:"What the calculator actually does",
    calcNote:"It does not interpret law. It applies the published numbers in the articles cited under each calculator: Art. 8 brackets, Art. 10 rates of Law 6 of 2025, and Art. 3 of the VAT law. Anything not in the sum (deductions, extra reliefs, the annexed schedule) is named under each result so the limit of the figure is visible.",
    calcSideTitle:"Why a calculator belongs here",
    calcSide:"Small business owners rarely ask what the law says; they ask what they owe. The calculator ties the figure to the text, so the taxpayer or the officer can check the source of each line.",
    foot1:"Muyassir answers only from published legal texts, and every answer carries its law, its article and the date the rule took effect. Not tax advice and not a substitute for the Egyptian Tax Authority; the final liability is settled on your return and at your tax office.",
    foot2:"Tax Authority hotline: 16395 — portal: eservice.incometax.gov.eg",
    intro:"Hello. I answer tax and incentive questions from published legal texts only, and every answer carries its law, article and validity date.\n- If a question is not covered, I do not guess: it goes into a local export list with a timestamp, and you can send it yourself.\n- If a rule changed, I show the date it changed.\n- I am not a substitute for the Authority or your accountant on complex cases.",
    ex1:"Tax for a small business with 800,000 turnover", ex2:"Salary tax brackets and personal exemption",
    ex3:"Annual return deadline", ex4:"VAT registration threshold", ex5:"Tax on selling an apartment",
    ex6:"E-invoice incentive",
    gap1:"How much tax on a company in Saudi Arabia?", gap2:"The old flat-amount SME tax",
    gap3:"Is there a tax exemption for startups?", gap4:"Tax rate on listed share disposals"},
};
Object.assign(T.ar, {
  aiTitle:"المحرك الدلالي (رأي تاني، مش المسار الأساسي)",
  aiSub:"المسار الأساسي بقى مطابقة كلمات: كل مدخل فيه الصيغ اللي الممول بيكتبها فعلًا («بيتخصم من مرتبي»، «باقي ليا فلوس عندهم»)، والمطابقة دي هي اللي بتختار المدخل. الموديل الصغير بيشتغل جوه جهازك كرأي تاني للصيغ اللي الكلمات مش مغطياها، ومش بيكتب إجابة ولا بيبعت حاجة برّه الجهاز. بينزّل ٨٥ ميجا مرة واحدة، وبعدها بيشتغل من غير نت. ونص الإجابة في كل الحالات هو النص المنشور نفسه.",
  aiSubLoading:"بينزّل ٨٥ ميجا مرة واحدة وبيخزّنهم مضغوطين على جهازك. وقت التشغيل بيفك الضغط في الرام (حوالي ١٣٥ ميجا) وبعدها بيشتغل من غير نت. لحد ما يخلص، الإجابات بتيجي من المطابقة بالكلمات.",
  aiSubOn:"المحرك الدلالي شغال محليًا كرأي تاني: بيحسب قرب سؤالك من كل مدخل، وبيضيف إجابة بس لو كلمات سؤالك مالقيتش مدخل، واختياره بعيد عن أقرب مدخل تاني بفرق واضح. مش بيغيّر إجابة لقيتها الكلمات، ومش بيكتب نص. والسؤال اللي بره التغطية بيتحوّل زي ما هو.",
  aiSubMetered:"الاتصال مقنّن (موبايل أو Save-Data أو شبكة بطيئة)، فمش هنزّل الـ٨٥ ميجا من غير موافقتك: لحد ما تدوس، الإجابات بتيجي من المطابقة بالكلمات. دوس الزرار لو عايز تشغّل المحرك الدلالي.",
  aiLoad:"نزّل المحرك الدلالي (~٨٥ ميجا)",
  aiLoading:"بيتحمّل",
  aiProgress:"بينزّل المحرك",
  aiCancel:"إلغاء التنزيل",
  aiCancelled:"اتلغى التنزيل، ومش هينزل لوحده تاني. الإجابات دلوقتي بالمطابقة بالكلمات.",
  aiOff:"وقّف المحرك (يرجع للمطابقة بالكلمات)",
  aiRetry:"حاول تاني",
  aiErr:"المحرك الدلالي مش متاح دلوقتي، فالتطبيق شغال على المطابقة بالكلمات. كل حاجة تانية زي ما هي.",
  followUp:"اسأل كمان:",
  statsTitle:"أكتر الأسئلة على الجهاز",
  statsEmpty:"لسّه مفيش أسئلة متسجلة.",
  statsClear:"امسح العدّاد",
  statsCleared:"اتمسح العدّاد",
  ctxLabel:"السياق اللي قبله:",
  aiTag:"مطابقة دلالية",
  aiMatchline:"الإجابة ملخص مبني على النص المنشور، والموديل اختار المدخل."
});
Object.assign(T.en, {
  aiTitle:"Semantic engine (a second opinion, not the main path)",
  aiSub:"The main path is word matching: every entry carries the phrasings a taxpayer actually types, and that matching is what picks the entry. A small model runs inside your device as a second opinion for wording those phrasings do not cover. It never writes an answer and never sends anything off the device. It downloads 85 MB once and then runs with no network. The answer text is the published text either way.",
  aiSubLoading:"It downloads 85 MB once and keeps those files compressed on your device. While it runs it decompresses them in memory (about 135 MB), and after that it works with no network. Until it finishes, answers come from keyword matching.",
  aiSubOn:"The semantic engine runs locally as a second opinion: it scores how close your question is to each entry, and it can only add an answer where no entry matched your words and its own pick is clearly ahead of the rest. It never replaces an answer the words already found, and it never writes text. A question outside coverage is still handed off.",
  aiSubMetered:"This connection is metered, save-data or slow, so the 85 MB will not download without your say. Until you press the button, answers come from keyword matching.",
  aiLoad:"Download the semantic engine (~85 MB)",
  aiLoading:"Loading",
  aiProgress:"Downloading the engine",
  aiCancel:"Cancel the download",
  aiCancelled:"Download cancelled. It will not start on its own again. Answers come from keyword matching now.",
  aiOff:"Unload the engine (back to keyword matching)",
  aiRetry:"Try again",
  aiErr:"The semantic engine is not available right now, so the app is answering with keyword matching. Nothing else changes.",
  followUp:"Ask next:",
  statsTitle:"Most asked on this device",
  statsEmpty:"No questions counted yet.",
  statsClear:"Clear the counter",
  statsCleared:"Counter cleared",
  ctxLabel:"Context before it:",
  aiTag:"semantic match",
  aiMatchline:"The answer is a summary built on the published text; the model chose the entry."
});

/* ---- 1.1.0 wording: the app describes itself accurately (audit 01, 15, 19, 21, 6.5) ---- */
Object.assign(T.ar, {
  verified:"ملخص على نص منشور",
  verifiedDef:"الإجابة ملخص مبني على النص المنشور في السند، مش نسخة حرفية منه؛ القانون والمادة وتاريخ السريان والرابط تحت الإجابة.",
  confHigh:"مطابقة قوية للسؤال", confMid:"مطابقة متوسطة", confLow:"مطابقة ضعيفة — راجع",
  weakCover:"كلمات من سؤالك مش موجودة في المدخل اللي طابق، فالمطابقة مش قوية. راجع إن ده اللي بتقصده، أو اضغط زر «دي مش إجابتي» عشان يتسجل في قائمة التصدير.",
  calcPill:"حساب من نص المادة",
  statsTotal:"إجمالي الأسئلة", statsNoEntry:"سؤال خارج التغطية",
  privPhone:"الرسالة فيها أرقام شكلها رقم موبايل مصري.", privEmail:"الرسالة فيها بريد إلكتروني.",
  privBody:"مُيَسِّر مش بيعالج بيانات شخصية زي الرقم القومي أو رقم التسجيل الضريبي أو رقم الموبايل أو البريد، فالسؤال اتحجب قبل ما يوصل للموديل أو يتسجل أو يتصدّر. اكتب سؤالك من غير البيانات دي.",
  qTooLong:"السؤال طويل جدًا (الحد 600 حرف). اختصره.",
  badLink:"الرابط ده فيه سؤال مش مقبول (رموز أو طول زيادة)، فاتجاهل. اكتب سؤالك في الخانة.",
  aiStorage:"المساحة المستخدمة على الجهاز فعليًا: ",
  footAffil:"مُيَسِّر منتج مستقل، غير تابع لمصلحة الضرائب المصرية ولا معتمد منها، ومش بيمثلها.",
  legalLink:"عن التطبيق والخصوصية والشروط",
  versionLabel:"الإصدار",
  dataTitle:"بياناتي على الجهاز",
  dataNote:"كل حاجة التطبيق بيحفظها على جهازك في مكان واحد: قائمة التصدير، والمراجعة، والعدّاد المجهول. مفيش نسخة على أي سيرفر، فلو بيانات المتصفح اتمسحت بتضيع. صدّرها كملف لو محتاج تحتفظ بها.",
  dataExport:"صدّر كل بياناتي (JSON)", dataRestore:"استعد من ملف", dataClear:"امسح كل بياناتي",
  dataClearConfirm:"متأكد؟ هتمسح قائمة التصدير والمراجعة والعدّاد من الجهاز.",
  dataDone:"تم", dataEmpty:"مفيش بيانات محفوظة.", dataBad:"الملف ده مش ملف بيانات مُيَسِّر.",
  bVerifiedUnit:"مدخل مبني على نص منشور", bAsOfLabel:"آخر تحقق",
  textAsOf:"النص كما نُشر حتى قانون",
  ocrNumbers:"الأرقام اللي اتقرأت",
  ocrTextLabel:"النص اللي اتقرأ من الصورة — عدّله قبل السؤال",
  txtBtn:"من ملف نصي",
  txtLabel:"النص اللي اتقرأ من الملف — عدّله قبل السؤال",
  txtNote:"اتقرأ من ملف على جهازك، والملف نفسه مش بيتبعت لأي مكان.",
  txtNoText:"الملف فاضي أو مش نص واضح.",
  txtErr:"مش قادر أقرا الملف ده كنص. جرّب ملف .txt أو اكتب السؤال.",
  txtCut:"الملف أطول من سؤال، فخدنا أول 600 حرف. عدّل النص قبل ما تسأل.",
  indicative:"إجابة استرشادية: ملخص مبني على النص المنشور، مش رأي ملزم ولا قرار رسمي. الرأي الملزم في حالتك هو رأي مصلحة الضرائب المصرية.",
  srcIntro:"القاعدة اتنسخت من النصوص المنشورة في الجريدة الرسمية وموقع مصلحة الضرائب المصرية. كل مدخل متسجل بمدة سريانه وبتاريخ التحقق اللي اتراجع فيه بنفسه، لأن المداخل بتستند لنسخ مختلفة من النصوص. المدخل اللي اتلغى بيظهر بلون مختلف مع تاريخ انتهاء سريانه بدل ما يتشال، عشان أي حد يشوف إجابة قديمة يعرف إنها بقت قديمة.",
  intro:"أهلاً. أنا مُيَسِّر — بجاوب على أسئلة الضرايب والتيسيرات من نصوص قانونية منشورة بس، وكل إجابة معاها قانونها ومادتها وتاريخ سريانها.\n- لو السؤال مش مغطّى، مش هخمّن: بيتسجل في قائمة تصدير محلية مع وقت السؤال، وتقدر تبعته بنفسك.\n- لو في قانون اتغيّر، ببيّن التاريخ اللي الحكم اتغيّر فيه.\n- نسخة تجريبية: مش منتج رسمي، ومش تابعة لمصلحة الضرائب المصرية ولا معتمدة منها، ومش بديل عنها ولا عن محاسبك."
});
Object.assign(T.en, {
  verified:"Summary of a published text",
  verifiedDef:"The answer is a summary built on the published text in the source card, not a copy of it; the law, the article, the validity date and the link are under the answer.",
  confHigh:"strong match to your question", confMid:"moderate match", confLow:"weak match — check it",
  weakCover:"Words from your question are missing from the entry that matched, so the match is not strong. Check that this is what you meant, or press the Not-my-answer button to log it in the export list.",
  calcPill:"computed from the article",
  statsTotal:"Questions asked", statsNoEntry:"outside coverage",
  privPhone:"The message contains digits shaped like an Egyptian mobile number.", privEmail:"The message contains an email address.",
  privBody:"Muyassir does not process personal data such as a national ID, a tax registration number, a mobile number or an email address, so the question was blocked before it reached the model, before it was stored and before any export. Ask again without it.",
  qTooLong:"That question is too long (600 characters max). Shorten it.",
  badLink:"That link carries a question this app will not use (markup or length), so it was ignored. Type your question in the box.",
  aiStorage:"Actually used on this device: ",
  footAffil:"Muyassir is an independent product. It is not affiliated with, endorsed by, or acting for the Egyptian Tax Authority.",
  legalLink:"About, privacy and terms",
  versionLabel:"Version",
  dataTitle:"My data on this device",
  dataNote:"Everything the app keeps on your device sits in one place: the export list, the review, and the anonymous counter. There is no copy on any server, so clearing browser data loses it. Export it as a file if you need to keep it.",
  dataExport:"Export all my data (JSON)", dataRestore:"Restore from a file", dataClear:"Delete all my data",
  dataClearConfirm:"Sure? This deletes the export list, the review and the counter from this device.",
  dataDone:"Done", dataEmpty:"Nothing stored yet.", dataBad:"That file is not a Muyassir data file.",
  bVerifiedUnit:"entries built on published texts", bAsOfLabel:"Last verified",
  textAsOf:"text as published up to Law",
  ocrNumbers:"numbers read",
  ocrTextLabel:"Text read from the image — edit it before asking",
  txtBtn:"From a text file",
  txtLabel:"Text read from the file — edit it before asking",
  txtNote:"Read from a file on your device; the file itself is never sent anywhere.",
  txtNoText:"The file is empty or holds no readable text.",
  txtErr:"That file could not be read as text. Try a .txt file, or type the question.",
  txtCut:"The file is longer than a question, so the first 600 characters were taken. Edit the text before asking.",
  indicative:"Indicative answer: a summary built on the published text, not a binding opinion or an official ruling. The binding position on your case is the Egyptian Tax Authority's.",
  srcIntro:"The base was copied from texts published in the Official Gazette and on the Egyptian Tax Authority site. Each entry carries its own validity period and the date it was itself checked, because entries rest on different versions of the texts. Repealed entries stay visible with their end date instead of disappearing, so an outdated answer is recognisable as outdated.",
  intro:"Hello. I answer tax and incentive questions from published legal texts only, and every answer carries its law, article and validity date.\n- If a question is not covered, I do not guess: it goes into a local export list with a timestamp, and you can send it yourself.\n- If a rule changed, I show the date it changed.\n- Prototype: not an official product, not affiliated with or endorsed by the Egyptian Tax Authority, and no substitute for it or for your accountant."
});
let LANG = (location.hash.match(/lang=(en|ar)/)||[])[1] || "ar";
/* ---------- register: simplified MSA by default, Egyptian colloquial on request ----------
   The track requires simplified Modern Standard Arabic as the default answer language, with
   colloquial as an option. The colloquial bodies are the entries themselves; the MSA bodies live
   in A_MS below, so both registers carry the same figures and the same articles. */
const REG_KEY = "muyassir.reg";
let REG = (location.hash.match(/reg=(ms|eg)/) || [])[1] || "ms";
try{ const saved = localStorage.getItem(REG_KEY); if(!/reg=/.test(location.hash) && (saved === "ms" || saved === "eg")) REG = saved; }catch(e){}
const t = k => LANG === "en" ? T.en[k] : (REG === "ms" && T_MS[k]) ? T_MS[k] : T.ar[k];
function setReg(r){ REG = (r === "eg") ? "eg" : "ms"; try{ localStorage.setItem(REG_KEY, REG); }catch(e){} }
function arText(e){ return (REG === "ms" && A_MS[e.id]) ? A_MS[e.id] : e.ar.a; }
/* ---------- the new strings this version adds, in both registers and in English ---------- */
Object.assign(T.ar, {
  gWho:"ينطبق على", gDocs:"المستندات المطلوبة", gSteps:"الخطوات",
  regLabel:"لغة الإجابة", regMs:"فصحى مبسطة", regEg:"عامية مصرية",
  regHint:"الإجابة الافتراضية بالفصحى المبسطة. تقدر تبدّلها للعامية المصرية من غير ما يتغير أي رقم أو مادة.",
  voiceBtn:"من مقطع صوتي", voiceConsentBtn:"نزّل أدوات الصوت (52 ميجا)",
  voiceHint:"مقطع صوتي: القراءة بتحصل على جهازك، والمقطع مش بيتبعت لأي مكان.",
  voiceMetered:"تحويل الصوت محتاج تنزيل أدوات قرابة 52 ميجا مرة واحدة. اتصالك مش واي فاي، فمش هينزّلها غير لما توافق.",
  voiceLoading:"بننزّل أدوات الصوت", voiceReading:"بنحوّل الصوت على جهازك",
  voiceExp:"تحويل الصوت تجريبي، وأضعف حاجة فيه الأرقام. راجع النص قبل ما تسأل.",
  voiceDigits:"النص اللي طلع من الصوت فيه أرقام. تحويل الصوت بيغلط في الأرقام أكتر من أي حاجة تانية، فراجع كل رقم وعدّله قبل ما تسأل.",
  voiceConfirm:"راجعت النص والأرقام اللي طلعت من المقطع وعدّلتها.",
  voiceNoText:"مفيش كلام واضح في المقطع.", voiceErr:"حصلت مشكلة في تحويل الصوت. جرّب مقطع أوضح أو اكتب السؤال.",
  voiceLong:"المقطع أطول من دقيقة، وهنحوّل أول دقيقة بس. اقسم السؤال لو أطول من كده.",
  voiceSlow:"التحويل بياخد وقت على الموبايل — استنى شوية.",
  voiceNumbers:"الأرقام اللي اتسمعت"
});
Object.assign(T.en, {
  gWho:"Applies to", gDocs:"Documents required", gSteps:"Steps",
  regLabel:"Answer language", regMs:"Simplified MSA", regEg:"Egyptian colloquial",
  regHint:"Answers are in simplified Modern Standard Arabic by default. Switching to Egyptian colloquial changes no figure and no article.",
  voiceBtn:"From a voice clip", voiceConsentBtn:"Download the voice tools (52 MB)",
  voiceHint:"Voice clip: the transcription happens on your device and the clip is never sent anywhere.",
  voiceMetered:"Transcribing voice needs a one-time download of about 52 MB. You are not on wifi, so it will not download unless you agree.",
  voiceLoading:"Downloading the voice tools", voiceReading:"Transcribing on your device",
  voiceExp:"Voice transcription is experimental, and digits are its weakest part. Check the text before you ask.",
  voiceDigits:"This transcript contains numbers. Transcription is least accurate on digits, so check and fix every number before you ask.",
  voiceConfirm:"I checked and corrected the text and numbers from the clip.",
  voiceNoText:"No clear speech was found in the clip.", voiceErr:"Something went wrong transcribing the clip. Try a clearer recording or type the question.",
  voiceLong:"The clip is longer than a minute, so only the first minute is transcribed. Split a longer question.",
  voiceSlow:"Transcription takes a while on a phone - give it a moment.",
  voiceNumbers:"numbers heard"
});
/* ---------- MSA overrides for the interface strings that were written colloquially ---------- */
const T_MS = {
  sub:"مساعد التيسيرات الضريبية — كل إجابة مربوطة بنص قانوني منشور وتاريخ سريان",
  sideNote:"يجيب النظام من قاعدة معرفة منسوخة يدويًا من نصوص منشورة، ولا يولّد نصًا قانونيًا من عنده. وكل سؤال خارج التغطية يُسجل في قائمة تصدير محلية بدل أن يخمّن.",
  sideTry:"جرّب هذه", sideGap:"حالات مقصودة للعرض",
  gapNote:"اسأل سؤالًا خارج التغطية أو عن قانون أُلغي، ولاحظ الفرق بين الإجابة الموثقة والتحويل.",
  confHigh:"مطابقة قوية للسؤال", confMid:"مطابقة متوسطة",
  declineT:"لا توجد إجابة موثقة لهذا السؤال",
  declineBody:"قاعدة المعرفة تضم 24 مدخلًا موثقًا فقط، وهذا السؤال خارجها. لن أخمّن ولن أؤلّف نصًا قانونيًا.",
  declineMaybe:"قد تقصد أحد هذه:", declineNote:"ما يحدث هنا تصدير محلي على جهازك: يُسجل السؤال في تبويب «تصدير الأسئلة» عندك فقط، ولا إرسال تلقائي ولا طابور موظفين متصل. وإذا قررت إرساله فأنت تختار المستلم وتضغط إرسال من بريدك أو واتساب.",
  clarifyT:"السؤال ينطبق على أكثر من مدخل — أيها تقصد؟",
  privNote:"لا تكتب رقمًا قوميًا ولا رقم تسجيل ضريبي ولا أي بيانات شخصية — التطبيق يرفض الأسئلة التي تحوي أرقامًا كهذه.",
  privBody:"مُيَسِّر لا يعالج بيانات شخصية مثل الرقم القومي أو رقم التسجيل الضريبي أو رقم الموبايل أو البريد، فحُجب السؤال قبل أن يصل إلى الموديل أو يُسجل أو يُصدَّر. اكتب سؤالك دون هذه البيانات.",
  hoIntro:"الأسئلة التي لا يجد لها مُيَسِّر إجابة موثقة تُسجل هنا على جهازك في قائمة تصدير تتحكم فيها أنت — لا طابور موظفين ولا اتصال بسيرفر. يمكنك تنزيلها أو إرسالها بنفسك.",
  hoEmpty:"لا أسئلة محوّلة حتى الآن.",
  hoSendNote:"المستلم تختاره أنت: محاسبك أو مكتب الضرائب الذي تتعامل معه. والتطبيق لا يرسل شيئًا إلى أي سيرفر؛ الإرسال يحدث من بريدك أو واتساب عندما تضغط أنت.",
  ocrHint:"قراءة الصور تجريبية: اقرأ سؤالًا من صورة أو لقطة شاشة — القراءة تحدث على جهازك، والصورة لا تُرسل إلى أي مكان.",
  ocrMetered:"قراءة الصور تحتاج تنزيل أدوات قرابة 15 ميجا مرة واحدة. اتصالك ليس واي فاي، فلن تُنزَّل إلا بموافقتك.",
  ocrLoading:"جارٍ تنزيل أدوات القراءة", ocrReading:"جارٍ قراءة الصورة على جهازك",
  ocrExp:"قراءة الصور تجريبية، وأدق ما فيها ما زال النص المكتوب. راجع النص الناتج قبل أن تسأل.",
  ocrDigits:"هذا النص ضمّ أرقامًا عربية فحُوّلت إلى أرقام إنجليزية (0-9). قراءة الأرقام من الصور غير دقيقة، فراجع كل رقم وعدّله قبل أن تسأل.",
  ocrConfirm:"راجعت الأرقام في النص وعدّلتها. (في اختبارنا قرأ القارئ ٨٠٠ كـ «00/» و١٠ كـ «٠١»، فالأرقام أضعف ما فيه.)",
  ocrNoText:"لا يوجد نص واضح في الصورة.", ocrErr:"حدثت مشكلة في قراءة الصورة. جرّب صورة أوضح أو اكتب السؤال.",
  revIntro:"يفتح الموظف هنا ملف التصدير الذي نزّله الممول، ويحدد حالة كل سؤال، ويرفق إجابة موثقة من قاعدة المعرفة، ويكتب ملاحظته، ثم ينزّل ملف الرد. ويفتح الممول الملف نفسه من تبويب «تصدير الأسئلة» فيرى الإجابة بسندها. كل ذلك على الجهاز — لا سيرفر.",
  revNoServer:"الطابور مشترك بتبادل الملف: كل موظف يفتح نسخة، ويستلم ويجيب ويكتب ملاحظته، ثم يُدمج الملف مع نسخة زميله دون أن يضيع استلام أو سطر من سجل التغييرات. وما يزال محتاجًا إلى سيرفر: أن يرى كل منهما عمل الآخر في اللحظة نفسها، وإشعار الممول بوصول الرد، وتسجيل دخول متحقق منه لا مجرد اسم مكتوب على الجهاز.",
  statsLocalOnly:"هذا العدّاد على هذا الجهاز فقط، مجهول ولا يحوي نص السؤال. يمكنك تصديره ودمج ملفات أجهزة أخرى هنا.",
  intro:"أهلًا. أنا مُيَسِّر — أجيب عن أسئلة الضرائب والتيسيرات من نصوص قانونية منشورة فقط، وكل إجابة معها قانونها ومادتها وتاريخ سريانها.\n- إذا لم يكن السؤال مغطى فلن أخمّن: يُسجل في قائمة تصدير محلية مع وقت السؤال، ويمكنك إرساله بنفسك.\n- وإذا تغيّر قانون بيّنت التاريخ الذي تغيّر فيه الحكم.\n- نسخة تجريبية: ليست منتجًا رسميًا، ولا تابعة لمصلحة الضرائب المصرية ولا معتمدة منها، وليست بديلًا عنها ولا عن محاسبك.",
  foot1:"يجيب مُيَسِّر من نصوص قانونية منشورة فقط، وكل إجابة معها قانونها ومادتها وتاريخ سريانها. والنظام ليس استشارة ضريبية وليس بديلًا عن مصلحة الضرائب المصرية؛ والمبلغ النهائي المستحق يتحدد على إقرارك وفي مأموريتك.",
  calcNote:"الحاسبة لا تفسّر قانونًا، بل تطبق الأرقام المنشورة في المواد المذكورة تحت كل حاسبة: شرائح المادة 8، ونسب المادة 10 من القانون 6 لسنة 2025، وسعر المادة 3 من قانون القيمة المضافة. وكل بند غير داخل في الحساب مذكور تحت كل نتيجة لتعرف حدود الرقم.",
  calcSide:"السؤال المتكرر من أصحاب المشروعات الصغيرة ليس «ما القانون؟» بل «كم عليّ؟». والحاسبة تربط الرقم بالنص، فيتأكد الممول أو الموظف من مصدر كل خانة.",
  srcIntro:"نُسخت القاعدة من النصوص المنشورة في الجريدة الرسمية وموقع مصلحة الضرائب المصرية. وكل مدخل مسجل بمدة سريانه وبتاريخ التحقق الذي روجع فيه، لأن المداخل تستند إلى نسخ مختلفة من النصوص. والمدخل الملغى يظهر بلون مختلف مع تاريخ انتهاء سريانه بدل أن يُحذف.",
  notMineWhy:"الإجابة الموثقة التي ظهرت لا تطابق سؤالي.",
  ex1:"ضريبة مشروع صغير حجم أعماله 800 ألف",
  ph:"اسأل عن ضريبة أو حافز… مثال: ضريبة مشروع صغير حجم أعماله 800 ألف"
};

/* MSA bodies (register "ms"). Same figures, same articles, same limits as the colloquial body. */
const A_MS = {
"salary-brackets":"تُحسب ضريبة المرتبات على صافي الدخل السنوي بعد الإعفاء الشخصي، وتُطبَّق الشرائح بالتدريج لا كنسبة واحدة على كل المبلغ.\n- الإعفاء الشخصي: 20,000 جنيه سنويًا (المادة 13 بند 1).\n- من 1 إلى 40,000 جنيه: 0%.\n- من 40,000 إلى 55,000: 10%.\n- من 55,000 إلى 70,000: 15%.\n- من 70,000 إلى 200,000: 20%.\n- من 200,000 إلى 400,000: 22.5%.\n- أكثر من 400,000: 25%، ولمن يزيد دخله على 1,200,000: 27.5% على الزيادة.\n- يُقرَّب صافي الدخل السنوي إلى أقرب 10 جنيهات أدنى.\nملاحظة: فوق 600,000 جنيه صافي دخل، تنتقل المادة 8 إلى جدول آخر: لكل شريحة دخل عمود يخصم الشرائح الأدنى تدريجيًا، وفوق 1,200,000 تكون الزيادة بنسبة 27.5%. الحاسبة هنا تعمل حتى 600,000 جنيه، وفوق ذلك تسأل بدل أن تضع رقمًا.",
"annual-return":"يُقدَّم الإقرار السنوي قبل أول أبريل من السنة التالية لانتهاء الفترة الضريبية للأشخاص الطبيعيين، وقبل أول مايو أو خلال أربعة أشهر من نهاية السنة المالية للأشخاص الاعتبارية.\n- فترة 2026 (1 يناير – 31 ديسمبر 2026): آخر موعد للأفراد 31 مارس 2027، وللشركة التي تنتهي سنتها المالية في 31 ديسمبر 30 أبريل 2027.\n- لا إقرار مطلوب إذا كان الدخل مرتبات فقط، أو إيرادات ثروة عقارية في حدود الشريحة المعفاة، أو كليهما معًا في هذا الحد.\n- يُقدَّم الإقرار على النموذج المعد (نموذج 27 للأفراد) عبر البوابة الإلكترونية للمصلحة.",
"payroll-declaration":"على أصحاب الأعمال والملتزمين بدفع إيرادات خاضعة للضريبة على المرتبات، بمن فيهم الشركات والمشروعات، تقديم إقرار ربع سنوي (المادة 31 بند ب من قانون الإجراءات الضريبية الموحد).\n- يُقدَّم الإقرار على النموذج رقم (4 مرتبات) عبر البوابة الإلكترونية للمصلحة، ويبيّن عدد العاملين وبياناتهم كاملة وإجمالي المرتبات المنصرفة خلال الأشهر الثلاثة السابقة، ومعه ما يفيد سداد الضريبة المستحقة وفقًا للائحة التنفيذية.\n- صاحب العمل مسؤول مسؤولية كاملة عما يقدمه، ويسجل على البوابة ويحصل على كلمة مرور.\n- المواعيد التفصيلية للسداد الشهري وطريقة حساب الخصم لكل شهر ترجع إلى اللائحة والقرارات المنفذة؛ ومن يحتاج تاريخًا محددًا لشهر معيّن يُحوَّل إلى موظف.",
"sme-simplified":"يجوز للمشروعات التي لا يزيد حجم أعمالها السنوي على 20 مليون جنيه، بما فيها الأنشطة المهنية المسجلة وغير المسجلة، أن تطلب الاستفادة من القانون 6 لسنة 2025، وتكون ضريبة الدخل نسبة من حجم الأعمال لا من الربح:\n- أقل من 500 ألف جنيه: 0.4%.\n- من 500 ألف إلى أقل من 2 مليون: 0.5%.\n- من 2 مليون إلى أقل من 3 مليون: 0.75%.\n- من 3 مليون إلى أقل من 10 مليون: 1%.\n- من 10 مليون إلى 20 مليون: 1.5%.\nومعه: لا خصم ولا دفعات مقدمة تحت حساب الضريبة (م 11)، وإقرار سنوي على نموذج مستقل وإقرار القيمة المضافة كل ثلاثة أشهر (م 12)، وإعفاء من إمساك الدفاتر مع الالتزام بالنظم المبسطة (م 13)، وإعفاء من رسم تنمية الموارد المالية وضريبة الدمغة ورسوم التوثيق لعقود التأسيس (م 7)، وإعفاء الأرباح الرأسمالية على التصرف في الأصول الثابتة (م 8)، وعدم خضوع توزيعات الأرباح لضريبة التوزيعات (م 9).\n- شرط الاستفادة: تقديم الإقرارات في مواعيدها والانضمام إلى منظومة الفاتورة أو الإيصال الإلكتروني (م 3)، ولا يجوز العدول قبل خمس سنوات (م 5).\n- مستثنى: أنشطة الاستشارات المهنية التي تحصل على 90% من أعمالها على الأقل من شخص أو شخصين، وتقسيم النشاط بغير مبرر اقتصادي (م 4).\n- إذا تجاوز حجم الأعمال 20 مليون جنيه بنسبة لا تزيد على 20% مرة واحدة، تبقى النسبة 1.5%، وإذا زادت النسبة أو تكرر التجاوز تنتهي الاستفادة من السنة التالية.",
"sme-old-flat":"كان النظام السابق يحدد مبلغ ضريبة قطعيًا حسب حجم الأعمال: 1,000 جنيه لأقل من 250 ألفًا، و2,500 جنيه من 250 ألفًا إلى أقل من 500 ألف، و5,000 جنيه من 500 ألف إلى أقل من مليون.\nوكان ذلك في المواد 85 و86 و87 والمواد 93–99 من قانون تنمية المشروعات 152 لسنة 2020، وأُلغيت بالمادة 15 من القانون 6 لسنة 2025 الذي يعمل من 1 مارس 2025. أي أن المبالغ القطعية لم تعد سارية من ذلك التاريخ، وينطبق نص القانون 6 لسنة 2025 على حجم الأعمال متى طلب المشروع الاستفادة.\nوللفترات السابقة معالجة انتقالية في المادة الرابعة من القانون 151 لسنة 2026 تربط الضرائب غير النهائية للمنشآت التي يقل رقم أعمالها عن 10 مليون جنيه عن الفترات الضريبية التي تبدأ من 1 يناير 2023 حتى ما قبل مارس 2025 (لا من 2022، وقد صُحّح هذا التاريخ باستدراك الجريدة الرسمية عدد 32 مكرر في 8 أغسطس 2026). وليست الأرقام كلها قطعية: فالمشروعات التي يصل حجم أعمالها إلى مليون جنيه تُحاسب بالمبالغ القطعية السابقة (1,000 / 2,500 / 5,000)، والتي بين مليون و10 مليون تُحاسب بنسبة من حجم الأعمال: 0.5% من مليون إلى أقل من 2 مليون، و0.75% من 2 إلى أقل من 3 مليون، و1% من 3 إلى 10 مليون. أي أن سؤال ضريبة 2023 يختلف عن سؤال ضريبة 2026.",
"settle-unregistered":"صدر القانون 5 لسنة 2025 لمن يزاول نشاطًا دون تسجيل ضريبي، وبدأ سريانه في 13 فبراير 2025، أي اليوم التالي لنشره في الجريدة الرسمية عدد 6 مكرر (و) بتاريخ 12 فبراير 2025 (م 11).\n- م 2: لا محاسبة ضريبية لغير المسجلين عن الفترات السابقة على 13 فبراير 2025 (ضريبة دخل، وقيمة مضافة، ودمغة، ورسم تنمية موارد مالية)، ويُحسب هذا التاريخ بداية لمزاولة النشاط حكمًا في تطبيق قانوني الدخل والقيمة المضافة. بشروط: تقديم طلب التسجيل خلال ثلاثة أشهر من تاريخ العمل بالقانون، وألا تكون المصلحة قد بدأت إجراءات ضد طالب التسجيل قبل ذلك التاريخ، وتقديم كل مستندات التسجيل على المنظومات الإلكترونية.\n- م 3: من لم يقدم إقرارات عن أي فترة من 2020 حتى ما قبل 13 فبراير 2025 يجوز له تقديمها، ومن قدم يجوز له تقديم إقرارات معدلة، دون مقابل تأخير ولا ضريبة إضافية عن الفترة بين الإقرار الأصلي والمعدل، بشرط التقديم خلال ستة أشهر من تاريخ العمل بالقانون.\n- م 4–7 (وكلها عن فترات انتهت قبل 1 يناير 2020): من كان لديه فحص تقديري جاز له طلب إنهاء المنازعة مقابل 30% من الضريبة المستحقة بواقع الإقرار المقدم، أو قيمة الضريبة بواقع آخر اتفاق سابق مضافًا إليها 40% في حالات عدم تقديم الإقرار أو تقديمه بغير ضريبة مستحقة أو منتهيًا بخسائر؛ ومن كان لديه فحص جاز له طلب إنهاء المنازعة مقابل التجاوز عن 100% من مقابل التأخير والضريبة الإضافية والمبالغ الإضافية بشرط سداد أصل دين الضريبة كاملًا خلال ثلاثة أشهر من تقديم الطلب. وكان ذلك كله مشروطًا بتقديم الطلب في الميعاد أدناه، ولم يعد متاحًا الآن.\nالمواعيد: ثلاثة أشهر من 13 فبراير 2025، مُدّت مرة واحدة بقرار وزير المالية 167 لسنة 2025 ثلاثة أشهر أخرى، من 13 مايو 2025 إلى 12 أغسطس 2025، وشمل القرار ميعاد طلب التسجيل في م 2 وميعاد طلبات إنهاء المنازعة في م 6. ولا يسمح القانون بمد آخر.\nأي أن المواعيد أُغلقت: من سجل وسوّى في الميعاد ثبت حقه، ومن لم يدخل في الميعاد لم يبقَ له نصيب من هذا القانون. وتنص المادة 8 على أن إنهاء المنازعة لا يرد ما دُفع سابقًا.\nويبقى مفتوحًا: الانضمام إلى النظام المبسط بالقانون 6 لسنة 2025 (حجم أعمال حتى 20 مليون جنيه) بلا مدة، والنسب المخفضة تبدأ من تاريخ الانضمام، أما العفو عن الفترات السابقة على الانضمام فكان مشروطًا بالتسجيل حتى 12 أغسطس 2025، وهو غير متاح الآن.",
"corporate-rate":"السعر العام على صافي أرباح الأشخاص الاعتبارية 22.5% من صافي الأرباح السنوية، ويُقرَّب وعاء الضريبة إلى أقرب 10 جنيهات أدنى (المادة 49).\n- استثناءات بسعر 40%: هيئة قناة السويس، والهيئة المصرية العامة للبترول، والبنك المركزي.\n- شركات البحث عن البترول والغاز وإنتاجها: 40.55%.\n- وإذا كانت الشركة داخل النظام المبسط بالقانون 6 لسنة 2025، فالضريبة نسبة من حجم الأعمال لا 22.5% على الربح.",
"vat-rate":"السعر العام 14% على السلع والخدمات (من العام المالي 2017/2018، وكان 13% في 2016/2017).\n- استثناء: 5% على الآلات والمعدات المستخدمة في إنتاج سلعة أو أداء خدمة، ما عدا الأتوبيسات وسيارات الركوب، والأجهزة المستخدمة في الأغراض الطبية في حكمها.\n- التصدير: صفر% بشروط وأوضاع اللائحة التنفيذية.\n- وفي الجدول المرافق للقانون سلع وخدمات بسعر خاص (ضريبة الجدول)، فيجب مراجعة بندها قبل الحساب.",
"vat-machinery-postponement":"أضاف القانون 149 لسنة 2026 مادة 28 مكررًا إلى قانون القيمة المضافة 67 لسنة 2016: يُعلَّق أداء الضريبة المستحقة على الآلات والمعدات والأجهزة الطبية الواردة من الخارج أو المشتراة من السوق المحلية للمصانع والوحدات الإنتاجية لاستخدامها في الإنتاج الصناعي، لمدة سنة من تاريخ الإفراج عنها جمركيًا أو الشراء من السوق المحلية.\n- للمصلحة مد المدة لأسباب مبررة تقبلها، لمدة أو مدد أخرى بحد أقصى ثلاث سنوات في مجموعها.\n- وإذا ثبت للمصلحة أنها استُخدمت في الإنتاج الصناعي خلال هذه المدة، أُعفيت من الضريبة.\n- وفي هذه الحالة يُحظر على المنتج الصناعي التصرف فيها في غير الأغراض التي أُعفيت من أجلها خلال الخمس سنوات التالية للإعفاء، قبل إخطار المصلحة وسداد الضريبة المستحقة على حالتها وقيمتها والفئة السارية في تاريخ السداد.\n- وإذا انقضت المدة دون استخدام في الإنتاج الصناعي، وجبت الضريبة والضريبة الإضافية من تاريخ الإفراج الجمركي أو الشراء حتى تاريخ السداد.\n- والأجهزة المستخدمة في الأغراض الطبية في حكم الأجهزة الطبية في تطبيق المادة.\n- والسعر المطبق أصلًا 5% على الآلات والمعدات والأجهزة الطبية المستخدمة في إنتاج سلعة أو أداء خدمة، ما عدا الأتوبيسات وسيارات الركوب (م 3/1).\nملاحظة: تحدد اللائحة التنفيذية القواعد والإجراءات التفصيلية.",
"vat-refund-balance":"يجوز طلب استرداد الرصيد الدائن (الضريبة المدفوعة بالزيادة على المستحق) بعد مرور أكثر من أربع فترات ضريبية متتالية عليه (م 30 — الفقرة الأولى — بند 3 من قانون القيمة المضافة 67 لسنة 2016، كما استُبدل بالقانون 149 لسنة 2026).\n- استثناء: رصيد المكلفين من المشروعات الخاضعة لقانون 6 لسنة 2025 (التي لا يتجاوز حجم أعمالها السنوي 20 مليون جنيه) يكفي لاسترداده مرور أكثر من ثلاثة أشهر عليه.\n- أي أن ميعاد استرداد رصيد المشروع الصغير الداخل في هذا القانون أقصر من غيره.\nملاحظة: المستندات وإجراءات طلب الاسترداد التفصيلية في قرارات الوزير واللائحة.",
"vat-registration":"إذا بلغ إجمالي مبيعاتك من السلع والخدمات الخاضعة للضريبة والمعفاة منها 500 ألف جنيه خلال اثني عشر شهرًا، وجب التقدم إلى المصلحة بطلب تسجيل خلال 30 يومًا من تاريخ بلوغ الحد.\n- المستورد والمصدر ووكيل التوزيع يسجل مهما كان حجم معاملاته.\n- والشخص الطبيعي غير الممارس لنشاط بيع سلعة أو أداء خدمة غير ملزم بالتسجيل إذا بلغ الحد.\n- ويجوز بقرار من الوزير تعديل حد التسجيل.",
"dividends":"تخضع توزيعات الأرباح لضريبة 10% دون خصم أي تكاليف، وتنزل إلى 5% إذا كانت الأوراق المالية مقيدة في بورصة الأوراق المالية المصرية (المادة 56 مكررًا كما استُبدلت بالقانون 151 لسنة 2026).\n- التوزيعات في صورة أسهم مجانية غير خاضعة.\n- ويحجز الموزع الضريبة ويوردها إلى الإدارة المركزية للخصم والتحصيل خلال خمسة أيام عمل من بداية الشهر التالي لشهر التحصيل.\n- وتُعد أرباح المنشأة الدائمة لغير المقيم موزعة حكمًا خلال 60 يومًا من ختام السنة المالية.",
"realestate":"من 29 يوليو 2026 أُقرت ضريبة 2.5% على إجمالي قيمة التصرف في العقارات المبنية أو الأراضي المعدة للبناء، مهما تعددت التصرفات، سواء كانت العقود مشهرة أو غير مشهرة (قانون 151 لسنة 2026، المادة 42 — وردت في النص المنشور برقم 43 وصُحّح ترقيمها باستدراك الجريدة الرسمية عدد 32 مكرر في 8 أغسطس 2026).\n- الخاضع للضريبة: البيع أو الوصية أو التبرع أو الهبة لغير الأصول والأزواج والفروع، أو تقرير حق انتفاع، أو تأجير لمدة تزيد على 50 سنة. أما التصرف للأصول أو الأزواج أو الفروع فغير خاضع.\n- وتسري على تصرف الوارث في العقارات التي آلت إليه بالميراث.\n- ويلتزم بها المتصرف خلال 60 يومًا من تاريخ التصرف، ويسري مقابل التأخير من اليوم التالي لانتهاء المدة.\n- غير خاضع: البيوع الجبرية الإدارية أو القضائية، ونزع الملكية للمنفعة العامة أو للتحسين، والتبرع للحكومة ووحدات الإدارة المحلية والأشخاص الاعتبارية العامة والمشروعات ذات النفع العام. والقرى مستثناة.\n- وتقديم العقار حصة عينية في شركة مساهمة مستثنى بشرط عدم التصرف في الأسهم المقابلة خمس سنوات.\n- وتُحدد القيمة بما هو مدرج بعقد التصرف، والعبء على المصلحة إذا لم يكن ملتزمًا بالقيمة.",
"investment":"للمشروعات التي تقام بعد العمل بالقانون وتتفق مع الخريطة الاستثمارية حافز استثماري يُخصم من صافي الأرباح الخاضعة للضريبة:\n- القطاع (أ) — المناطق الأكثر احتياجًا للتنمية: خصم 50% من التكاليف الاستثمارية.\n- القطاع (ب) — باقي الجمهورية لأنشطة محددة، منها المشروعات المتوسطة والصغيرة وكثيفة العمالة والطاقة الجديدة والمتجددة والمشروعات التصديرية وصناعات محددة: خصم 30%.\n- ولا يزيد الحافز على 80% من رأس المال المدفوع حتى بدء النشاط، ولا تزيد مدة الخصم على سبع سنوات من بدء مزاولة النشاط.\n- بشرط: شركة أو منشأة جديدة تُؤسس خلال ثلاث سنوات من العمل باللائحة (يجوز مدها لمدد مجموعها تسع سنوات)، وحسابات منتظمة، وعدم استخدام أصول منشأة قائمة أو تصفيتها من أجل المشروع الجديد.\n- وفي المادة 11 مكررًا حافز نقدي من 35% إلى 55% من الضريبة المسددة لأنشطة صناعية تحددها قرارات مجلس الوزراء، بشرط تمويل بالنقد الأجنبي من الخارج بنسبة 50% على الأقل وبدء النشاط خلال ست سنوات.",
"tax-card":"تصدر مأمورية الضرائب البطاقة الضريبية للممول المسجل خلال خمسة أيام عمل من الطلب، ومدة سريانها خمس سنوات من تاريخ الإصدار، وللممول حق التجديد أو استخراج بدل فاقد أو تالف.\n- ولا تتعامل معه جهة حكومية أو غير حكومية إلا بالبطاقة الضريبية أو شهادة التسجيل، وقد أصبحت البطاقة ضمن إجراءات التأسيس أو الترخيص بمزاولة النشاط أو تجديده.\n- وتُصدر شهادة التسجيل خلال خمسة أيام عمل من التسجيل.\n- ومن 29 يوليو 2026 (القانون 150 لسنة 2026) صار للمصلحة أن تمنح، بناءً على طلب الممول، بطاقة ضريبية مؤقتة لمدة ثمانية أشهر لأغراض استكمال إجراءات تأسيس النشاط وترخيصه (المادة 27 مكررًا). ولا يجوز استخدام البطاقة المؤقتة في إصدار فواتير أو إيصالات إلكترونية، وتُوفى المستحقات للمصلحة خلال مدة سريانها من تاريخ انتهاء صلاحيتها.",
"einvoice":"يستحق الممول من الأشخاص الطبيعيين حافزًا لا يجاوز 5% من الضريبة المستحقة سنويًا إذا قدم فواتير وإيصالات إلكترونية (المادة 149، سارية من 16 يونيو 2023 بالقانون 30 لسنة 2023).\n- ويصدر وزير المالية الضوابط والإجراءات التنفيذية، فالنسبة الفعلية وطريقة الصرف يتحددان بالقرار.\n- ومن القانون نفسه: يجب تأييد التكاليف والمصروفات بفاتورة إلكترونية من يوليو 2023، وبإيصال إلكتروني من يناير 2025، ويجوز للوزير مد المهلتين سنة.",
"objection":"إذا أُخطرت المصلحة بربط الضريبة تقديرًا أو تعديلًا، جاز الاعتراض عليه خلال 30 يومًا من تاريخ العلم به (المادة 55).\n- ويُقدَّم الاعتراض على النموذج المعد، أصلًا وثلاث صور، إلى المأمورية المختصة أو عبر المنظومة الإلكترونية للمصلحة، ويجب أن يشتمل على كل أوجه الخلاف وأسبابها الموضوعية؛ والاعتراض الذي لا يبين أوجه الخلاف لا يُعد اعتراضًا (المادة 56).\n- وتحيله المأمورية إلى اللجنة الداخلية المختصة، التي تحدد جلسة خلال 30 يومًا من تقديمه وتُخطرك بخطاب مسجل أو بوسيلة إلكترونية لها حجية في الإثبات.\n- وترسل المأمورية الملف والأوراق والمستندات ومذكرة بالرد خلال 15 يومًا، وتفصل اللجنة خلال 60 يومًا من استلام الملف والمذكرة، ويجوز مدها مرة واحدة لمدة مماثلة إذا كانت الأسباب جدية.\n- وإذا وُقع الحجز، جاز الطعن في قرار المصلحة أو قرار اللجنة خلال 60 يومًا من تاريخ توقيع الحجز.\n- والثلاثون يومًا ميعاد سقوط: فالاعتراض الذي لا يُقدَّم في موعده يجعل الربط نهائيًا.\nملاحظة: النماذج والقرارات المنظمة للاعتراضات تتغير، فتحقق من أي تاريخ في ملفك مع مأموريتك أو محاسبك.",
"tax-refund":"إذا دفعت ضريبة أكثر من المستحق، وجب على المصلحة ردها في الحالات التي يحددها قانون الضريبة، ويكون الرد خلال 45 يومًا من طلب رد مشفوع بالمستندات التي يوجبها القانون (المادة 53).\n- وإذا تأخر الرد عن 45 يومًا، استحق مقابل تأخير يُحسب على الرصيد الدائن بسعر الائتمان والخصم المعلن من البنك المركزي في أول يناير السابق لاستحقاق الرد مضافًا إليه 2%، دون كسور الشهر والجنيه، وفقًا لقواعد تصدر بقرار من الوزير.\n- وإذا زادت الضريبة المحتجزة أو المحصلة على المستحق بإقرارك، يُخصم الزائد من مستحقات سابقة، وإذا لم توجد، ردته المصلحة إلا إذا طلبت كتابةً إبقاءه لمواجهة مستحقات مستقبلية (المادة 32).\nملاحظة: خطوات ومستندات طلب الرد التفصيلية في قرارات الوزير؛ ولملف قديم أو كبير يُحوَّل السؤال إلى موظف.",
"assessment-limit":"لا يجوز للمصلحة أن تُقدّر الضريبة أو تعدلها بعد مضي خمس سنوات من نهاية المدة التي يحددها القانون لتقديم الإقرار عن تلك الفترة الضريبية، وتكون المدة ست سنوات في حالات التهرب (المادة 44).\n- وتنقطع المدة بأي سبب من الأسباب الواردة في القانون المدني، أو بإخطار بربط الضريبة، أو بتنبيه الممول بالسداد، أو بالإحالة إلى لجان الطعن.\n- أي أن الفترة الضريبية التي انقضت مدتها دون تقدير أو إخطار أو تنبيه أو إحالة لا يجوز للمصلحة تقديرها بعدها.\nملاحظة: تسري المدة من نهاية مدة تقديم الإقرار عن تلك الفترة لا من الفترة نفسها؛ وإذا كان الملف يشمل إخطارات سابقة فتحقق من التواريخ مع مأموريتك.",
"no-dues":"يجوز لك أن تطلب من المصلحة شهادة بأنه لا مستحقات عليك، وعليها إصدارها خلال 40 يومًا من الطلب بعد التحقق من عدم وجود مستحقات (المادة 50).\n- وتجري المقاصة بقوة القانون بين ما هو مستحق لك وما هو مستحق عليك بمقتضى أي قانون ضريبي تطبقه المصلحة أو أي جهة إدارية تابعة لوزارة المالية.\n- ولا يجوز للوحدات الحكومية ووحدات الإدارة المحلية والهيئات العامة وشركات القطاع العام وشركات قطاع الأعمال العام أن تصرف لك أي مبالغ قبل التحقق من عدم وجود مستحقات ضريبية أو غيرها عليك.\n- أي أنه إذا كانت هناك مستحقات لا تُصدر الشهادة حتى تُسدد أو تُقاص، فهي إثبات لعدم وجود مستحقات وليست طريقًا للتهرب من السداد.",
"dispute-settlement":"إذا كان بينك وبين المصلحة نزاع — أمام محاكم أي درجة، أو لجان الطعن أو التوفيق أو التظلم — جاز إنهاؤه بالاتفاق بدل التقاضي، والمهلة مفتوحة حتى 31 ديسمبر 2026.\n- جدّد القانون 152 لسنة 2026 العمل بالقانون 79 لسنة 2016 (إنهاء المنازعات الضريبية) حتى 31 ديسمبر 2026، وتستمر اللجان المشكلة بمقتضاه: تنظر الطلبات التي لم يُفصل فيها وتقبل طلبات جديدة حتى ذلك التاريخ.\n- ويُقدَّم الطلب إلى المصلحة على النموذج الذي يحدده وزير المالية، مبينًا فيه موضوع النزاع ورقم الدعوى أو طلب التوفيق أو التظلم أو الطعن وأسبابه، ومشفوعًا بصور المستندات المؤيدة.\n- وتقيده المصلحة وتحيله إلى اللجنة خلال أسبوع على الأكثر، وتفصل اللجنة خلال 30 يومًا على الأكثر في جدية الطلب، ثم يُخطر بذلك المحكمة أو اللجنة.\n- ويوقف الإخطار الدعوى أو الطعن بقوة القانون ثلاثة أشهر من اليوم التالي لانتهاء مدة الخمسة أيام، ويتجدد تلقائيًا ثلاثة أشهر أخرى إلا إذا أخطرت المصلحة بعدم الوصول إلى اتفاق.\n- وتصدر اللجنة توصية تُعرض عليك خلال خمسة أيام، وإذا قبلتها كتابةً خلال الخمسة أيام التالية أُثبتت في محضر يُعرض على وزير المالية أو من يفوضه، ويكون لها بعد الاعتماد قوة السند التنفيذي ويُنهى النزاع بقوة القانون. وإذا رفضت أو لم ترد، تستأنف الدعوى سيرها.\n- ويجب أن يكون النزاع ناشئًا عن تطبيق القوانين التي تختص بها المصلحة: ضريبة الدخل والقيمة المضافة وغيرها، والضريبة العقارية.\nملاحظة: هذا إنهاء لنزاع قائم بالاتفاق، وليس مدًا لميعاد الاعتراض، ولا ينص النص على إعفاء تلقائي من الغرامات — الشروط تأتي من توصية اللجنة وقواعد وزير المالية.",
"listed-shares":"من 29 يوليو 2026 (القانون 151 لسنة 2026) تُعفى الأرباح الرأسمالية من التصرف في الأوراق المالية المقيدة في بورصة الأوراق المالية المصرية من ضريبة الدخل (المادة 50 بند 7 المضافة).\n- ويشمل الإعفاء الأرباح الرأسمالية من التصرف في الأوراق المالية المقيدة، مع عوائد السندات غير الحكومية المقيدة في البورصات المصرية.\n- ولا يجوز خصم الخسائر من هذا التصرف من الأرباح ولا ترحيلها لسنوات تالية (المادة 31 بند 7).\n- والاستثناء: إذا ترتب على التصرف في الأوراق المالية المقيدة شطب أسهم الشركة من البورصة، خرجت هذه الأرباح عن الإعفاء.\n- وللفترات السابقة: تجاوز القانون نفسه عن ضريبة الأرباح الرأسمالية المستحقة على التصرف في الأسهم المقيدة بين 16 يونيو 2023 و29 يوليو 2026 (المادة 5)، فما لم يُسدد عن تلك الفترة يكون متجاوزًا عنه.\nملاحظة: هذا خاص بالأوراق المالية المقيدة في البورصة فقط. أما التصرف في أسهم أو حصص شركة غير مقيدة فله حكم آخر وليس داخل هذا المدخل، ودمغة تنفيذ التداول نفسه منفصلة (انظر مدخل دمغة تداولات البورصة).",
"egx-stamp":"من 29 يوليو 2026 تُفرض دمغة على إجمالي عمليات بيع الأوراق المالية المقيدة في بورصة الأوراق المالية المصرية دون خصم أي تكاليف، باستثناء مستندات صناديق الاستثمار المقيدة في البورصة (المادة 83 مكررًا من قانون ضريبة الدمغة 111 لسنة 1980 كما استُبدلت بالقانون 153 لسنة 2026).\n- ويتحملها البائع والمشتري معًا: 0.5 في الألف على المشتري و0.5 في الألف على البائع، أو 0.25 في الألف على كل منهما إذا وقع الشراء والبيع في اليوم نفسه.\n- ولا تسري على العمليات التي تنفذها الشركات المرخص لها كصانع سوق معتمد وفقًا لقانون سوق رأس المال 95 لسنة 1992.\n- ويحجز الجهة القائمة على تسوية البيع الدمغة وتوردها إلى المأمورية المختصة خلال خمسة أيام من بداية الشهر التالي لشهر العملية على النموذج المعد، وتكون متضامنة مع البائع والمشتري في الدمغة ومقابل التأخير.\n- وقد أُلغيت المادة 5 من القانون 199 لسنة 2020.\nملاحظة: هذه دمغة تنفيذ التداول نفسه، منفصلة عن ضريبة الأرباح الرأسمالية (انظر مدخل الأسهم المقيدة).",
"listing-incentive":"تحصل الشركات التي تطرح أسهمها في بورصة الأوراق المالية المصرية على أساس نشرة اكتتاب معتمدة من الهيئة العامة للرقابة المالية على حافز استثماري 15% يُخصم من الضريبة المستحقة بالإقرار، لمدة ثلاث سنوات من تاريخ القيد (المادة الثالثة من القانون 151 لسنة 2026).\n- الشرط الأول: ألا تقل القيمة السوقية لأسهم الشركة عند الطرح، على أساس القيمة العادلة، عن 50 مليار جنيه.\n- الشرط الثاني: أن تكون الأسهم المطروحة 20% على الأقل من أسهم الشركة، أو أن تبلغ قيمة الأسهم المطروحة 10 مليارات جنيه على الأقل.\n- ويُمنح الحافز مرة واحدة في عمر الشركة، وتحدد اللائحة التنفيذية إجراءات المراجعة والتحقق وقواعد إيقاف الحافز أو استرداد ما مُنح عند تخلف أي شرط.\n- ولا يجوز الجمع بينه وبين أي حافز ضريبي آخر في أي قانون آخر.\n- ويجوز مد المدة لمدة مماثلة بقرار من وزير المالية بالتنسيق مع الهيئة العامة للرقابة المالية.\nملاحظة: هذا حافز للشركات التي تطرح أسهمها في البورصة، لا للمشروعات الصغيرة؛ وحوافز قانون الاستثمار 72 لسنة 2017 لها مدخل مستقل.",
"dev-resources-fee":"استبدل القانون 148 لسنة 2026 نص البندين (5) و(19) من المادة الأولى من القانون 147 لسنة 1984 بفرض رسم تنمية الموارد المالية للدولة:\n- بند (5) عند مغادرة أراضي الجمهورية: 100 جنيه عند مغادرة أراضي الجمهورية، ويُستثنى من ذلك سائقو سيارات نقل الركاب والبضائع العمومية المصريون والأجانب والعاملون على خطوط أو شاحنات تعتاد عبور حدود جمهورية مصر العربية.\n- بند (19) منتج الأسمنت بكافة أنواعه: 35 جنيهًا عن كل طن أسمنت يتم إنتاجه، وتلتزم المصانع بتوريد قيمة الرسم المستحق إلى مصلحة الضرائب المصرية عما تنتجه من أسمنت.\n- ساري من 29 يوليو 2026 (اليوم التالي للنشر في الجريدة الرسمية عدد 30 مكرر أ بتاريخ 28 يوليو 2026).\nملاحظة: رسم المغادرة يُحصَّل عند المنافذ، ورسم الأسمنت التزام على المصنع لا على المشتري.",
"state-profit-transfer":"ألزم القانون 154 لسنة 2026 الشركات التي يكون رأسمالها مملوكًا بالكامل للدولة أو للأشخاص الاعتبارية العامة بتجنيد نسبة من أرباحها الصافية لصالح الخزانة العامة:\n- الشركات المملوكة بالكامل: تُجنّب نسبة 5% من الأرباح الصافية القابلة للتوزيع، بعد تغطية الخسائر المرحلة وقبل تجنيب أي احتياطات، وتُعد هذه النسبة إيرادات ضريبية وتؤول حصيلتها خلال أربعة أشهر من تاريخ إقفال السنة المالية إلى الخزانة العامة لدعم مواردها.\n- الشركات التي تساهم فيها الدولة أو الأشخاص الاعتبارية العامة بنسبة تجاوز 50% من رأسمالها: تلتزم مجالس إدارتها بتحصيل نسبة تعادل 4% من الأرباح الصافية القابلة للتوزيع بعد اعتماد القوائم المالية من الجمعية العمومية، وبما لا يجاوز حصة الدولة في هذه الأرباح، وتُخصم النسبة كاملة من نصيب الدولة، وتؤول حصيلتها إلى الخزانة العامة خلال أربعة أشهر من إقفال السنة المالية.\n- ويجوز لضرورات اجتماعية أو اقتصادية يقتضيها الصالح العام استثناء بعض الشركات لفترة مؤقتة بقرار من مجلس الوزراء بناءً على عرض وزير المالية.\n- ساري من 29 يوليو 2026.\nملاحظة: هذا التزام على الشركات المملوكة للدولة وليس تيسيرًا للممولين، ووجوده هنا لأن دليل المسار يعدّه داخل النطاق فيما يخص المصلحة.",
"solidarity-contribution":"عدّل القانون 155 لسنة 2026 المادة 42 من قانون نظام التأمين الصحي الشامل 2 لسنة 2018، وأضاف فقرتين ثانية وثالثة:\n- تصبح المساهمة التكافلية المنصوص عليها بالبند تاسعًا من المادة 40 إيرادًا ضريبيًا، وتتولى مصلحة الضرائب المصرية مسؤولية فحصها وربطها وتحصيل قيمتها من المخاطبين بها، في موعد غايته نهاية الأجل المحدد لتقديم الإقرار الضريبي للضريبة على الدخل.\n- وتؤول حصيلتها إلى الخزانة العامة للدولة، على أن تلتزم الخزانة بتخصيص قيمة ما يعادل حصيلتها وتوريدها تلقائيًا إلى هيئة التأمين الصحي لدعم مواردها دون أي استقطاعات.\n- وحذفت المادة الثانية من البند تاسعًا عبارة أن المساهمة لا تُعد من التكاليف واجبة الخصم وأنها تُحصَّل وفقًا للضوابط والإجراءات التي تحددها اللائحة، أي أنها صارت تكلفة واجبة الخصم في تطبيق قانون الضريبة على الدخل.\n- ويصدر وزير المالية بالاتفاق مع الهيئة العامة للتأمين الصحي الشامل القرارات اللازمة لتنفيذ القانون خلال 60 يومًا من تاريخ العمل به.\n- ساري من 3 أغسطس 2026 (اليوم التالي للنشر في الجريدة الرسمية عدد 31 مكرر أ بتاريخ 2 أغسطس 2026).\nملاحظة: مقدار المساهمة نفسه (٢,٥ في الألف من جملة الإيرادات السنوية للمنشآت الفردية والشركات) لم يتغير بهذا القانون؛ تغيّرت جهة التحصيل وخصمها من الوعاء.",
"delay-cap":"أضاف القانون 7 لسنة 2025 إلى قانون الإجراءات الضريبية الموحد 206 لسنة 2020 مواد جديدة:\n- مادة 45 مكررًا: لا يجوز أن يتجاوز مقابل التأخير أو الضريبة الإضافية نسبة 100% من أصل الضريبة المستحق عليها مقابل التأخير أو الضريبة الإضافية.\n- مادة 75 مكررًا: يجوز للوزير أو من يفوضه التصالح في الجرائم التي ليس محلها مستحقات ضريبية مقابل تعويض لا يقل عن نصف الحد الأدنى للغرامة ولا يجاوز ضعفه قبل رفع الدعوى الجنائية، وبين الحد الأدنى وثلاثة أمثاله قبل صدور حكم في الموضوع، وبين أربعة أمثاله والحد الأقصى بعد الحكم البات.\n- مادة 75 مكررًا (1): التصالح في الجريمة المنصوص عليها في المادة 135 من قانون الضريبة على الدخل مقابل 12.5% من المبالغ التي لم تُستقطع أو تُخصم أو تُحصّل، أو 12.5% من المبالغ التي استُقطعت أو حُصّلت ولم تُورد، بالإضافة إلى أصل هذه المبالغ ومقابل التأخير.\n- ساري من 13 فبراير 2025 (اليوم التالي للنشر في الجريدة الرسمية عدد 6 مكرر و بتاريخ 12 فبراير 2025).\nملاحظة: السقف يسري على مقابل التأخير والضريبة الإضافية لا على أصل الضريبة، والتصالح إجراء تقديري من الوزير لا حق تلقائي.",
"simplified-procedures":"نظّم قرار وزير المالية 420 لسنة 2025 آليات التعامل لمن يطلب الاستفادة من النظام المبسط بالقانون 6 لسنة 2025:\n- المادة الأولى: يُقدَّم طلب الاستفادة إلكترونيًا على النموذج (1/10 طلبات) على الموقع الإلكتروني للمصلحة، ويُقدَّم طلب العدول بعد خمس سنوات على الأقل من تاريخ الانضمام على النموذج (1/11 طلبات).\n- المادة الثانية: الإقرار السنوي لضريبة الدخل عن النشاط التجاري أو الصناعي أو المهني على النموذج رقم (20 إقرارات).\n- المادة الثالثة: السجلات والدفاتر والمستندات المبسطة: سجل الأصول الثابتة وسجل مخزون الخامات، ودفتر يومية المبيعات ودفتر يومية المشتريات ودفتر ملخص الضريبة، والفاتورة الإلكترونية أو الإيصال الإلكتروني بحسب الأحوال، ويجوز إمساكها إلكترونيًا أو ورقيًا.\n- ساري من اليوم التالي للنشر في الوقائع المصرية عدد 237 تابع د بتاريخ 23 أكتوبر 2025.\nملاحظة: هذه هي الحد الأدنى من الدفاتر، والاستفادة تبدأ من اليوم التالي لتقديم طلب الانضمام.",
"temp-tax-card":"أعلنت مصلحة الضرائب المصرية في 2 سبتمبر 2026 إصدار بطاقات ضريبية مؤقتة لمدة ثمانية أشهر في إطار الحزمة الثانية للتسهيلات الضريبية:\n- الغرض: مساندة المستثمرين في إنهاء الإجراءات التأسيسية لمشروعاتهم ثم الحصول على البطاقة الضريبية لمدة خمس سنوات بمجرد توفيق الأوضاع.\n- تُمنح فقط للأنشطة التي تتطلب موافقات وتراخيص وتوفير سند حيازة ومهلة زمنية لتأسيس موقع ممارسة النشاط، مثل المصانع والأنشطة الاستراتيجية التي يكون فيها المقر الإداري منفصلًا عن موقع النشاط.\n- الأنشطة الخدمية والتجارية النمطية التي تعتمد على مقر واحد ومستوفية لعقود الإيجار والسند القانوني للحيازة غير معنية بالبطاقة المؤقتة، وتستمر في استخراج البطاقة الدائمة فور تقديم المستندات.\n- يُحظر على حاملي البطاقة المؤقتة التعامل بالفواتير والإيصالات الإلكترونية، وتُغلق المنظومة الإلكترونية أمامهم حتى توفيق الأوضاع والتحول إلى البطاقة الدائمة.\n- وإصدار البطاقة المؤقتة يقع في نطاق تقدير المصلحة بحسب طبيعة النشاط.\nملاحظة: الإعلان لا يحدد مستندات مستقلة عن إجراءات البطاقة الدائمة، والتقدير للمصلحة بحسب النشاط.",
"white-list":"أعلنت مصلحة الضرائب المصرية في 28 يوليو 2026 عن القائمة البيضاء وكارت التميز الضريبي ضمن الحزمة الثانية للتسهيلات الضريبية:\n- تُختار للقائمة البيضاء الممولون الأكثر التزامًا وفق معايير موضوعية تعتمد على المخاطر، ويتم الاختيار آليًا دون تدخل بشري.\n- ومن مزايا المدرجين: الرد الفوري لضريبة القيمة المضافة، وشهادات تقدير وأوسمة، والأولوية في خدمات الوحدات المتخصصة مثل وحدة الرأي المسبق ووحدة دعم المستثمرين، وخط ساخن مستقل.\n- ويُمنح المدرجون كارت التميز الضريبي بثلاث فئات: بلاتينيوم وذهبي وفضي، لتسهيل إجراءات عملهم داخل المصلحة والحصول على خدمات أسرع.\n- أُعلنت أسماء المدرجين وكُرّموا في مؤتمر «شكرًا 2»، واستُكمل تسليم الكروت للمستحقين في ديسمبر 2026.\nملاحظة: الإعلان لا ينشر معايير الاختيار بالأرقام ولا إجراء تقديم، فالاختيار آلي من المصلحة، ومن يرى أنه مستحق يسأل مأموريته.",
"sme-financing":"أعلنت مصلحة الضرائب المصرية في 8 أبريل 2026 ميزة تمويلية جديدة للمنشآت والشركات المنضمين إلى النظام الضريبي المبسط التي لا يتجاوز حجم أعمالها السنوي 20 مليون جنيه:\n- تُقدَّم الميزة بالتنسيق مع جهاز تنمية المشروعات المتوسطة والصغيرة ومتناهية الصغر، دعمًا للمشروعات الصغيرة ومتناهية الصغر وتشجيعًا لها على الانضمام إلى الاقتصاد الرسمي.\n- وتكرر بيانات وزارة المالية: تمويلات ميسرة منخفضة التكلفة لأول 100 ألف ممول ينضمون إلى النظام المبسط والمتكامل.\n- ولا ينشر الإعلان سعر العائد ولا حدود التمويل ولا الضمانات ولا مدد السداد؛ وتُحدد هذه في برنامج التمويل نفسه مع الجهاز أو البنك الوسيط.\nملاحظة: التطبيق لا يذكر رقمًا غير منشور، ومن يريد الشروط يبدأ من مأموريته أو من جهاز تنمية المشروعات.",
"e-clearing":"أصدرت مصلحة الضرائب المصرية التعليمات رقم 46 لسنة 2025 بشأن إجراء المقاصة بين الأرصدة الدائنة والمدينة للمسجلين وفقًا للمادة 50 من القانون 206 لسنة 2020:\n- تمنح التعليمات للمسجل الحق في إجراء مقاصة بين رصيده الدائن الوارد بنموذج (15 فحص) وبين المديونية المستحقة عليه لدى المصلحة.\n- المدة: 20 يوم عمل في الحالات التي سبق فحصها، وبحد أقصى شهرين للحالات التي لم يسبق لها الفحص، وتبت المصلحة في الطلب بالقبول أو الرفض خلال المدة نفسها.\n- يُقدم الطلب على النموذج رقم (1 مقاصة) محددًا به الرصيد الدائن والفترات الخاصة به والمديونيات المراد المقاصة بشأنها.\n- والمقاصة تجري دون الدخول في إجراءات واشتراطات رد الضريبة الواردة بالقانون، فتوفّر السيولة.\n- وفي بيان 8 أبريل 2026 أعلنت المصلحة تطوير منظومة المقاصة المركزية بما يسمح بإجراء المقاصة إلكترونيًا بين الأرصدة.\nملاحظة: المقاصة لا ترد نقدًا بل تُسدد بها مديونيات قائمة، ورد الضريبة له مدخل مستقل بمدد أخرى."
};

/* Documents, steps and who an entry applies to. Only what the cited text or the Authority's own
   statement says; where a source names no document list, the entry says so and routes instead. */
const GUIDE = {
"salary-brackets":{
 ar:{who:"الموظف أو العامل الذي تُخصم من مرتبه ضريبة، وجهة العمل التي تخصمها وتوردها.",
    docs:["لا يطلب النص من الموظف مستندات للمصلحة؛ الالتزام بالإمساك والخصم والتوريد على جهة العمل (م 31 ب من القانون 206 لسنة 2020).","جهة العمل: بيانات العاملين وإجمالي المرتبات في الإقرار الربع سنوي (نموذج 4)."],
    steps:["جهة العمل تخصم الضريبة من المرتب شهريًا وفق الشرائح.","توردها مع الإقرار الربع سنوي (نموذج 4) عبر البوابة.","الموظف يراجع كشف المرتب ومفردات الخصم؛ وأي خلاف في الشريحة يُراجع مع جهة العمل أولًا ثم مأمورية الضرائب."]},
 en:{who:"An employee whose pay is taxed, and the employer that withholds and remits.",
    docs:["The text asks the employee for no documents; withholding and remittance sit with the employer (Art. 31(b) of Law 206 of 2020).","Employer: employee details and total salaries in the quarterly declaration (form 4)."],
    steps:["The employer withholds monthly under the brackets.","It remits with the quarterly declaration (form 4) through the portal.","The employee checks the payslip and deduction lines; a bracket dispute goes to the employer first, then the tax office."]}},

"annual-return":{
 ar:{who:"الأشخاص الطبيعيون الذين لديهم دخل غير المرتبات، والأشخاص الاعتبارية.",
    docs:["الإقرار على النموذج المعد (نموذج 27 للأفراد).","قوائم مالية معتمدة ومستندات النشاط للشركات.","لا إقرار على من دخله مرتبات فقط، أو ثروة عقارية في حدود الشريحة المعفاة (م 31 ج)."],
    steps:["حدد نهاية فترتك الضريبية.","جهّز الإقرار على النموذج المعد.","قدّمه عبر البوابة الإلكترونية قبل 31 مارس للأفراد، وقبل 30 أبريل للشركة التي تنتهي سنتها في 31 ديسمبر."]},
 en:{who:"Individuals with income other than salaries, and legal persons.",
    docs:["The prescribed return (form 27 for individuals).","Audited financial statements and activity documents for companies.","No return where income is salaries only, or property income within the exempt band (Art. 31(c))."],
    steps:["Fix your tax period end.","Prepare the return on the prescribed form.","File through the e-portal before 31 March for individuals and 30 April for a 31 December year end."]}},

"payroll-declaration":{
 ar:{who:"أصحاب الأعمال والشركات التي تدفع مرتبات.",
    docs:["النموذج 4 مرتبات عبر البوابة.","بيانات العاملين كاملة وإجمالي المرتبات لثلاثة أشهر.","ما يفيد سداد الضريبة المستحقة."],
    steps:["سجّل على البوابة واحصل على كلمة المرور.","احسب الخصم عن كل شهر وفق اللائحة والقرارات.","قدّم النموذج 4 ربع سنويًا وسدد معه المستحق."]},
 en:{who:"Employers and companies paying salaries.",
    docs:["Form 4 through the portal.","Full employee details and three months of salaries.","Proof of payment of the tax due."],
    steps:["Register on the portal for a password.","Compute each month's withholding under the regulations.","File form 4 quarterly and pay with it."]}},

"sme-simplified":{
 ar:{who:"مشروع حجم أعماله السنوي حتى 20 مليون جنيه، مسجلًا كان أو غير مسجل، بما فيه الأنشطة المهنية.",
    docs:["طلب الاستفادة على النموذج (1/10 طلبات) إلكترونيًا (قرار 420 لسنة 2025).","سجل الأصول الثابتة وسجل مخزون الخامات، ودفاتر يومية المبيعات والمشتريات وملخص الضريبة.","الفاتورة الإلكترونية أو الإيصال الإلكتروني بحسب الأحوال.","الإقرار السنوي على النموذج (20 إقرارات) وإقرارات القيمة المضافة كل ثلاثة أشهر."],
    steps:["قدّم طلب الاستفادة على النموذج 1/10 من موقع المصلحة.","الاستفادة تبدأ من اليوم التالي لتقديم الطلب.","امسك الحد الأدنى من السجلات والدفاتر إلكترونيًا أو ورقيًا.","قدّم الإقرارات في مواعيدها والتزم بالمنظومة الإلكترونية، وإلا سقطت الاستفادة (م 3).","العدول بعد خمس سنوات على الأقل بالنموذج (1/11)."]},
 en:{who:"A business with annual turnover up to EGP 20m, registered or not, including professional activities.",
    docs:["Application on form 1/10 filed electronically (Decision 420 of 2025).","Fixed-asset and raw-material registers, sales and purchases journals, tax-summary book.","E-invoices or e-receipts as the case may be.","Annual return on form 20 and quarterly VAT returns."],
    steps:["File form 1/10 on the Authority's site.","The benefit starts the day after filing.","Keep the minimum records, electronically or on paper.","File returns on time and stay in the electronic system, or the benefit lapses (Art. 3).","Opt out after at least five years on form 1/11."]}},

"sme-old-flat":{
 ar:{who:"من يسأل عن ضريبة فترة سابقة على 1 مارس 2025.",
    docs:["لا مستندات جديدة: الحكم يُقرأ من القانون 6 لسنة 2025 (م 15) والمادة الرابعة من القانون 151 لسنة 2026."],
    steps:["حدد الفترة الضريبية التي تسأل عنها.","لو كانت قبل مارس 2025، طبّق المبالغ القطعية حتى مليون جنيه والنسب من مليون إلى 10 مليون.","لو كانت من مارس 2025، طبّق نسب القانون 6 لسنة 2025 متى انضممت.","أي خلاف في فترة قديمة يُراجع في مأموريتك بمستندات الفحص."]},
 en:{who:"Anyone asking about a period before 1 March 2025.",
    docs:["No new documents: the rule is read from Law 6 of 2025 (Art. 15) and Art. 4 of Law 151 of 2026."],
    steps:["Identify the tax period in question.","Before March 2025: flat amounts up to EGP 1m, percentages from 1m to 10m.","From March 2025: Law 6 rates once you have opted in.","A dispute over an old period is settled at your tax office with the inspection file."]}},

"settle-unregistered":{
 ar:{who:"من كان يعمل دون تسجيل ضريبي قبل 13 فبراير 2025.",
    docs:["مستندات التسجيل على المنظومات الإلكترونية (م 2).","الإقرارات عن الفترات من 2020 حتى ما قبل 13 فبراير 2025 (م 3).","طلبات إنهاء المنازعة على النماذج المقررة عن الفترات المنتهية قبل 1 يناير 2020 (م 4–7)."],
    steps:["المواعيد أُغلقت في 12 أغسطس 2025 ولا تُمد.","من سجل في الميعاد: حقه ثابت ولا يحتاج إجراءً جديدًا.","من لم يدخل في الميعاد: الطريق المتاح الآن هو الانضمام إلى النظام المبسط بالقانون 6 لسنة 2025 بلا مدة.","راجع مأموريتك في أي ملف قائم."]},
 en:{who:"Anyone who operated unregistered before 13 February 2025.",
    docs:["Registration documents on the electronic systems (Art. 2).","Returns for periods from 2020 to before 13 February 2025 (Art. 3).","Dispute-closing requests on the prescribed forms for periods ended before 1 January 2020 (Arts. 4-7)."],
    steps:["The windows closed on 12 August 2025 with no extension.","Whoever registered in time keeps the benefit and needs no further step.","Whoever missed it can still join the Law 6 of 2025 simplified regime, which has no deadline.","Check any open file at your tax office."]}},

"corporate-rate":{
 ar:{who:"الشركات والأشخاص الاعتبارية الخاضعون لضريبة الدخل.",
    docs:["القوائم المالية المعتمدة ومستندات النشاط مع الإقرار السنوي.","لا مستند خاص بالسعر؛ السعر يُطبَّق على الوعاء في الإقرار."],
    steps:["حدد صافي الربح السنوي الخاضع.","قرّب الوعاء لأقرب 10 جنيهات أدنى.","طبّق 22.5% أو السعر الاستثنائي إن انطبق.","قدّم الإقرار في ميعاده."]},
 en:{who:"Companies and legal persons subject to income tax.",
    docs:["Approved financial statements and activity documents with the annual return.","No separate document for the rate; it applies to the base in the return."],
    steps:["Establish the taxable net profit.","Round the base down to the nearest EGP 10.","Apply 22.5% or the exception if it applies.","File the return on time."]}},

"vat-rate":{
 ar:{who:"المسجلون في ضريبة القيمة المضافة ومن يسأل عن سعر الضريبة.",
    docs:["لا مستند خاص بالسعر.","للمسجل: فواتير ومستندات النشاط وفق المنظومة الإلكترونية."],
    steps:["حدد طبيعة السلعة أو الخدمة.","راجع بندها في الجدول المرافق قبل الحساب.","طبّق 14% أو 5% أو الصفر وفق الحالة.","أي بند في الجدول يُراجع مع مأموريتك."]},
 en:{who:"VAT-registered taxpayers and anyone asking the rate.",
    docs:["No document specific to the rate.","For a registrant: invoices and activity documents under the electronic system."],
    steps:["Identify the nature of the good or service.","Check its line in the annexed schedule before computing.","Apply 14%, 5% or zero as the case may be.","A schedule line is confirmed at your tax office."]}},

"vat-machinery-postponement":{
 ar:{who:"المصانع والوحدات الإنتاجية التي تستورد أو تشتري آلات ومعدات وأجهزة طبية للإنتاج الصناعي.",
    docs:["مستندات الإفراج الجمركي أو الشراء من السوق المحلية.","ما يثبت استخدام الأصل في الإنتاج الصناعي.","إخطار المصلحة قبل التصرف في الأصل داخل الخمس سنوات."],
    steps:["تعلّق الضريبة سنة من الإفراج أو الشراء.","اطلب مد المدة قبل انتهائها (بحد أقصى ثلاث سنوات إجمالًا).","أثبت الاستخدام في الإنتاج الصناعي للإعفاء.","لو تغير الاستخدام، أخطر المصلحة وسدد على حالة الأصل وقيمته."]},
 en:{who:"Factories and production units importing or buying machinery, equipment and medical devices for industrial production.",
    docs:["Customs release or local purchase documents.","Evidence the asset was used in industrial production.","Notice to the Authority before disposing within the five years."],
    steps:["The tax is suspended for one year from release or purchase.","Ask for an extension before it ends (three years in total at most).","Prove industrial use to obtain the exemption.","If use changes, notify the Authority and pay on the asset's condition and value."]}},

"vat-refund-balance":{
 ar:{who:"المسجلون الذين لديهم رصيد ضريبة قيمة مضافة دائن.",
    docs:["المستندات التي توجبها قرارات الوزير واللائحة لطلب الرد.","بيان الرصيد والفترات التي نشأ فيها."],
    steps:["تحقق من مرور أكثر من أربع فترات على الرصيد (أو ثلاثة أشهر لمشروع القانون 6 لسنة 2025).","قدّم طلب الرد بالمستندات.","المصلحة ترد خلال 45 يومًا من الطلب المستوفي.","لو تأخر الرد عن 45 يومًا، استحق مقابل تأخير.","بديل أسرع للسيولة: المقاصة مع مديونيات قائمة (تعليمات 46 لسنة 2025)."]},
 en:{who:"Registered taxpayers holding a VAT credit balance.",
    docs:["The documents the ministerial decisions and regulations require.","A statement of the balance and the periods it arose in."],
    steps:["Check more than four periods have passed (three months for a Law 6 of 2025 business).","File the refund request with documents.","The Authority refunds within 45 days of a complete request.","A later refund carries delay compensation.","Faster alternative for cash: set-off against existing liabilities (Instruction 46 of 2025)."]}},

"vat-registration":{
 ar:{who:"من يبيع سلعًا أو يؤدي خدمات خاضعة أو معفاة ويبلغ حد التسجيل.",
    docs:["مستندات التسجيل على المنظومة الإلكترونية.","بيان المبيعات التي بلغت الحد خلال 12 شهرًا."],
    steps:["راقب إجمالي المبيعات الخاضعة والمعفاة.","عند بلوغ 500 ألف جنيه، قدّم طلب التسجيل خلال 30 يومًا.","المستورد والمصدر ووكيل التوزيع يسجل مهما كان الحجم.","أي تعديل في الحد يصدر بقرار من الوزير."]},
 en:{who:"Anyone supplying taxable or exempt goods or services who reaches the registration threshold.",
    docs:["Registration documents on the electronic system.","A statement of sales reaching the threshold within 12 months."],
    steps:["Track total taxable and exempt sales.","At EGP 500,000, apply to register within 30 days.","Importers, exporters and distributors register whatever the volume.","Any change to the threshold comes by ministerial decision."]}},

"dividends":{
 ar:{who:"الشركات التي توزع أرباحًا والمساهمون الذين يتلقونها.",
    docs:["قرار التوزيع ومحضر الجمعية العمومية.","بيان التوزيعات والمبالغ المحجوزة للتوريد."],
    steps:["حدد هل الأوراق مقيدة في البورصة (5%) أم لا (10%).","احجز الضريبة عند التوزيع.","وردّها للإدارة المركزية للخصم والتحصيل خلال خمسة أيام عمل من بداية الشهر التالي.","التوزيعات بأسهم مجانية غير خاضعة."]},
 en:{who:"Companies distributing profits and the shareholders receiving them.",
    docs:["The distribution resolution and the general assembly minutes.","A statement of distributions and amounts withheld."],
    steps:["Establish whether the securities are listed (5%) or not (10%).","Withhold at distribution.","Remit to the central withholding department within five working days from the start of the next month.","Bonus-share distributions are not taxed."]}},

"realestate":{
 ar:{who:"المتصرف في عقار مبني أو أرض معدة للبناء، والوارث الذي يتصرف فيما آل إليه.",
    docs:["عقد التصرف موضحًا به القيمة.","مستند الملكية أو ما يثبت الإرث عند اللزوم.","ما يثبت الاستثناء إن كان التصرف لأصول أو زوج أو فرع."],
    steps:["حدد نوع التصرف وهل هو خاضع.","حدد القيمة المدرجة بالعقد.","سدد 2.5% خلال 60 يومًا من التصرف.","مقابل التأخير يسري من اليوم التالي لانتهاء المدة.","البيوع الجبرية ونزع الملكية والتبرع للجهات العامة والقرى غير خاضعة."]},
 en:{who:"A disposer of built property or building land, and an heir disposing of inherited property.",
    docs:["The disposal contract stating the value.","Title or inheritance documents where needed.","Evidence of the exemption where the disposal is to ascendants, a spouse or descendants."],
    steps:["Identify the type of disposal and whether it is taxable.","Take the value stated in the contract.","Pay 2.5% within 60 days of the disposal.","Delay compensation runs from the day after.","Forced sales, expropriation, donations to public bodies and villages are outside."]}},

"investment":{
 ar:{who:"الشركات والمنشآت الجديدة التي تقام بعد العمل بالقانون وتتفق مع الخريطة الاستثمارية.",
    docs:["ما يثبت مطابقة النشاط للخريطة الاستثمارية والقطاع (أ) أو (ب).","التكاليف الاستثمارية ورأس المال المدفوع حتى بدء النشاط.","حسابات منتظمة وما يثبت عدم استخدام أصول منشأة قائمة."],
    steps:["حدد القطاع والنشاط.","احسب الخصم (50% أو 30%) من التكاليف الاستثمارية.","راعِ سقف 80% من رأس المال المدفوع ومدة سبع سنوات.","للحافز النقدي في م 11 مكررًا: تمويل خارجي 50% على الأقل وبدء النشاط خلال ست سنوات."]},
 en:{who:"New companies and establishments set up after the law and matching the investment map.",
    docs:["Evidence the activity matches the investment map and Sector A or B.","Investment costs and paid-in capital at commencement.","Proper books and evidence no existing entity's assets were used."],
    steps:["Identify the sector and activity.","Compute the 50% or 30% deduction on investment costs.","Respect the 80% of paid-in capital cap and the seven-year period.","For the Art. 11 bis cash incentive: at least 50% foreign financing and commencement within six years."]}},

"tax-card":{
 ar:{who:"الممول المسجل، والمشروع تحت التأسيس الذي يحتاج بطاقة مؤقتة.",
    docs:["مستندات التسجيل والنشاط المقدمة للمأمورية.","للبطاقة المؤقتة: ما يثبت أن النشاط يتطلب تراخيص وسند حيازة وموقعًا لم يُستكمل."],
    steps:["قدّم الطلب للمأمورية المختصة.","البطاقة الدائمة تصدر خلال خمسة أيام عمل وسريانها خمس سنوات.","للبطاقة المؤقتة: تقدير المصلحة بحسب النشاط، ومدة ثمانية أشهر.","حامل البطاقة المؤقتة لا يصدر فواتير أو إيصالات إلكترونية حتى توفيق الأوضاع."]},
 en:{who:"A registered taxpayer, and a business under incorporation needing a temporary card.",
    docs:["Registration and activity documents filed with the tax office.","For the temporary card: evidence the activity needs licences and possession of a site not yet complete."],
    steps:["Apply at the competent tax office.","The permanent card issues within five working days and runs five years.","The temporary card is at the Authority's discretion by activity, for eight months.","Its holder may not issue e-invoices or e-receipts until regularised."]}},

"einvoice":{
 ar:{who:"الممول من الأشخاص الطبيعيين الذي يصدر فواتير وإيصالات إلكترونية.",
    docs:["الفاتورة أو الإيصال الإلكتروني الصادر من المنظومة.","بيان ما صدر خلال السنة للاستفادة بالحافز."],
    steps:["انضم إلى منظومة الفاتورة أو الإيصال الإلكتروني.","أصدر فواتيرك إلكترونيًا.","طالب بالحافز وفق القرار المنظم (حتى 5% من الضريبة المستحقة).","التكاليف والمصروفات تحتاج فاتورة إلكترونية من يوليو 2023 وإيصالًا من يناير 2025."]},
 en:{who:"An individual taxpayer issuing e-invoices and e-receipts.",
    docs:["The e-invoice or e-receipt issued from the system.","A statement of what was issued during the year for the incentive."],
    steps:["Join the e-invoice or e-receipt system.","Issue invoices electronically.","Claim the incentive under the implementing decision (up to 5% of tax due).","Costs need e-invoices from July 2023 and e-receipts from January 2025."]}},

"objection":{
 ar:{who:"من أُخطر بربط ضريبة تقديرًا أو تعديلًا.",
    docs:["نموذج الاعتراض المعد: أصل وثلاث صور.","بيان أوجه الخلاف وأسبابها الموضوعية.","المستندات المؤيدة لكل وجه."],
    steps:["قدّم الاعتراض خلال 30 يومًا من العلم بالربط.","سلّمه للمأمورية أو عبر المنظومة الإلكترونية.","المأمورية تحيله للجنة وتحدد جلسة خلال 30 يومًا.","اللجنة تفصل خلال 60 يومًا من استلام الملف والمذكرة، قابلة للمد مرة واحدة.","الاعتراض خارج الميعاد يجعل الربط نهائيًا."]},
 en:{who:"Anyone notified of an estimated or amended assessment.",
    docs:["The prescribed objection statement: one original and three copies.","A statement of each point of disagreement and its grounds.","Supporting documents for each point."],
    steps:["Object within 30 days of knowing the assessment.","File it with the tax office or through the electronic system.","The office refers it to the committee and a hearing is set within 30 days.","The committee decides within 60 days of receiving the file, extendable once.","A late objection leaves the assessment final."]}},
"tax-refund":{
 ar:{who:"من دفع ضريبة أكثر من المستحق.",
    docs:["طلب رد بالمستندات التي توجبها قرارات الوزير.","ما يثبت السداد الزائد وسببه."],
    steps:["قدّم طلب الرد مستوفيًا.","المصلحة ترد خلال 45 يومًا.","لو تأخر الرد، استحق مقابل تأخير بسعر الائتمان والخصم زائد 2%.","لو كان الزائد من محتجز، يُخصم من مستحقات سابقة أولًا إلا إذا طلبت كتابةً إبقاءه."]},
 en:{who:"Anyone who paid more tax than was due.",
    docs:["A refund request with the documents the ministerial decisions require.","Evidence of the excess payment and its cause."],
    steps:["File a complete refund request.","The Authority refunds within 45 days.","A later refund carries delay compensation at the discount rate plus 2%.","A withholding excess is set against earlier liabilities unless you asked in writing to keep it."]}},

"assessment-limit":{
 ar:{who:"من يسأل هل ما زال للمصلحة حق التقدير عن فترة قديمة.",
    docs:["الإقرارات والإخطارات السابقة في ملفك.","تاريخ نهاية مدة تقديم الإقرار عن تلك الفترة."],
    steps:["حدد نهاية مدة تقديم الإقرار عن الفترة.","احسب خمس سنوات منها (ست في حالات التهرب).","راجع أي إخطار أو تنبيه أو إحالة قطعت المدة.","الأرقام والتواريخ تُؤكد من مأموريتك."]},
 en:{who:"Anyone asking whether the Authority can still assess an old period.",
    docs:["Your earlier returns and notifications.","The end of the filing period for that tax period."],
    steps:["Fix the end of the filing period.","Count five years from it (six in evasion cases).","Check any notification, notice or referral that interrupted it.","Dates are confirmed at your tax office."]}},

"no-dues":{
 ar:{who:"من يحتاج إثبات أنه لا مستحقات عليه، والجهات التي تطلب هذا الإثبات قبل الصرف.",
    docs:["طلب الشهادة من المصلحة.","سداد أو مقاصة أي مستحق قائم قبل الإصدار."],
    steps:["قدّم الطلب للمصلحة.","المصلحة تتحقق وتصدر خلال 40 يومًا.","لو في مستحق، يُسدد أو يُقاص قبل الإصدار.","الجهات الحكومية لا تصرف قبل التحقق."]},
 en:{who:"Anyone needing proof they owe nothing, and the bodies that require it before paying.",
    docs:["The certificate request to the Authority.","Payment or set-off of anything outstanding before issue."],
    steps:["Apply to the Authority.","It verifies and issues within 40 days.","Anything outstanding is paid or set off first.","Government bodies do not pay before verifying."]}},

"dispute-settlement":{
 ar:{who:"من لديه نزاع قائم أمام المحاكم أو لجان الطعن أو التوفيق أو التظلم.",
    docs:["نموذج الطلب الذي يحدده وزير المالية.","بيان موضوع النزاع ورقم الدعوى أو الطلب وأسبابه.","صور المستندات المؤيدة."],
    steps:["قدّم الطلب للمصلحة قبل 31 ديسمبر 2026.","المصلحة تقيده وتحيله للجنة خلال أسبوع.","اللجنة تفصل في جدية الطلب خلال 30 يومًا، ويُخطر المحكمة فيوقف الطعن ثلاثة أشهر قابلة للتجديد.","توصية اللجنة تُعرض عليك خلال خمسة أيام، وقبولك كتابةً خلال خمسة أيام يُثبتها في محضر يُعتمد فيصبح سندًا تنفيذيًا."]},
 en:{who:"Anyone with a live dispute before courts or the appeal, conciliation or grievance committees.",
    docs:["The request form the Minister of Finance sets.","A statement of the dispute, the case or request number and grounds.","Copies of supporting documents."],
    steps:["File with the Authority before 31 December 2026.","It registers and refers to the committee within a week.","The committee rules on seriousness within 30 days and the court is notified, suspending the case for three months, renewable.","Its recommendation is put to you within five days; your written acceptance within five days is recorded and becomes enforceable."]}},

"listed-shares":{
 ar:{who:"من يتصرف في أوراق مالية مقيدة في البورصة المصرية.",
    docs:["بيان التصرف وتاريخه.","ما يثبت قيد الورقة في البورصة.","للفترات السابقة: بيان ما لم يُسدد بين 16 يونيو 2023 و29 يوليو 2026."],
    steps:["تأكد أن الورقة مقيدة في البورصة.","الأرباح الرأسمالية من التصرف معفاة من 29 يوليو 2026.","لا تخصم خسائر هذا التصرف ولا ترحّلها.","للفترات السابقة: التجاوز عن غير المسدد عن الفترة المذكورة."]},
 en:{who:"Anyone disposing of securities listed on the Egyptian Exchange.",
    docs:["The disposal statement and its date.","Evidence the security is listed.","For earlier periods: what was not paid between 16 June 2023 and 29 July 2026."],
    steps:["Confirm the security is listed.","Capital gains on the disposal are exempt from 29 July 2026.","Losses on that disposal are neither deducted nor carried forward.","For earlier periods, the unpaid amount for that window is waived."]}},

"egx-stamp":{
 ar:{who:"البائع والمشتري في تداول أوراق مالية مقيدة، والجهة التي تسوي البيع.",
    docs:["بيان عملية التداول وقيمتها.","النموذج المعد لتوريد الدمغة."],
    steps:["تُحسب الدمغة على إجمالي عملية البيع دون خصم تكاليف.","0.5 في الألف على كل من البائع والمشتري، و0.25 في الألف لكل منهما في تداول اليوم نفسه.","الجهة المسوّية تحجز وتورد خلال خمسة أيام من بداية الشهر التالي.","صانع السوق المعتمد غير مخاطب."]},
 en:{who:"Buyer and seller in a listed trade, and the settling entity.",
    docs:["The trade statement and its value.","The prescribed form for remitting the duty."],
    steps:["The duty applies to the total sale, with no deduction of costs.","0.5 per mille each for buyer and seller, 0.25 per mille each for same-day trades.","The settling entity withholds and remits within five days from the start of the next month.","A licensed market maker is outside."]}},

"listing-incentive":{
 ar:{who:"الشركات التي تطرح أسهمها في البورصة بنشرة معتمدة من الرقابة المالية.",
    docs:["نشرة الاكتتاب المعتمدة.","ما يثبت القيمة السوقية عند الطرح ونسبة الأسهم المطروحة.","الإقرار الضريبي الذي يُخصم فيه الحافز."],
    steps:["تحقق من الشرطين: 50 مليار جنيه قيمة سوقية، و20% مطروحة أو 10 مليارات جنيه قيمة الطرح.","احسب الحافز 15% من الضريبة المستحقة لمدة ثلاث سنوات من القيد.","لا تجمع الحافز مع أي حافز آخر.","اللائحة تحدد المراجعة وإيقاف الحافز أو استرداده."]},
 en:{who:"Companies offering shares on the exchange under a prospectus approved by the FRA.",
    docs:["The approved prospectus.","Evidence of market value at listing and of the percentage offered.","The return in which the incentive is deducted."],
    steps:["Check both conditions: EGP 50bn market value, and 20% offered or EGP 10bn value.","Deduct 15% of tax due for three years from listing.","Do not combine with any other incentive.","The regulations set verification, suspension and recovery."]}},

"dev-resources-fee":{
 ar:{who:"المسافر المغادر للبلاد، ومصانع الأسمنت.",
    docs:["للمغادرة: تذكرة السفر أو مستند المغادرة، والإثبات إن كنت من المستثنين (سائق نقل أو عامل على خط عابر).","للأسمنت: بيان الإنتاج الشهري بالطن."],
    steps:["رسم المغادرة 100 جنيه يُحصَّل عند المنفذ.","المستثنون: سائقو نقل الركاب والبضائع العمومية والعاملون على خطوط أو شاحنات تعتاد عبور الحدود.","المصنع يورد 35 جنيهًا عن كل طن منتج إلى المصلحة.","التوريد على المصنع لا على المشتري."]},
 en:{who:"Travellers leaving the country, and cement factories.",
    docs:["Departure: ticket or travel document, plus evidence if you are in the exempt group (freight or passenger driver, cross-border line worker).","Cement: monthly production statement in tonnes."],
    steps:["The EGP 100 departure fee is collected at the port.","Exempt: drivers of public passenger and freight vehicles and workers on regular cross-border lines or trucks.","The factory remits EGP 35 per tonne produced to the Authority.","The obligation is the factory's, not the buyer's."]}},

"state-profit-transfer":{
 ar:{who:"الشركات المملوكة بالكامل للدولة أو للأشخاص الاعتبارية العامة، والشركات التي تزيد مساهمة الدولة فيها على 50%.",
    docs:["القوائم المالية المعتمدة من الجمعية العمومية (لشركات المساهمة الجزئية).","بيان الأرباح الصافية القابلة للتوزيع والخسائر المرحلة.","ما يثبت حصة الدولة في الأرباح."],
    steps:["حدد الفئة: مملوكة بالكامل (5%) أو مساهمة الدولة أكثر من 50% (4%).","جنّب أو حصّل النسبة بعد تغطية الخسائر المرحلة وقبل الاحتياطات.","خصم النسبة من نصيب الدولة في الشركات الجزئية.","ورّد الحصيلة للخزانة خلال أربعة أشهر من إقفال السنة المالية.","الاستثناء بقرار من مجلس الوزراء بناءً على عرض وزير المالية."]},
 en:{who:"Companies wholly owned by the state or public juridical persons, and companies where the state holds more than 50%.",
    docs:["Financial statements approved by the general assembly (partly owned companies).","Statement of net distributable profits and carried losses.","Evidence of the state's share of profits."],
    steps:["Fix the category: wholly owned (5%) or state share above 50% (4%).","Set aside or collect the share after carried losses and before reserves.","Deduct it from the state's share in partly owned companies.","Remit to the Treasury within four months of the year end.","Exemption is by Cabinet decision on the Finance Minister's proposal."]}},

"solidarity-contribution":{
 ar:{who:"المنشآت الفردية والشركات والهيئات العامة الاقتصادية المخاطبة بالمساهمة التكافلية.",
    docs:["الإقرار الضريبي على الدخل الذي تُحصَّل معه المساهمة.","بيان جملة الإيرادات السنوية التي تُحسب عليها النسبة."],
    steps:["احسب المساهمة (٢,٥ في الألف من جملة الإيرادات السنوية) وفق البند تاسعًا من المادة 40.","من 3 أغسطس 2026 تُحصَّل مع الإقرار الضريبي على الدخل في موعده.","تُخصم المساهمة كتكلفة واجبة الخصم بعد حذف العبارة المانعة.","المصلحة تورد ما يعادلها إلى هيئة التأمين الصحي."]},
 en:{who:"Sole establishments, companies and public economic bodies liable for the contribution.",
    docs:["The income tax return the contribution is collected with.","A statement of the annual revenue the rate applies to."],
    steps:["Compute the contribution (2.5 per thousand of annual revenue) under Art. 40 item 9.","From 3 August 2026 it is collected with the income tax return at its deadline.","It is deductible as a cost now that the barring sentence is deleted.","The Authority transfers the equivalent to the Health Insurance Authority."]}},

"delay-cap":{
 ar:{who:"من عليه مقابل تأخير أو ضريبة إضافية، ومن هو طرف في جريمة ضريبية.",
    docs:["بيان أصل الضريبة والمبالغ الإضافية في ملفك.","لتصالح: النموذج والمستندات التي تحددها المصلحة."],
    steps:["تحقق أن مقابل التأخير لا يجاوز 100% من أصل الضريبة.","للتصالح قبل الدعوى الجنائية: تعويض بين نصف الحد الأدنى وضعفه.","بعد رفع الدعوى: بين الحد الأدنى وثلاثة أمثاله.","التصالح في المادة 135 من قانون الدخل: 12.5% من المبالغ، مع الأصل ومقابل التأخير."]},
 en:{who:"Anyone charged delay compensation or additional tax, and anyone party to a tax offence.",
    docs:["A statement of the principal tax and additional amounts in your file.","For settlement: the form and documents the Authority sets."],
    steps:["Check that delay compensation does not exceed 100% of the principal tax.","Settlement before a criminal case: compensation between half the minimum fine and twice it.","After filing: between the minimum and three times it.","For the Art. 135 offence: 12.5% of the amounts, plus principal and delay compensation."]}},

"simplified-procedures":{
 ar:{who:"المشروع الذي يطلب الاستفادة من النظام المبسط بالقانون 6 لسنة 2025.",
    docs:["النموذج (1/10 طلبات) للانضمام، والنموذج (1/11 طلبات) للعدول.","النموذج (20 إقرارات) للإقرار السنوي.","سجل الأصول الثابتة وسجل مخزون الخامات، ودفاتر يومية المبيعات والمشتريات وملخص الضريبة.","الفاتورة الإلكترونية أو الإيصال الإلكتروني."],
    steps:["قدّم النموذج 1/10 إلكترونيًا من موقع المصلحة.","امسك الحد الأدنى من السجلات والدفاتر إلكترونيًا أو ورقيًا.","قدّم الإقرار السنوي على النموذج 20.","العدول بعد خمس سنوات على الأقل بالنموذج 1/11."]},
 en:{who:"A business applying for the Law 6 of 2025 simplified regime.",
    docs:["Form 1/10 to join and form 1/11 to opt out.","Form 20 for the annual return.","Fixed-asset and raw-material registers, sales and purchases journals, tax-summary book.","E-invoices or e-receipts."],
    steps:["File form 1/10 electronically on the Authority's site.","Keep the minimum records, electronically or on paper.","File the annual return on form 20.","Opt out after at least five years on form 1/11."]}},

"temp-tax-card":{
 ar:{who:"المشروعات تحت التأسيس التي يتطلب نشاطها تراخيص وسند حيازة ومهلة لتأسيس موقع النشاط.",
    docs:["ما يثبت طبيعة النشاط وحاجته إلى تراخيص وموقع لم يُستكمل.","مستندات التسجيل المتاحة."],
    steps:["قدّم الطلب للمأمورية؛ التقدير للمصلحة بحسب النشاط.","البطاقة المؤقتة مدتها ثمانية أشهر.","لا فواتير ولا إيصالات إلكترونية لحاملها.","بعد توفيق الأوضاع تُصدر البطاقة الدائمة خمس سنوات."]},
 en:{who:"Businesses under incorporation whose activity needs licences, possession of a site and time to establish it.",
    docs:["Evidence of the activity's nature and its need for licences and a site not yet complete.","Whatever registration documents exist."],
    steps:["Apply at the tax office; the assessment is the Authority's, by activity.","The temporary card runs eight months.","Its holder issues no e-invoices or e-receipts.","After regularisation the permanent five-year card issues."]}},

"white-list":{
 ar:{who:"الممولون الملتزمون المرشحون للقائمة البيضاء وكارت التميز.",
    docs:["لا إجراء تقديم منشور: الاختيار آلي وفق معايير المصلحة.","ملف الممول والتزاماته هي أساس التقييم."],
    steps:["راجع التزامك بالإقرارات والسداد والمنظومة الإلكترونية.","الاختيار آلي دون تدخل بشري.","لو كنت مدرجًا، تحصل على مزايا القائمة والكارت بفئته.","أي استفسار عن إدراجك يُطرح على مأموريتك."]},
 en:{who:"Compliant taxpayers eligible for the white list and the excellence card.",
    docs:["No published application route: selection is automatic under the Authority's criteria.","Your file and compliance history are the basis."],
    steps:["Keep returns, payments and the electronic system in order.","Selection is automatic with no human intervention.","If listed, you get the list benefits and the card in its tier.","Questions about listing go to your tax office."]}},

"sme-financing":{
 ar:{who:"المنشآت والشركات المنضمة إلى النظام المبسط التي لا يتجاوز حجم أعمالها 20 مليون جنيه.",
    docs:["ما يثبت الانضمام إلى النظام المبسط.","مستندات المشروع التي يطلبها برنامج التمويل مع جهاز تنمية المشروعات أو البنك الوسيط."],
    steps:["انضم إلى النظام المبسط أولًا.","اسأل مأموريتك أو جهاز تنمية المشروعات عن البرنامج المتاح.","الشروط (العائد والحدود والضمانات والسداد) تُحدد في البرنامج نفسه.","التطبيق لا يعرض رقمًا غير منشور."]},
 en:{who:"Establishments and companies in the simplified regime with turnover up to EGP 20m.",
    docs:["Evidence of joining the simplified regime.","The project documents the financing programme requires with the development agency or the intermediary bank."],
    steps:["Join the simplified regime first.","Ask your tax office or the development agency about the available programme.","Terms (rate, limits, security, repayment) come from the programme itself.","The app shows no unpublished figure."]}},

"e-clearing":{
 ar:{who:"المسجلون الذين لديهم رصيد دائن ومديونية قائمة في الوقت نفسه.",
    docs:["نموذج (1 مقاصة).","نموذج (15 فحص) الذي يظهر به الرصيد الدائن.","بيان المديونيات المطلوب مقاصتها."],
    steps:["قدّم النموذج 1 مقاصة محددًا الرصيد والفترات والمديونيات.","المصلحة تدرس الطلب: 20 يوم عمل للمفحوص، وشهران لغيره.","المقاصة تُسدد المديونية دون الدخول في إجراءات الرد.","لا رد نقدي في المقاصة؛ للرد النقدي مدخل مستقل."]},
 en:{who:"Registered taxpayers holding a credit balance and a live liability at the same time.",
    docs:["Form 1 (set-off).","Form 15 (inspection) showing the credit balance.","A statement of the liabilities to be set off."],
    steps:["File form 1 stating the balance, periods and liabilities.","The Authority decides: 20 working days if inspected, two months if not.","The set-off settles the liability without the refund route.","No cash is paid out; a refund is a separate entry."]}}
};

/* the block that answers "what do I bring and what do I do": documents, steps, and who it covers.
   It is drawn only from the cited text or the Authority's own statement; an entry whose source
   names no document list says so instead of inventing one. */
function guideBlock(e){
  const g = GUIDE[e.id];
  if(!g) return "";
  const x = (LANG === "en" && g.en) ? g.en : g.ar;
  const li = a => a.map(v=>`<li>${esc(v)}</li>`).join("");
  return `<div class="guide">
    <div class="guiderow"><span class="k">${t("gWho")}</span><span class="v" dir="auto">${esc(x.who)}</span></div>
    <div class="guiderow"><span class="k">${t("gDocs")}</span><ul class="v" dir="auto">${li(x.docs)}</ul></div>
    <div class="guiderow"><span class="k">${t("gSteps")}</span><ol class="v" dir="auto">${li(x.steps)}</ol></div>
  </div>`;
}


/* ================= text matching ================= */
/* Arabic-Indic (٠-٩) and Persian (۰-۹) digits become ASCII before anything reads a
   number, so the matcher, the amount parser, the privacy guard and the OCR text all see the same
   digits the calculator and the ID check expect. */
const AR_DIGITS=/[\u0660-\u0669\u06F0-\u06F9]/;
function toAsciiDigits(s){
  return String(s==null?"":s).replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function(c){
    const n=c.charCodeAt(0);
    return String(n<=0x0669 ? n-0x0660 : n-0x06F0);
  });
}
const DIAC=/[\u064B-\u0652\u0670\u0640]/g;
const COLL={ "عايز":"اريد","عاوز":"اريد","محتاج":"اريد","كام":"كم","امتى":"متى","فين":"اين","ازاي":"كيف","ليه":"لماذا",
  "بتاع":"","بتاعة":"","بتاعت":"","دلوقتي":"الان","مرتب":"راتب","مرتبي":"راتب","شغل":"نشاط","شركتي":"شركه",
  "مشروعي":"مشروع","اقدم":"تقديم","اسجل":"تسجيل","عليا":"مستحق","بيدفع":"يدفع","هيدفع":"يدفع","ضرايب":"ضريبة",
  "الضرايب":"ضريبة","مصلحه":"مصلحة","لسه":"","شغال":"ساري","اتلغى":"الغاء","الغيت":"الغاء","بيتحسب":"حساب","بتتحسب":"حساب"};
const STOP=new Set("من في علي عن الي الى ان ال لا ما هل هو هي انا انت ممكن لو كان كانت عندي مع او ثم قد كل بعض ايضا كذلك ده دي دا كده بس برضو يعني ايه ايش شو اي كيف ازاي اعرف كم كام بكام معلومات سؤال سمحت بعد قبل عند ازاى ليه ليا لي منها فيه فيها ولا لاء ومش مش خالص حاجه حاجة بقى تاني برضه عشان كمان حالا دلوقتي and the for with what how much is are do does of to a an in on my i you tell me please about it its this that these those there here they them their we our us he she his her not no yes if then than so such very too also only even more most less least all any some none other another same own just still now can could would should will shall may might must have has had do did done make makes made get gets got take takes took put off out up down over under from by at or but because while when where who why how many does every each per".split(/\s+/).map(function(w){ return norm(w); }).filter(Boolean));
function norm(s){
  return toAsciiDigits(String(s||"")).toLowerCase().replace(DIAC,"")
    .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/ؤ/g,"و").replace(/ئ/g,"ي")
    .replace(/[^\p{L}\p{N}%]+/gu," ").replace(/\s+/g," ").trim();
}
function toks(s){
  const out=[]; const seen=new Set();
  for(let w of norm(s).split(" ")){
    if(!w) continue;
    /* the definite article comes off before the colloquial map is consulted, so «المرتب» and
       «مرتبي» land on the same token: one of them used to miss the map entirely (1.6.0) */
    const bare = (w.length>3 && w.startsWith("ال")) ? w.slice(2) : w;
    w = COLL[w]!==undefined ? COLL[w] : (COLL[bare]!==undefined ? COLL[bare] : bare);
    if(!w) continue;
    if(STOP.has(w)||w.length<2) continue;
    if(!seen.has(w)){ seen.add(w); out.push(w); }
  }
  return out;
}
let DF=new Map();
let PDF=new Map();
function buildIndex(){
  DF=new Map(); PDF=new Map();
  for(const e of KB){
    const keys = [...(e.keys||[]), ...(e.keysEn||[])];
    const phrases=[], set=new Set(), list=[];
    for(const k of keys){
      const nk = norm(k);
      const tk = toks(k);
      /* a phrase is kept with its own tokens, so the same words can be found even when the
         taxpayer puts a word or two between them (see score) */
      if(nk.includes(" ") && tk.length>1) phrases.push({n:nk, t:tk});
      /* every keyword counts as a keyword, however many words it has: an entry whose keys were
         all multi-word phrases could never anchor a match, so its own title lost to a neighbour. */
      for(const w of tk){
        if(!set.has(w)){ set.add(w); list.push(w); }
      }
    }
    e._ph=phrases; e._set=set; e._list=list;   /* _sec was created empty and never filled (audit 25) */
    /* both titles, not only the one the interface is showing: a bilingual reader types an English
       title in the Arabic view too, and the title is the strongest signal there is (1.6.0) */
    e._title=new Set([...toks(e.ar.t), ...toks(e.en.t)]);
    e._titleN=[norm(e.ar.t), norm(e.en.t)];
    for(const tk of set) DF.set(tk,(DF.get(tk)||0)+1);
  }
  /* how many entries claim each phrase: a law name shared by two entries says much less about
     which entry is meant than a phrase only one entry owns */
  for(const e of KB){
    const ln=norm((e.src&&e.src.law)||"");
    for(const p of e._ph) PDF.set(p.n,(PDF.get(p.n)||0)+(ln.indexOf(p.n)>=0?2:1));
  }
}
const wt = w => { const d=DF.get(w)||0; return d<=2?1.0 : d<=4?0.55 : 0.2; };
/* how much a word says about which entry is meant: a word only one entry claims is worth far more
   than «ضريبة», which most of them claim. Used to weigh a phrase by its most distinctive word. */
const spec = w => { const d=DF.get(w)||0; return d<=2?1.0 : d<=5?0.65 : 0.35; };
const phraseSpec = ts => { let m=0; for(const t of ts){ const s=spec(t); if(s>m) m=s; } return m; };
/* Egyptian Arabic attaches prepositions and possessives to the word: «بضريبة», «أرباحها».
   These variants let a keyword find them without a stemmer that would over-match. */
function variants(w){
  const out=[w];
  /* English plurals: «invoices» never met the key «invoice», so a taxpayer writing "paper invoices"
     was read as if the entry had nothing to say about it (1.7.2) */
  if(/^[a-z]+$/.test(w) && w.length>4 && w.endsWith("s") && !w.endsWith("ss")){
    const stem = w.endsWith("ies") ? w.slice(0,-3)+"y" : w.endsWith("es") ? w.slice(0,-2) : w.slice(0,-1);
    if(stem.length>2 && stem!==w) out.push(stem);
    if(w.endsWith("es")){ const one=w.slice(0,-1); if(one.length>2 && out.indexOf(one)<0) out.push(one); }
  }
  if(w.length>4 && /^[بلوكف]/.test(w)) out.push(w.slice(1));
  if(w.length>5 && /(ها|هم|نا|ات|ين)$/.test(w)) out.push(w.slice(0,-2));
  if(w.length>6 && /(هما|يهم|تها)$/.test(w)) out.push(w.slice(0,-3));
  return out;
}
/* حالات معروفة إنها خارج التغطية — النظام بيعترف بيها بدل ما يقرّبها لمدخل قريب */
const GAPS=[
  {re:/(السعودي|الامارات|دبي|قطر|الكويت|البحرين|عمان|الاردن|تركيا|امريكا|اوروبا|بريطانيا|المانيا|saudi|arabia|uae|dubai|qatar|kuwait|bahrain|jordan|turkey|america|europe|britain|germany|canada)/, msg:"النظام ده مبني على القانون المصري بس، وأي سؤال عن ضريبة في دولة تانية خارج نطاقه — مش هقرب له إجابة مصرية."},
  {re:/(ايجار|موجر|ماجور|ثروه|rental|rent income|landlord|(^| )(rent|rents|renting|tenant)( |$))/, msg:"ضريبة الثروة العقارية على الإيجار حكم مختلف عن ضريبة التصرف في العقار، ومش داخل في قاعدة المعرفة الحالية.",
   en:"The real-estate wealth tax on rent is a different rule from the disposal tax on property, and it is not in this knowledge base."},
  /* الأسهم غير المقيدة (1.7.0): the two share entries cover securities listed on the Egyptian
     Exchange and nothing else, so a share in a closed company, or a sale outside the exchange, is
     still refused rather than answered from them. This must come first, because «غير مقيد» and
     «مش مقيد» both contain «مقيد» and would otherwise read as a listing signal. */
  {re:/(غير مقيد|مش مقيد|غير مدرج|مش مدرج|مقفوله|شركه مقفوله|مش في البورصه|مش في بورصه|unlisted|private company shares|not listed|not on the exchange|off the exchange|off-exchange|over the counter|unquoted|closely held|مش متداوله|غير متداوله|مش متداول|مش بتتداول)/,
   msg:"الأسهم والحصص في شركة مش مقيدة في البورصة ليها أحكام تانية غير اللي في المدخلين الجديدين (اللي بيتكلموا عن الأوراق المالية المقيدة في البورصة المصرية)، ومش مغطّاة هنا.",
   en:"Shares or stakes in a company that is not listed on the exchange follow different rules from the two new entries, which cover securities listed on the Egyptian Exchange; they are not covered here."},
  /* الأرباح الرأسمالية برة البورصة: same narrowing. A capital-gains question about anything other
     than listed securities is still declined; one about listed securities reaches its entry. */
  {re:/^(?!.*(بورصه|بورصة|مقيد|مدرج|مدرجه|listed|stock exchange|egx)).*(راسمالي|capital gain)/,
   msg:"الأرباح الرأسمالية في غير الأوراق المالية المقيدة في البورصة ليها أحكام مش مغطّاة في النسخة دي؛ اللي اتغطى هو التصرف في الأوراق المالية المقيدة في البورصة المصرية.",
   en:"Capital gains outside securities listed on the Egyptian Exchange have their own rules and are not covered here; what is covered is the disposal of listed securities."},
  /* بيع الأسهم: a seller puts the verb before the noun as often as after it, and the old pattern
     only caught «تصرف». Since 1.7.0 a disposal of listed securities is answered by its own entry,
     so this pattern keeps only the disposals that entry does not cover. */
  {re:/^(?!.*(بورصه|بورصة|مقيد|مدرج|مدرجه|listed|stock exchange|egx)).*((بيع|بعت|هبيع|ابيع|شرا|اشتريت|متاجره|تنازل).*(اسهم|حصص|اوراق ماليه)|(اسهم|حصص|اوراق ماليه).*(بعت|هبيع|ابيع|بيع|تنازل))/,
   msg:"التصرف في أسهم أو حصص مش مقيدة في البورصة ليه أحكام مش مغطّاة هنا، ومش هجاوب عليه من مدخل قريب زي التوزيعات أو العقارات.",
   en:"Trading or selling shares or stakes that are not listed on the exchange has rules that are not covered here; I will not answer it from a neighbouring entry such as dividends or property."},
  /* ضريبة السيارات وترخيصها: outside the knowledge base, and the app says so instead of offering
     two tax entries that are not about vehicles */
  {re:/(?=.*(عربيه|سياره|موتوسيكل))(?=.*(ضريبه|ترخيص|جمارك|رخصه|هشتري|اشتري|شراء))|car tax|vehicle tax|car registration|buying a car/,
   msg:"ضريبة السيارات وترخيصها ورسومها مش في قاعدة المعرفة دي: اللي موجود هنا هو ضريبة القيمة المضافة على السلع والخدمات بشكل عام، مش ضريبة المركبات.",
   en:"Vehicle tax and registration fees are not in this knowledge base: what it holds is VAT on goods and services in general, not the tax on vehicles."},
  /* ضريبة القيمة المضافة على التصدير (1.7.1): the rate entry carries one line, that exports are
     zero-rated subject to the executive regulations, and nothing about how the figure is
     worked out. A question asking how it is computed used to get the 14% card at confidence 1.
     Only the calculation question is declined: «التصدير صفر%؟» is what the card does answer. */
  {re:/(?=.*(تصدير|للتصدير|بصدر|نصدر|بيصدر|صادرات|للخارج|export|exports|exporting|exported))(?=.*(بتتحسب|بيتحسب|تتحسب|بيحسب|حساب|ازاي|كيف|calculat|how is|how do))/,
   msg:"طريقة حساب ضريبة القيمة المضافة على التصدير (شرط الصفر% وأوضاعه والخصم المرتبط بيه) مش متنقولة في قاعدة المعرفة دي؛ المدخل بيقول إن التصدير صفر% بشروط اللائحة وبس، فمش هحسب الرقم من عندي.",
   en:"How VAT is worked out on exports (the conditions and formalities behind the zero rate, and the input tax that goes with it) is not quoted in this knowledge base: the entry says only that exports are zero-rated subject to the executive regulations, so it will not work the figure out."},
  /* ضريبة الخصم والإضافة (1.7.1): a different tax from VAT, with its own rates, and the rate card
     was answering it with 14%. Declined rather than answered from a neighbouring entry. */
  {re:/(خصم والاضافه|الخصم والاضافه|خصم واضافه|الخصم من المنبع|withholding)/,
   msg:"ضريبة الخصم والإضافة (الخصم من المنبع) على الخدمات ضريبة تانية غير ضريبة القيمة المضافة بنسبها وشروطها، ومش في قاعدة المعرفة دي، فمش هجاوب عليها بنسبة 14%.",
   en:"Withholding tax on services is a different tax from VAT, with its own rates and conditions, and it is not in this knowledge base; the 14% VAT rate is not an answer to it."},
  /* الإعفاءات (1.7.1): exemptions are a list in the schedule annexed to the law, not a rate, and
     that list is not held here. A question naming goods or services and asking what is exempt used
     to get the 14% card; it is declined instead. */
  {re:/(?=.*(معفا|معفي|معفاه|اعفاء|اعفاه|exempt|exemption))(?=.*(سلع|سلعه|بضائع|خدمات|goods|items|products|services))/,
   msg:"السلع والخدمات المعفاة من ضريبة القيمة المضافة بتبقى قائمة في الجدول المرافق للقانون، مش نسبة، والقائمة دي مش متنقولة هنا، فمش هعدّد إعفاءات من الذاكرة.",
   en:"Goods and services exempt from VAT are a list in the schedule annexed to the law, not a rate; that list is not quoted here, so the app will not name exemptions from memory."},
  {re:/^(?!.*(سقف|تصالح|القانون 7|قانون 7 لسنه 2025|اكتر من اصل|مقابل التأخير|مقابل التاخير)).*(غرامه|غرامات|عقوبه|penalt|fine)/, msg:"الغرامات ومقابل التأخير ليها نصوص ومحاسبة خاصة، ومش مغطّاة هنا عشان الرقم ميتحسبش بالتقريب."},
  {re:/(جمارك|ضريبه جمركيه|تسعير تحويلي|اتفاقيه منع الازدواج|تامينات|تامين اجتماعي|customs|transfer pricing|double tax|social insurance)/, msg:"الموضوع ده خارج قاعدة المعرفة الحالية (جمارك/تسعير تحويلي/اتفاقيات/تأمينات)."},
  /* «ضريبة على الميراث» used to land on the property-disposal or the company-tax entry; neither
     is about inheritance, and the two cards it offered were both wrong (audit 24) */
  /* the app offers «هل في إعفاء ضريبي للشركات الناشئة؟» as a demo of a question it cannot answer,
     so it must not answer it (it used to return the corporate rate card with confidence 1) */
  {re:/(?=.*(ناشي|ناشئ|ستارتب|startup|start-up))(?=.*(اعفاء|معفا|exempt))/,
   msg:"النسخة دي مفيهاش نص بإعفاء ضريبي خاص بالشركات الناشئة، فمش هجاوب من عندي: اللي في القاعدة هو شروط التسجيل والشرائح. أي إعفاء خاص محتاج نص صريح أو رأي مستشار.",
   en:"This build holds no text on a tax exemption for startups, so it will not answer from memory: what it does hold is the registration conditions and the brackets. A specific exemption needs an explicit text or an adviser."},
  /* العملات الرقمية: no published tax text on them is held here, and since 1.7.0 the listed-share
     entry sits close enough in wording that a crypto question would otherwise get a clarify card */
  {re:/(عمله رقميه|عمله مشفره|عملات رقميه|كريبتو|بيتكوين|bitcoin|crypto|digital currency|cryptocurrency)/,
   msg:"العملات الرقمية مش مغطّاة في قاعدة المعرفة دي، ومفيش نص ضريبي منشور فيها هنا، فمش هخمّن.",
   en:"Crypto assets are not covered in this knowledge base and no published tax text on them is held here, so it will not guess."},
  {re:/(ميراث|ارث|التركات|تركات|inheritance|inherited|estate tax)/,
   msg:"ضريبة الميراث والتركات مش مغطّاة في النسخة دي: اللي بيخص العقار الموروث هو ضريبة التصرف (2.5%) لما يتم التصرف فيه، ومفيش هنا نص عن التركات نفسها.",
   en:"Inheritance and estate tax are not covered here: what applies to an inherited property is the 2.5% disposal tax when it is actually disposed of, and this build holds no text on estates."}
];
function score(e, qt, qn){
  let s=0; const hits=new Set(); let anchor=false; let ph=0;
  /* the question's words, plus the forms a preposition or a possessive can turn them into */
  const qset=new Set();
  for(const w of qt) for(const v of variants(w)) qset.add(v);
  for(const p of e._ph){
    const d=PDF.get(p.n)||1;
    const shared = d<=1?1:d<=2?0.5:0.3;
    if(qn.includes(p.n)){
      s += (2.4 + 0.35*p.t.length) * shared;
      hits.add(p.n); anchor=true; ph++;
      continue;
    }
    /* the same words in a different order, or with the taxpayer's own words in between
       («بعت شقة» against «الشقة اللي بعتها»): a weaker signal than the phrase itself, kept for
       keys of two words or more, and weighed by how distinctive the phrase's words are */
    let all=true;
    for(const t of p.t){ if(!qset.has(t)){ all=false; break; } }
    if(all){
      const sp=phraseSpec(p.t);
      s += (1.35 + 0.25*p.t.length) * shared * sp * 0.85;
      hits.add(p.t.join(" ")); ph++;
      if(sp>=0.65) anchor=true;
    }
  }
  for(const w of qt){
    const ww=wt(w);
    let hit=null;
    for(const v of variants(w)){ if(e._set.has(v)){ hit=v; break; } }
    if(hit){ s += ww*(hit===w?1:0.8); hits.add(hit); if(ww>=0.55) anchor=true; continue; }
    if(w.length>4 && ww>=0.55){
      for(const k of e._list){ if(k.length>4 && (k.startsWith(w)||w.startsWith(k))){ s+=0.45*ww; hits.add(w); break; } }
    }
  }
  let ov=0; for(const w of qt) if(e._title.has(w)) ov++;
  s += 0.4*ov;
  /* an entry's own title, asked as a question, is the strongest signal there is */
  if(e._titleN) for(const tn of e._titleN) if(tn.length>6 && qn.includes(tn)){ s += 3.0; break; }
  let qw=0; for(const w of qt) qw+=wt(w);
  /* confidence is the share of the question the entry accounts for, so it lives in [0,1]:
     the old formula produced 1.133, 1.907 and 4.347 and the interface turned those into
     "strong match" without any meaning (audit 19). */
  const raw = s/(1.35+0.75*Math.min(qw,3.2));
  /* phrase evidence is worth a little more than the score alone says: an entry that holds the
     question's own phrase is about the question, while one that merely contains several of its
     words may only be near it. 1.10 is a nudge, not a priority: a much stronger word-level match
     still wins (1.6.0) */
  const eff = raw * (ph ? 1.10 : 1);
  return {s, raw: raw, eff: eff, ph: ph, conf: Math.max(0, Math.min(1, raw)), hits:[...hits], anchor, cover: cover(e, qt)};
}
/* how much of the question the chosen entry actually speaks to: the share of the question's
   own words that appear in its keywords or its title. A card may only claim a strong match,
   and may only wear the "copied from a source" pill as an answer to this question, when this
   is high enough (audit 01/6.5). */
function cover(e, qt){
  if(!qt.length) return 0;
  if(!e._set) buildIndex();   /* the index is built at start-up; a caller that runs earlier still gets a real answer */
  let hit=0;
  for(const w of qt){
    let found=e._title.has(w);
    if(!found) for(const v of variants(w)){ if(e._set.has(v)){ found=true; break; } }
    if(found) hit++;
  }
  return hit/qt.length;
}
/* An answer is only called a sourced answer when it clears both bars: enough confidence on its
   own, and a real margin over the runner-up. Two entries scoring almost the same is a question
   for the user, not an answer. */
const ACCEPT_MIN = 0.55;
const MARGIN = 1.25;
/* A question that asks *when registration is required* must be answered by the registration
   entry, whatever else the words look like. "امتى أكون ملزم بالتسجيل في ضريبة المبيعات؟" used to
   be answered with the 14% rate card, because the rate entry owned the phrase «ضريبة المبيعات»
   and a confident keyword answer could not be corrected (audit 01). */
const INTENTS = [
  {id:"registration", label:"التسجيل", en:"registration",
   re:/(تسجيل|اسجل|بسجل|مسجل|ملزم|سجل في الضريبه|registration|register)/,
   allow:["vat-registration","tax-card","settle-unregistered"]},
  {id:"rate", label:"النسبة", en:"the rate",
   re:/(نسبه|سعر|كام في الميه|٪|%|rate|percent)/,
   allow:["vat-rate","corporate-rate","sme-simplified","dividends","realestate","einvoice","salary-brackets","listing-incentive","delay-cap","solidarity-contribution"]}
];
INTENTS.push({id:"state", label:"أرباح الشركات المملوكة للدولة", en:"state-owned company profits",
   re:/(مملوكه للدوله|ملكيه الدوله|شركات الدوله|شركه الدوله|الخزانه العامه|القطاع العام|state owned|state-owned)/,
   allow:["state-profit-transfer"]});
function intentsOf(qn){ return INTENTS.filter(function(x){ return x.re.test(qn); }); }
function match(q){
  const qn=norm(q), qt=toks(q);
  if(!qt.length) return {kind:"empty"};
  if(!KB.length) return {kind:"empty", ranked:[]};
  if(!KB[0]._ph) buildIndex();   /* the index is built at start-up; matching before that still works */
  for(const g of GAPS) if(g.re.test(qn)) return {kind:"decline", gap:(LANG==="en"&&g.en)?g.en:g.msg, ranked:[]};
  let ranked = KB.map(e=>({e, ...score(e,qt,qn)})).sort((a,b)=>b.eff-a.eff);
  const want = intentsOf(qn);
  if(want.length && ranked.length){
    const ok = KB.filter(function(e){ return want.every(function(w){ return w.allow.indexOf(e.id)>=0; }); })
                 .map(function(e){ return e.id; });
    if(ok.length && ok.indexOf(ranked[0].e.id)<0){
      const fit = ranked.filter(function(r){ return ok.indexOf(r.e.id)>=0; });
      if(fit.length && fit[0].eff >= 0.28 && fit[0].anchor){ ranked = fit; }
      else return {kind:"decline", ranked:ranked, q:q, qn:qn, qt:qt,
        gap: LANG==="en"
          ? "The question is about "+want.map(function(w){return w.en;}).join(" and ")+", and the entry that matched is not. I have no sourced answer for this wording."
          : "السؤال ده عن "+want.map(function(w){return w.label;}).join(" و")+"، والمدخل اللي طابق مش عن كده. مفيش إجابة موثّقة للسؤال بالصيغة دي."};
    }
  }
  const top=ranked[0], second=ranked[1];
  if(!top || top.eff < 0.28 || !top.anchor) return {kind:"decline", ranked:ranked, q:q, qn:qn, qt:qt};
  const close = !!(second && second.anchor && second.eff > 0 && top.eff < second.eff*MARGIN);
  if(top.eff < ACCEPT_MIN || close){
    /* a weak match is not worth a "which one did you mean?" card; only a real near-tie is */
    const opts=[top.e];
    if(top.eff >= 0.45 && second && second.anchor && second.eff > 0.2 && second.e !== top.e) opts.push(second.e);
    if(opts.length>1) return {kind:"clarify", opts:opts, ranked:ranked, lowconf:true};
    return {kind:"decline", ranked:ranked, q:q, qn:qn, qt:qt};
  }
  return {kind:"answer", e:top.e, conf:top.conf, raw:top.raw, eff:top.eff, cover:top.cover, hits:top.hits, ranked:ranked, q:q};
}


/* ================= local semantic model (optional, offline) ================= */
const AI = { st:"off", err:"", ext:null, vec:null, probes:null, loaded:0, need:0, lastMb:-1, patched:false };
const AI_ID = "Xenova/multilingual-e5-small";
const AI_BYTES = 135390915; /* onnx model + tokenizer once decompressed: what it costs in memory while it runs */
const AI_GZ_BYTES = 84906928; /* what the device actually downloads: the two files, gzipped */
const AI_KEY = "muyassir.ai.v1";
function aiPct(){ return AI.need ? Math.min(99, Math.round(AI.loaded / AI.need * 100)) : 0; }
function aiRender(){
  const bar = document.getElementById("aiBar"); if(!bar) return;
  const btn = document.getElementById("aiBtn");
  const sub = document.getElementById("aiSub");
  const ttl = document.getElementById("aiTitle");
  if(ttl) ttl.textContent = t("aiTitle");
  const prog = document.getElementById("aiProg");
  const fill = document.getElementById("aiProgBar");
  bar.classList.toggle("on", AI.st === "ready");
  if(prog) prog.hidden = AI.st !== "loading";
  if(fill) fill.style.width = aiPct() + "%";
  if(AI.st === "ready"){ btn.textContent = t("aiOff"); btn.disabled = false; sub.textContent = t("aiSubOn"); showStorage(); }
  else if(AI.st === "loading"){ btn.textContent = t("aiCancel"); btn.disabled = false; sub.textContent = t("aiProgress") + " — " + aiPct() + "% · " + t("aiSubLoading"); }
  else if(AI.st === "error"){ btn.textContent = t("aiRetry"); btn.disabled = false; sub.textContent = t("aiErr"); }
  else { btn.textContent = t("aiLoad"); btn.disabled = false; sub.textContent = aiConn().metered ? t("aiSubMetered") : t("aiSub"); }
}
/* auto-start rules: the semantic engine is the default path, so the app fetches it without being
   asked, but never on a connection the visitor pays for by the megabyte. It starts once the first
   paint is idle so the page is usable immediately, and a cancel is remembered. */
const AI_AUTO_KEY = "muyassir.ai.auto";
function aiAutoAllowed(){ try{ return localStorage.getItem(AI_AUTO_KEY) !== "0"; }catch(e){ return true; } }
function aiAutoBlock(){ try{ localStorage.setItem(AI_AUTO_KEY, "0"); }catch(e){} }
function aiConn(){
  const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if(!c) return {type:"unknown", metered:true};
  const type = c.type || "unknown";
  const slow = /(^|-)(2g|3g)$/.test(c.effectiveType || "");
  const metered = !!c.saveData || type === "cellular" || type === "wimax" || slow;
  return {type:type, metered:metered};
}
/* the whole rule in one place, so it can be tested without a browser: an explicit off is kept, an
   offline device waits, and a metered, save-data, slow or unknown connection gets a button
   instead of 85 MB of somebody's data */
function aiAutoStartAllowed(pref, conn, online){
  if(pref === "0") return false;
  if(online === false) return false;
  if(!conn || conn.metered) return false;
  return true;
}
function aiMaybeAutoStart(){
  if(AI.st !== "off" || !aiAutoAllowed()) return;
  let pref = null; try{ pref = localStorage.getItem(AI_KEY); }catch(e){}
  const online = (typeof navigator.onLine === "boolean") ? navigator.onLine : true;
  if(!aiAutoStartAllowed(pref, aiConn(), online)) return;
  aiLoad();
}
function aiScheduleAuto(){
  const run = () => setTimeout(() => { if(document.visibilityState === "visible") aiMaybeAutoStart(); }, 1500);
  if(window.requestIdleCallback) requestIdleCallback(run, {timeout:4000}); else setTimeout(run, 2500);
}
/* the model files are stored gzipped in the repo so every file stays small; decompress on the way in */
function aiPatchFetch(){
  if(AI.patched) return; AI.patched = true;
  const orig = window.fetch.bind(window);
  window.fetch = function(input, init){
    const url = typeof input === "string" ? input : (input && input.url) || "";
    const isModel = /\/(model|encoder_model|decoder_model_merged)_quantized\.onnx$/.test(url);
    const isTok = /\/tokenizer\.json$/.test(url);
    if(!isModel && !isTok) return orig(input, init);
    const opts = Object.assign({}, init || {});
    if(AI.ctrl) opts.signal = AI.ctrl.signal;
    return orig(url + ".gz", opts).then(function(r){
      if(!r.ok) throw new Error("ai asset " + r.status);
      /* the bar counts the bytes coming down the wire, because that is what the button promises.
         counting the decompressed stream made it promise 85 MB and climb to 129. */
      const parts = r.body.tee();
      const isVoice = /whisper-base/.test(url);
      const ts = new TransformStream({ transform(ch, ctl){
        if(isVoice){
          VOICE.loaded += ch.byteLength;
          const vmb = (VOICE.loaded / 1048576) | 0;
          if(vmb !== VOICE.lastMb){ VOICE.lastMb = vmb; if(typeof voiceRender === "function") voiceRender(); }
        } else {
          AI.loaded += ch.byteLength;
          const mb = (AI.loaded / 1048576) | 0;
          if(mb !== AI.lastMb){ AI.lastMb = mb; aiRender(); }
        }
        ctl.enqueue(ch);
      }});
      parts[0].pipeThrough(ts).pipeTo(new WritableStream({ write(){} })).catch(function(){});
      const body = parts[1].pipeThrough(new DecompressionStream("gzip"));
      return new Response(body, { headers: { "content-type": isTok ? "application/json" : "application/octet-stream" } });
    });
  };
}
async function aiLoad(){
  if(AI.st === "loading" || AI.st === "ready") return;
  AI.st = "loading"; AI.loaded = 0; AI.need = AI_GZ_BYTES; AI.lastMb = -1; AI.err = "";
  AI.ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
  aiRender();
  try{
    aiPatchFetch();
    const mod = await import("./transformers.min.js");
    const env = mod.env;
    env.allowRemoteModels = false; env.allowLocalModels = true; env.localModelPath = "./models/";
    env.backends.onnx.wasm.numThreads = 1; env.backends.onnx.wasm.wasmPaths = "./";
    if(!env.backends.onnx.wasm.wasmBinary){
      const gz = await window.fetch("./ort-wasm-simd-threaded.asyncify.wasm.gz");
      if(!gz.ok) throw new Error("wasm " + gz.status);
      env.backends.onnx.wasm.wasmBinary = await new Response(gz.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    }
    const idxRes = await window.fetch("./ai-index.json");
    if(!idxRes.ok) throw new Error("index " + idxRes.status);
    const idx = await idxRes.json();
    AI.vec = idx.entries; AI.probes = idx.probes;
    AI.ext = await mod.pipeline("feature-extraction", AI_ID, { dtype: "q8" });
    AI.st = "ready";
    try{ localStorage.setItem(AI_KEY, "1"); }catch(e){}
  }catch(e){
    if(e && (e.name === "AbortError" || (AI.ctrl && AI.ctrl.signal && AI.ctrl.signal.aborted))){
      AI.st = "off"; AI.err = ""; AI.loaded = 0; AI.lastMb = -1;
      aiAutoBlock();
      try{ localStorage.setItem(AI_KEY, "0"); }catch(_){}
    } else {
      /* a failed download is not a decision: the preference stays unset, so the next visit and the
         next 'online' event try again. Only the visitor switches the engine off. */
      AI.st = "error"; AI.err = String((e && e.message) || e);
    }
  }
  aiRender();
}
function aiCancel(){
  if(AI.ctrl) try{ AI.ctrl.abort(); }catch(e){}
  AI.st = "off"; AI.loaded = 0; AI.lastMb = -1;
  aiAutoBlock();
  try{ localStorage.setItem(AI_KEY, "0"); }catch(e){}
  aiRender(); toast(t("aiCancelled"));
}
function aiOff(){
  AI.ext = null; AI.st = "off";
  aiAutoBlock();
  try{ localStorage.setItem(AI_KEY, "0"); }catch(e){}
  aiRender();
}
function aiCos(a, b){ let s = 0; for(let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
async function aiRank(q){
  if(AI.st !== "ready" || !AI.ext) return null;
  const out = await AI.ext(["query: " + q], { pooling: "mean", normalize: true });
  const v = out.tolist()[0];
  let b1 = null, b2 = null;
  for(const id in AI.vec){
    const s = aiCos(v, AI.vec[id]);
    if(!b1 || s > b1.s){ b2 = b1; b1 = { id: id, s: s }; }
    else if(!b2 || s > b2.s){ b2 = { id: id, s: s }; }
  }
  let pr = -1;
  for(const p of AI.probes){ const s = aiCos(v, p.v); if(s > pr) pr = s; }
  return { id: b1.id, s1: b1.s, id2: b2 ? b2.id : null, s2: b2 ? b2.s : 0, probe: pr };
}
/* the model only chooses the entry. The text, the source and the validity date are the fixed ones. */
async function matchAI(q){
  const base = match(q);
  if(AI.st !== "ready") return base;
  let r = null;
  try{ r = await aiRank(q); }catch(e){ return base; }
  if(!r) return base;
  return aiDecide(base, r);
}
/* What the semantic engine is allowed to decide, kept in one place so it can be tested without a
   model. The embedding matcher is the selector and the keyword scorer is the verifier:
   - a curated out-of-coverage decline stays absolute, and a question nearer the out-of-coverage
     probes than any entry is declined whatever the keyword scorer made of it;
   - a keyword answer that is itself weak (the card would carry «weak match — check it») may be
     replaced by a confident model pick, because that is the answer the app already asks the reader
     to double-check;
   - a keyword answer is never downgraded to a question, however weak it is: asking the reader to
     pick between two entries is worse than the weak answer the app would flag itself;
   - a keyword answer that is strong is never swapped: it was the more accurate of the two on the
     routing sets, and the engine must not be worse than the fallback under it;
   - a model answer needs a high score of its own and a real gap over the runner-up. */
function aiDecide(base, r){
  if(base.kind === "decline" && base.gap) return base;            /* curated out-of-coverage stays absolute */
  if(r.probe > r.s1 + 0.05) return { kind: "decline", ranked: base.ranked || [], q: base.q, aiDecline: true };
  const kwAnswer = base.kind === "answer";
  const kwStrong = kwAnswer
    && (typeof base.cover === "number" ? base.cover : 1) >= 0.6
    && (base.conf || 0) >= 0.85;
  if(kwStrong) return base;
  const margin = r.s1 - (r.s2 || 0);
  /* an answer the keyword matcher could not reach needs a high score of its own, plus a real gap
     over the runner-up (or a score high enough to stand on its own) */
  if(r.s1 >= 0.88 && (margin >= 0.012 || r.s1 >= 0.93)){
    const e = KB.find(function(x){ return x.id === r.id; });
    if(e) return { kind: "answer", e: e, conf: Math.min(0.99, r.s1), hits: [], ranked: base.ranked || [], ai: true, sim: r.s1 };
  }
  /* Only a real tie is worth a question: the two candidates within 0.006 of each other, the
     runner-up itself a plausible match, and the top too low to answer on its own. */
  if(!kwAnswer && r.s1 >= 0.80 && r.s1 < 0.93 && margin <= 0.006 && r.id2 && (r.s2 || 0) >= 0.85){
    const e1 = KB.find(function(x){ return x.id === r.id; });
    const e2 = KB.find(function(x){ return x.id === r.id2; });
    if(e1 && e2) return { kind: "clarify", opts: [e1, e2], ranked: base.ranked || [] };
  }
  return base;
}
function aiBoot(){
  let pref = null;
  try{ pref = localStorage.getItem(AI_KEY); }catch(e){}
  if(pref === "0") return;          /* the visitor turned it off or cancelled: that choice is kept */
  if(pref === "1"){ aiLoad(); return; }  /* loaded here before: it comes from the device cache */
  aiScheduleAuto();                 /* first visit: the engine is the default path, so fetch it */
  /* a first attempt that failed because the device was offline must not cost the whole visit */
  if(typeof window.addEventListener === "function"){
    window.addEventListener("online", function(){
      if((AI.st === "off" || AI.st === "error") && aiAutoAllowed() && !aiConn().metered) aiLoad();
    });
  }
}
window.__AI = AI;
(function(){
  const b = document.getElementById("aiBtn");
  if(b) b.addEventListener("click", function(){
    if(AI.st === "ready") aiOff();
    else if(AI.st === "loading") aiCancel();
    else aiLoad();
  });
})();

/* ================= numbers ================= */
/* Art. 8 of the Income Tax Law 91/2005, replaced by Law 7/2024. Above EGP 600,000 of net income
   the article prints a different column per income band that withdraws the lower bands, and the
   published table does not settle how the Art. 13(1) personal exemption meets those columns.
   This app computes the up-to-600,000 column only and asks above that instead of printing a
   figure the text does not support. */
const BR=[[40000,0],[55000,.10],[70000,.15],[200000,.20],[400000,.225],[600000,.25]];
function salaryTax(net){
  if(!isFinite(net) || net<0) return {invalid:true};
  const n=Math.floor(net/10)*10;
  if(n>600000) return {over600k:true};
  const base=Math.max(0, n-20000);
  let rest=base, tax=0, lo=0, rows=[];
  for(const [cap,rate] of BR){
    if(rest<=0) break;
    const slice=Math.min(rest, cap-lo);
    const amt=slice*rate; tax+=amt;
    rows.push({from:lo+1, to:cap, slice, rate, amt});
    rest-=slice; lo=cap;
  }
  return {base, tax, rows, over600k:false};
}
/* Art. 10 of Law 6/2025: "less than 500,000", then "reaching X and less than Y", and the top band
   "reaching 10,000,000 and not exceeding 20,000,000" — so exactly 20,000,000 is inside the regime. */
const SME=[[500000,.004],[2000000,.005],[3000000,.0075],[10000000,.01],[20000000,.015]];
const SME_OVERRUN_CAP=24000000;  /* 20,000,000 plus the 20% margin allowed once by the same article */
function smeTax(turnover){
  if(!isFinite(turnover) || turnover<0) return {invalid:true};
  for(let i=0;i<SME.length;i++){
    const cap=SME[i][0], r=SME[i][1];
    if(turnover<cap || (i===SME.length-1 && turnover<=cap)) return {rate:r, tax:turnover*r, cap};
  }
  return {overrun:true, turnover};
}
const fmt = n => (Math.round(n*100)/100).toLocaleString("en-US",{maximumFractionDigits:2});
/* One format per language. The header badge said «٧ ديسمبر ٢٠٢٦», the source card printed
   «2026-12-08» and the entry count was «13» next to «١٣» in the same screen (audit 23). */
function fmtDate(iso){
  const str = String(iso||"");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parts = str.split("-").map(Number);
  const dt = new Date(Date.UTC(parts[0], parts[1]-1, parts[2]));
  try{ return dt.toLocaleDateString(LANG==="en"?"en-GB":"ar-EG",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}); }
  catch(e){ return str; }
}
function fmtNum(v){ try{ return Number(v).toLocaleString(LANG==="en"?"en-US":"ar-EG"); }catch(e){ return String(v); } }

/* ================= state ================= */
const HKEY="muyassir.handoff.v1";
let handoff = [];
try{ handoff = JSON.parse(localStorage.getItem(HKEY)||"[]"); }catch(e){ handoff=[]; }
function saveHandoff(){ try{ localStorage.setItem(HKEY, JSON.stringify(handoff)); }catch(e){} renderHandoff(); }
/* ---------- local question counter (no analytics service, nothing leaves the device) ---------- */
const STATS_KEY = "muyassir.stats.v2";
const STATS_OLD = "muyassir.stats.v1";
function statsRead(){
  try{ const j=JSON.parse(localStorage.getItem(STATS_KEY)||"{}");
    if(!j || typeof j!=="object") return {total:0, by:{}};
    j.total = j.total||0; j.by = j.by||{}; return j;
  }catch(e){ return {total:0, by:{}}; }
}
/* The counter is anonymous: how many questions were asked, and which entry answered them. It
   never holds the question. The old key held the question text itself, phone numbers included,
   which contradicted the promise printed under the box (audit 04). */
/* Two counters, one rule: neither holds the question, only which entry answered it and how many
   times. The day buckets are what makes an export mergeable: two devices' files add up per day
   without either side learning anything about the other's questions. */
function statsDay(){ const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function statsBump(entryId){
  const st = statsRead();
  const id = String(entryId||"none").slice(0,40);
  st.total = (st.total||0)+1;
  st.by[id] = (st.by[id]||0)+1;
  st.last = statsDay();
  if(!st.days || typeof st.days!=="object") st.days = {};
  const day = st.days[st.last] || (st.days[st.last] = {total:0, by:{}});
  day.total = (day.total||0)+1;
  day.by[id] = (day.by[id]||0)+1;
  const keys = Object.keys(st.by).sort((a,b)=>st.by[b]-st.by[a]).slice(0,40);
  const by = {}; keys.forEach(k=>by[k]=st.by[k]); st.by = by;
  try{ localStorage.setItem(STATS_KEY, JSON.stringify(st)); }catch(e){}
  renderStats();
}
/* ---------- merging several devices' anonymous summaries ---------- */
const AGG_FORMAT = "muyassir-aggregate";
const MKEY = "muyassir.stats.merged.v1";
function mergedRead(){
  try{ const j=JSON.parse(localStorage.getItem(MKEY)||"{}");
    if(!j || typeof j!=="object") return {files:0, days:{}};
    if(!j.days || typeof j.days!=="object") j.days={};
    return {files:j.files||0, days:j.days, at:j.at||"", seen:Array.isArray(j.seen)?j.seen:[]};
  }catch(e){ return {files:0, days:{}, seen:[]}; }
}
function mergedSave(m){ try{ localStorage.setItem(MKEY, JSON.stringify(m)); }catch(e){} }
/* the summary a device hands to a staff member: counts per day per entry, no question text */
function statsAggregate(){
  const st = statsRead();
  const days = (st.days && typeof st.days==="object") ? JSON.parse(JSON.stringify(st.days)) : {};
  /* a counter written by an older build has no day buckets: it goes out under its last day and is
     marked, instead of being spread over days it cannot be attributed to */
  if(!Object.keys(days).length && (st.total||0)>0){
    days[st.last||statsDay()] = {total:st.total||0, by:st.by||{}, legacy:true};
  }
  return {format:AGG_FORMAT, v:1, app:APP_VERSION, at:new Date().toISOString(), days:days};
}
function statsMergeObj(j){
  if(!j || j.format!==AGG_FORMAT || !j.days || typeof j.days!=="object") return false;
  const m = mergedRead();
  /* the same file merged twice must not count twice: its own export stamp is the identity */
  const stamp=String(j.at||"");
  if(stamp){ m.seen = Array.isArray(m.seen)? m.seen : []; if(m.seen.indexOf(stamp)>=0) return "dup"; }
  let added = 0;
  for(const day in j.days){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    const src = j.days[day] || {}, tgt = m.days[day] || (m.days[day] = {total:0, by:{}});
    const n = Number(src.total)||0;
    if(n>0){ tgt.total = (tgt.total||0)+n; added += n; }
    for(const id in (src.by||{})){
      const k = String(id).slice(0,40), c = Number(src.by[id])||0;
      if(c>0) tgt.by[k] = (tgt.by[k]||0)+c;
    }
  }
  if(!added) return false;
  if(stamp) m.seen.push(stamp);
  m.files = (m.files||0)+1; m.at = new Date().toISOString();
  mergedSave(m); renderStats();
  return true;
}
function mergedTotals(){
  const m = mergedRead(), by = {};
  let total = 0, first = "", last = "";
  for(const day of Object.keys(m.days).sort()){
    const d = m.days[day] || {};
    total += Number(d.total)||0;
    for(const id in (d.by||{})) by[id] = (by[id]||0) + (Number(d.by[id])||0);
    if(!first) first = day; last = day;
  }
  return {files:m.files||0, total:total, by:by, first:first, last:last};
}
function renderStats(){
  const box = document.getElementById("statsList"); if(!box) return;
  const st = statsRead();
  const mg = mergedTotals();
  /* a merged summary, once one is loaded, is the number worth showing: it is what a staff member
     can actually read something from. The device's own count stays under it, labelled. */
  const useMerged = mg.files>0 && mg.total>0;
  const by = useMerged ? mg.by : (st.by||{});
  const total = useMerged ? mg.total : (st.total||0);
  const rows = Object.keys(by).map(k=>({id:k, n:by[k]})).sort((a,b)=>b.n-a.n).slice(0,5);
  const titleOf = id => { const e=KB.find(x=>x.id===id); return e ? (LANG==="en"?e.en.t:e.ar.t) : t("statsNoEntry"); };
  box.innerHTML = rows.length
    ? `<div class="kpi"><span>${esc(useMerged ? t("statsMergedTotal") : t("statsTotal"))}</span><b>${fmtNum(total)}</b></div>` +
      rows.map(r=>`<div class="kpi"><span dir="auto" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(titleOf(r.id))}</span><b>${fmtNum(r.n)}</b></div>`).join("")
    : `<p class="note">${t("statsEmpty")}</p>`;
  const note = document.getElementById("statsMergedNote");
  if(note){
    note.textContent = useMerged
      ? t("statsMergedFrom").replace("{f}", fmtNum(mg.files)).replace("{a}", fmtNum(mg.total)).replace("{d}", fmtNum(st.total||0))
      : t("statsLocalOnly");
  }
}
let turns = [];   /* this session's exchanges, in memory only, so an export can carry them */
/* an older build could store a question holding a national ID or a tax number (Arabic-Indic
   digits slipped past the guard). Those keys are removed from this device on boot. */
function purgeStoredIds(){
  /* the old counter stored whole questions; it is deleted rather than migrated */
  try{ if(localStorage.getItem(STATS_OLD)!==null) localStorage.removeItem(STATS_OLD); }catch(e){}
  try{
    const ho=JSON.parse(localStorage.getItem(HKEY)||"[]");
    if(Array.isArray(ho)){
      const kept=ho.filter(function(h){ return !idHit(h&&h.q); });
      if(kept.length!==ho.length){ handoff=kept; localStorage.setItem(HKEY, JSON.stringify(kept)); }
    }
  }catch(e){}
  try{
    const rv=JSON.parse(localStorage.getItem(REVIEW_KEY)||"[]");
    if(Array.isArray(rv)){
      const kept=rv.filter(function(x){ return !idHit(x&&x.q); });
      if(kept.length!==rv.length) localStorage.setItem(REVIEW_KEY, JSON.stringify(kept));
    }
  }catch(e){}
}
function addHandoff(q, why){
  if(idHit(q)){ toast(t("privBlockedToast")); return; }
  const ctx = turns.slice(-3).map(x=>({q:x.q, a:x.a}));
  handoff.unshift({q:q, t:new Date().toISOString(), why: why||t("declineBody"), ctx:ctx});
  saveHandoff(); toast(t("handAdded"));
}
function noteTurn(q, a){ turns.push({q:q, a:a}); if(turns.length>8) turns.shift(); }
function toast(msg){ const el=document.getElementById("toast"); el.textContent=msg; el.classList.add("show"); clearTimeout(el._h); el._h=setTimeout(()=>el.classList.remove("show"),1900); }
/* Escaping for both contexts. The old version escaped & < > only, and the result was put inside
   attribute values, so a double quote in a question closed the attribute and added a handler
   (audit 03). Quotes are escaped now, and nothing the user typed is written into an attribute at
   all: a button carries a generated key and the text lives in the map below. */
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
  .replace(/"/g,"&quot;").replace(/'/g,"&#39;").replace(/`/g,"&#96;");
let _dk = 0;
const DATA = new Map();
function keep(v){ const k = "k"+(++_dk); DATA.set(k, v); return k; }
function dat(k){ return DATA.get(k); }
/* the question the user typed is shown as text, never as markup */
function pushUser(q){
  const d = document.createElement("div");
  d.className = "msg user";
  d.textContent = q;
  stream.appendChild(d);
  const go=()=>{ stream.scrollTop=stream.scrollHeight+999; };
  requestAnimationFrame(go); setTimeout(go,80);
}
const bodyHTML = txt => {
  const out=[]; let inList=false;
  for(const raw of txt.split("\n")){
    const l=raw.trim();
    if(l.startsWith("- ")){
      if(!inList){ out.push("<ul>"); inList=true; }
      out.push("<li>"+esc(l.slice(2))+"</li>");
    } else {
      if(inList){ out.push("</ul>"); inList=false; }
      if(l) out.push("<p>"+esc(l)+"</p>");
    }
  }
  if(inList) out.push("</ul>");
  return out.join("");
};

/* ================= renderers ================= */
/* only a government domain is presented as the official text; any other link is just a source */
const OFFICIAL_HOST=/(^|\.)gov\.eg$/i;
function isOfficialUrl(u){ try{ return OFFICIAL_HOST.test(new URL(u, location.href).hostname); }catch(e){ return false; } }
function openSrcLabel(u){ return t(isOfficialUrl(u) ? "openSrc" : "openSrcOther"); }
function srcBlock(e){
  const s=e.src;
  const st = s.status==="ended" ? `<span class="tag dead">${t("ended")}</span>` : `<span class="tag live">${t("live")}</span>`;
  return `<div class="src">
    <div class="srcrow"><span class="k" dir="auto">${t("law")}</span><span class="v" dir="auto"><b>${esc(s.law)}</b></span></div>
    <div class="srcrow"><span class="k" dir="auto">${t("art")}</span><span class="v" dir="auto">${esc(s.art)}</span></div>
    <div class="srcrow"><span class="k" dir="auto">${t("from")}</span><span class="v" dir="auto">${esc(s.from)} · ${st}</span></div>
    <div class="srcrow"><span class="k" dir="auto">${t("checked")}</span><span class="v" dir="auto">${esc(fmtDate(s.verified||VERIFIED))}${s.textAsOf? " · "+esc(t("textAsOf")+" "+s.textAsOf):""}${s.note? " — "+esc(s.note):""}</span></div>
    <div class="srcrow"><span class="k" dir="auto">${t("th5")}</span><span class="v" dir="auto"><a href="${s.url}" target="_blank" rel="noopener">${esc(s.urlLabel||s.url)}</a></span></div>
  </div>`;
}
/* follow-up questions come from the knowledge base itself: other entries that share key terms
   with the one that matched, or cite the same law. Nothing is generated. */
/* Three follow-ups for every entry, built from the knowledge base itself: entries that share key
   terms score highest, then entries on the same law, then entries in force in the same period.
   Nothing is generated and every suggestion is another sourced entry. */
function followUps(e, n){
  n = n || 3;
  const wordsOf = x => new Set(toks((LANG==="en"?x.en.t:x.ar.t)+" "+((x.keys||[]).join(" "))+" "+((x.keysEn||[]).join(" "))));
  const mine = wordsOf(e);
  const scored = KB.filter(x=>x.id!==e.id).map(x=>{
    /* a rare shared word says more about relatedness than a word every entry uses */
    let shared=0; for(const w of wordsOf(x)) if(mine.has(w)) shared += 1/(1+(DF.get(w)||0));
    const sameLaw = (x.src && e.src && x.src.law === e.src.law) ? 2 : 0;
    const sameFrom = (x.src && e.src && x.src.from === e.src.from) ? 1 : 0;
    const sameStatus = (x.src && e.src && x.src.status === e.src.status) ? 1 : 0;
    return {x:x, s:shared*3+sameLaw+sameFrom+sameStatus};
  }).sort((a,b)=> b.s-a.s || (a.x.id<b.x.id?-1:1));
  return scored.slice(0,n).map(o=> LANG==="en" ? o.x.en.t : o.x.ar.t);
}
function fuBlock(e){
  const f=followUps(e,3);
  if(!f.length) return "";
  return `<p class="hint" style="margin:10px 0 0">${t("followUp")}</p><div class="chips">${f.map(x=>`<button class="chip" data-q="${esc(x)}">${esc(x)}</button>`).join("")}</div>`;
}
function answerCard(e, conf, hits, q, ai, cover){
  /* A card may only call the match strong when the entry actually speaks to the question's own
     words. Confidence alone is not enough: the VAT rate card scored 1.133 on a registration
     question and wore "strong match" (audit 01, 19). */
  const cov = (typeof cover === "number") ? cover : 1;
  const label = (cov>=0.6 && conf>=0.85) ? t("confHigh") : (cov>=0.4 && conf>=0.55) ? t("confMid") : t("confLow");
  const weak = cov<0.5 ? `<p class="note" style="margin:8px 0 0;color:var(--amber)">${t("weakCover")}</p>` : "";
  return `<div class="msg bot">
    <div class="msghead"><span class="pill verified" title="${esc(t("verifiedDef"))}">✓ ${t("verified")}</span><span class="pill">${label}</span>${ai?`<span class="pill ai">${t("aiTag")}</span>`:""}</div>
    <h3 style="margin:0 0 8px;font-size:16.5px">${esc(LANG==="en"?e.en.t:e.ar.t)}</h3>
    <div class="ans" dir="auto">${bodyHTML(LANG==="en"?e.en.a:arText(e))}</div>
    ${guideBlock(e)}
    <p class="indic">${t("indicative")}</p>
    ${srcBlock(e)}
    <div class="matchline">${ai? t("aiMatchline") : t("matched")+": "+hits.slice(0,6).map(h=>"<code>"+esc(h)+"</code>").join(" ")}</div>
    ${weak}
    ${fuBlock(e)}
    <div class="acts">
      <a class="btn" href="${esc(e.src.url)}" target="_blank" rel="noopener">↗ ${openSrcLabel(e.src.url)}</a>
      <button class="btn" data-copy="${keep((LANG==="en"?e.en.a:arText(e)).replace(/\n/g," "))}">${t("copy")}</button>
      <button class="btn" data-hand="${keep(q)}" data-why="${keep(t("notMineWhy"))}">${t("notMine")}</button>
    </div>
  </div>`;
}
function declineCard(q, ranked, gap){
  const sug = (ranked||[]).slice(0,2).filter(r=>r.conf>0.22).map(r=>LANG==="en"?r.e.en.t:r.e.ar.t);
  return `<div class="msg bot">
    <div class="msghead"><span class="pill decline">${t("declinePill")}</span></div>
    <h3 style="margin:0 0 8px;font-size:16.5px">${t("declineT")}</h3>
    <p class="ans" style="margin:0">${gap? esc(gap) : t("declineBody")}</p>
    ${sug.length?`<p class="hint" style="margin:10px 0 0">${t("declineMaybe")}</p><div class="chips">${sug.map(s=>`<button class="chip" data-q="${esc(s)}">${esc(s)}</button>`).join("")}</div>`:""}
    <div class="acts"><button class="btn primary" data-hand="${keep(q)}" data-why="${keep(gap? gap : t("declineBody"))}">${t("declineHand")}</button></div>
    <p class="matchline">${t("declineNote")}</p>
  </div>`;
}
function clarLabel(e){ return (LANG==="en" ? (e.shortEn||e.en.t) : (e.short||e.ar.t)); }
function clarifyCard(opts){
  return `<div class="msg bot">
    <div class="msghead"><span class="pill warn">؟</span></div>
    <h3 style="margin:0 0 10px;font-size:16px">${t("clarifyT")}</h3>
    <div class="chips">${opts.map(e=>`<button class="chip" data-q="${esc(LANG==="en"?e.en.t:e.ar.t)}">${esc(clarLabel(e))}</button>`).join("")}</div>
  </div>`;
}
function salaryOverCard(value){
  const en=LANG==="en";
  return `<div class="msg bot">
    <div class="msghead"><span class="pill warn">${en?"Clarify":"محتاج توضيح"}</span></div>
    <h3 style="margin:0 0 8px;font-size:16.5px">${en?"Net income above EGP 600,000":"صافي الدخل فوق 600,000 جنيه"}</h3>
    <p class="ans" style="margin:0">${en
      ? "Above EGP 600,000 of annual net income, Article 8 (as replaced by Law 7 of 2024) switches to a different column per income band that withdraws the lower bands step by step, and above EGP 1,200,000 the excess is taxed at 27.5%. The published table does not settle how the EGP 20,000 personal exemption meets those columns, so this calculator does not print a figure for this range. Check it at your tax office or with your accountant; the official text is in the link."
      : "فوق 600,000 جنيه صافي دخل سنوي، المادة 8 (المستبدلة بالقانون 7 لسنة 2024) بتحوّل لجدول تاني: كل شريحة دخل ليها عمود بيشيل الشرائح الأدنى بالتدريج، وفوق 1,200,000 الزيادة عليها 27.5%. الجدول المنشور مش بيحدد إزاي الإعفاء الشخصي 20,000 بيتقاطع مع الأعمدة دي، فالحاسبة مش بتحسب الحالة دي ومش بتحط رقم. راجع مأموريتك أو محاسبك، والنص الرسمي في الرابط."}</p>
    <p class="indic">${t("indicative")}</p>
    ${srcBlock(KB.find(e=>e.id==="salary-brackets"))}
    ${fuBlock(KB.find(e=>e.id==="salary-brackets"))}
    <div class="acts"><a class="btn" href="${KB.find(e=>e.id==="salary-brackets").src.url}" target="_blank" rel="noopener">↗ ${openSrcLabel(KB.find(e=>e.id==="salary-brackets").src.url)}</a><button class="btn" data-hand="${keep(t("calcHand")+value)}" data-why="${keep(t("notMineWhy"))}">${t("notMine")}</button></div>
  </div>`;
}
function smeOverrunCard(value){
  const en=LANG==="en";
  const within = value <= SME_OVERRUN_CAP;
  const body = en
    ? (within
      ? "Article 10 of Law 6 of 2025 lets a project that goes over EGP 20,000,000 in any year within five years of opting in keep the 1.5% rate, if the excess is no more than 20% (up to EGP 24,000,000) and happens once only. Whether that applies depends on your case, so no figure is shown: confirm it at your tax office."
      : "Article 10 of Law 6 of 2025 keeps the benefit only where the excess over EGP 20,000,000 is no more than 20% and happens once within five years of opting in. This turnover is above that margin, so the law ends the benefit from the following year. No figure is shown here; confirm at your tax office.")
    : (within
      ? "المادة 10 من القانون 6 لسنة 2025 بتسمح للمشروع اللي بيعدّي 20 مليون في أي سنة خلال 5 سنين من طلب الاستفادة إنه يفضل بنسبة 1.5%، بشرط إن الزيادة متعديش 20% (يعني لحد 24 مليون) وإنها تكون مرة واحدة بس. استيفاء الشرطين بيتوقف على حالتك، فمفيش رقم معروض: أكدها في مأموريتك."
      : "المادة 10 من القانون 6 لسنة 2025 بتحفظ الاستفادة بس لو الزيادة على 20 مليون متعديش 20% ومرة واحدة خلال 5 سنين من طلب الاستفادة. حجم الأعمال ده فوق الحد ده، والقانون بيوقف الاستفادة من السنة اللي بعدها. مفيش رقم معروض هنا؛ أكد الحالة في مأموريتك.");
  return `<div class="msg bot">
    <div class="msghead"><span class="pill warn">${en?"Clarify":"محتاج توضيح"}</span></div>
    <h3 style="margin:0 0 8px;font-size:16.5px">${en?"Turnover above EGP 20,000,000":"حجم الأعمال فوق 20 مليون جنيه"}</h3>
    <p class="ans" style="margin:0">${body}</p>
    <p class="indic">${t("indicative")}</p>
    ${srcBlock(KB.find(e=>e.id==="sme-simplified"))}
    ${fuBlock(KB.find(e=>e.id==="sme-simplified"))}
    <div class="acts"><a class="btn" href="${KB.find(e=>e.id==="sme-simplified").src.url}" target="_blank" rel="noopener">↗ ${openSrcLabel(KB.find(e=>e.id==="sme-simplified").src.url)}</a><button class="btn" data-hand="${keep(t("calcHand")+value)}" data-why="${keep(t("notMineWhy"))}">${t("notMine")}</button></div>
  </div>`;
}
function calcCard(kind, value){
  value = Math.max(0, Number(value)||0);   /* a negative or non-numeric amount is never computed */
  if(kind==="salary"){
    const r=salaryTax(value);
    if(r.over600k) return salaryOverCard(value);
    const rows=r.rows.filter(x=>x.slice>0).map(x=>`<tr><td>${fmt(x.from)} – ${x.to?fmt(x.to):"∞"}</td><td>${fmt(x.slice)}</td><td>${(x.rate*100)}%</td><td>${fmt(x.amt)}</td></tr>`).join("");
    return `<div class="msg bot">
      <div class="msghead"><span class="pill verified" title="${esc(t("verifiedDef"))}">✓ ${t("calcPill")}</span></div>
      <h3 style="margin:0 0 8px;font-size:16.5px">${LANG==="en"?"Salary tax on ":"ضريبة على صافي دخل سنوي "}${fmt(value)}</h3>
      <div class="out"><div class="big">${fmt(r.tax)} ${LANG==="en"?"EGP":"جنيه"}</div>
        <div class="small">${LANG==="en"?"after the 20,000 personal exemption; taxable base ":"بعد الإعفاء الشخصي 20,000؛ الوعاء "}${fmt(r.base)}</div></div>
      <p class="indic">${t("indicative")}</p>
      <table class="breakdown"><thead><tr><th>${LANG==="en"?"Band":"الشريحة"}</th><th>${LANG==="en"?"Amount":"المبلغ"}</th><th>${LANG==="en"?"Rate":"النسبة"}</th><th>${LANG==="en"?"Tax":"الضريبة"}</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="acts"><a class="btn" href="${KB.find(e=>e.id==="salary-brackets").src.url}" target="_blank" rel="noopener">↗ ${openSrcLabel(KB.find(e=>e.id==="salary-brackets").src.url)}</a><button class="btn" data-hand="${keep(t("calcHand")+value)}" data-why="${keep(t("notMineWhy"))}">${t("notMine")}</button></div>
      ${srcBlock(KB.find(e=>e.id==="salary-brackets"))}
      ${fuBlock(KB.find(e=>e.id==="salary-brackets"))}
    </div>`;
  }
  if(kind==="sme"){
    const r=smeTax(value);
    if(r.overrun) return smeOverrunCard(value);
    return `<div class="msg bot">
      <div class="msghead"><span class="pill verified" title="${esc(t("verifiedDef"))}">✓ ${t("calcPill")}</span></div>
      <h3 style="margin:0 0 8px;font-size:16.5px">${LANG==="en"?"Simplified tax on turnover ":"الضريبة المبسطة على حجم أعمال "}${fmt(value)}</h3>
      <div class="out"><div class="big">${fmt(r.tax)} ${LANG==="en"?"EGP":"جنيه"}</div>
        <div class="small">${LANG==="en"?"rate ":"النسبة "}${(r.rate*100)}% ${LANG==="en"?"of turnover (Art. 10, Law 6 of 2025)":"من حجم الأعمال (م 10 من القانون 6 لسنة 2025)"}</div></div>
      <p class="indic">${t("indicative")}</p>
      <p class="basis">${LANG==="en"?"Assumes the business opted in, files on time, joined the e-invoice system, and is not an excluded consultancy (Art. 4).":"بافتراض إن المشروع طلب الاستفادة، وبيقدم الإقرارات في مواعيدها، ومنضم لمنظومة الفاتورة الإلكترونية، ومش من الأنشطة المستثناة في المادة 4."}</p>
      ${srcBlock(KB.find(e=>e.id==="sme-simplified"))}
      ${fuBlock(KB.find(e=>e.id==="sme-simplified"))}
      <div class="acts"><a class="btn" href="${KB.find(e=>e.id==="sme-simplified").src.url}" target="_blank" rel="noopener">↗ ${openSrcLabel(KB.find(e=>e.id==="sme-simplified").src.url)}</a><button class="btn" data-hand="${keep(t("calcHand")+value)}" data-why="${keep(t("notMineWhy"))}">${t("notMine")}</button></div>
    </div>`;
  }
  return "";
}

/* ================= chat ================= */
const stream=document.getElementById("stream");
function push(html){ stream.insertAdjacentHTML("beforeend", html); const go=()=>{ stream.scrollTop=stream.scrollHeight+999; }; requestAnimationFrame(go); setTimeout(go,80); setTimeout(go,260); }
/* The amount is read from the raw question, before the matcher normalises it: normalising turns
   "800,000" into "800 000" and the old pattern then took the first group only, so 800,000 became
   800, 20,000,000 became 20, and a single group or "مليون" produced nothing (audit 07). */
const SCALE = {"الف":1e3,"ألف":1e3,"الاف":1e3,"k":1e3,"مليون":1e6,"million":1e6,"m":1e6,"مليار":1e9,"bn":1e9};
function amountFromToken(tok){
  let t = String(tok).replace(/[\u00A0\u202F\u2009]/g," ").trim().replace(/^[.,]+|[.,]+$/g,"");
  if(!t) return null;
  /* 800 000 / 800,000 / 1.200.000: groups of three after a short first group are thousands */
  if(/^\d{1,3}(?:[ .,]\d{3})+$/.test(t)) return Number(t.replace(/[ .,]/g,""));
  if(/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(t)) return Number(t.replace(/,/g,""));
  t = t.replace(/,/g,".");
  if(/^\d+(?:\.\d+)?$/.test(t)) return Number(t);
  return null;
}
function parseAmount(raw){
  const s = toAsciiDigits(String(raw==null?"":raw))
    .replace(/[\u066C\u066B]/g,",")
    .replace(/[\u00A0\u202F\u2009]/g," ");
  const re = /\d[\d\s.,]{0,18}\d|\d/g;
  let m;
  while((m = re.exec(s))){
    const tok = m[0].replace(/[\s.,]+$/,"");
    const base = amountFromToken(tok);
    if(base===null || !isFinite(base) || base<0) continue;
    const after = s.slice(m.index + m[0].length, m.index + m[0].length + 14).trim().toLowerCase();
    /* no \b here: JavaScript word boundaries are ASCII-only, so "ألف" would never match.
       the lookahead keeps "8 months" from reading as millions. */
    const word = (after.match(/^(مليار|مليون|ملييون|ملايين|الاف|الف|ألف|k|million|bn|m)(?![a-z\u0621-\u064A])/)||[])[1];
    const v = word ? base * (SCALE[word]||1) : base;
    if(isFinite(v) && v>=0) return v;
  }
  return null;
}
/* ================= privacy guard =================
   TAX-02 forbids processing personal data. A national ID or a tax registration number is
   blocked before the question reaches the model, before it is stored and before any export. */
const MONEY_WORDS = /(أعمال|اعمال|مبيعات|إيراد|ايراد|دخل|جنيه|ج\.م|راتب|مرتب|مبلغ|قيمه|قيمة|turnover|sales|revenue|income|salary|egp|amount)/i;
const PHONE_WORDS = /(تليفون|تلفون|موبايل|محمول|واتس|واتساب|رقمي|نمرتي|phone|mobile|whatsapp|call me)/i;
function idHit(raw){
  const t0 = toAsciiDigits(String(raw||""));   /* Arabic-Indic digits are the same digits */
  const compact = t0.replace(/(\d)[\s\u2010-\u2015.\/-](?=\d)/g, "$1");
  if(/(^|\D)([23]\d{13})(?!\d)/.test(compact)) return "nid";
  if(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(t0)) return "email";
  /* Egyptian mobile numbers: 010/011/012/015 and eight more digits, written locally, as +20, or
     as 0020. With the leading 0 or the country code the run is unambiguous, so it is always
     blocked; a bare ten-digit run is only blocked when the words around it say it is a phone
     number, so a turnover written without separators is not mistaken for one (audit 04). */
  if(/(^|\D)(?:(?:\+?20|0020)1[0125]\d{8}|01[0125]\d{8})(?!\d)/.test(compact)) return "phone";
  if(PHONE_WORDS.test(t0) && /(^|\D)(1[0125]\d{8})(?!\d)/.test(compact)) return "phone";
  /* a landline: 0 + area code + 7 or 8 digits, only when the question is about a phone */
  if(PHONE_WORDS.test(t0) && /(^|\D)0[2-9]\d{7,8}(?!\d)/.test(compact)) return "phone";
  /* nine digits: a tax registration number only when the words around it are about registration.
     The old rule blocked every nine-digit number, so "فاتورة رقم 123456789" was refused (audit 20). */
  const re = /\d[\d\s\u2010-\u2015.\/-]*\d/g; let m;
  while((m = re.exec(t0))){
    const run = m[0];
    if(/,/.test(run)) continue;                      /* 100,000,000 is a turnover figure, not a number */
    if(run.replace(/\D/g, "").length !== 9) continue;
    const before = t0.slice(Math.max(0, m.index - 40), m.index);
    const after = t0.slice(m.index + run.length, m.index + run.length + 20);
    if(MONEY_WORDS.test(before)) continue;
    if(/(جنيه|ألف|الف|مليون)/i.test(after)) continue;
    if(/(تسجيل|تسجيلي|ضريبي|الضريبيه|الضريبية|بطاقه|بطاقة|ملف|رقم قومي|tax|registration)/i.test(before+after)) return "tax";
  }
  return null;
}
function privacyCard(kind){
  const what = kind === "nid" ? t("privNid") : kind === "phone" ? t("privPhone")
             : kind === "email" ? t("privEmail") : t("privTax");
  return `<div class="msg bot">
    <div class="msghead"><span class="pill warn">${t("privPill")}</span></div>
    <h3 style="margin:0 0 8px;font-size:16.5px">${t("privT")}</h3>
    <p class="ans" style="margin:0">${what} ${t("privBody")}</p>
  </div>`;
}
const MAX_Q = 600;   /* a question is a question, not a document: a #q= link cannot carry more */
async function ask(qRaw){
  const q=String(qRaw==null?"":qRaw).trim(); if(!q) return;
  const askedAt=Date.now();
  if(q.length>MAX_Q){ toast(t("qTooLong")); return; }
  const hit = idHit(q);
  if(hit){ push(privacyCard(hit)); return; }
  pushUser(q);
  /* "-5000" must never reach a calculator: a minus sign is not a figure */
  const negAmount = /(^|[^\d])-[\s\u0660-\u0669\u06F0-\u06F9\d]/.test(q);
  const val = negAmount ? null : parseAmount(q);
  const qn = norm(q);
  /* turnover first, then personal income: «دخل المشروع» is a turnover question, «صافي دخل» is a
     salary-bracket question and used to fall through to a clarification card (audit 08) */
  const smeWord=/(حجم|مبيعات|ايراد|اعمال|تيرن اوفر|دخل المشروع|turnover|sales|revenue)/.test(qn);
  const salaryWord=/(راتب|مرتب|معاش|دخل شخصي|صافي دخل|دخل سنوي|دخل|salary|net income|annual income|income)/.test(qn);
  if(val && val>1000 && smeWord){ statsBump("calc-sme"); push(calcCard("sme", val)); noteTurn(q, LANG==="en"?"SME calculator":"حاسبة المشروعات"); return; }
  if(val && val>1000 && salaryWord){ statsBump("calc-salary"); push(calcCard("salary", val)); noteTurn(q, LANG==="en"?"salary calculator":"حاسبة المرتبات"); return; }
  const r=await matchAI(q);
  if(r.kind==="answer"){ statsBump(r.e.id); push(answerCard(r.e, r.conf, r.hits, q, !!r.ai, r.cover)); noteTurn(q, LANG==="en"?r.e.en.t:r.e.ar.t); measureStart(q, "answer", r.e.id, askedAt); renderMeasureMark(); }
  else if(r.kind==="clarify"){ statsBump("clarify"); push(clarifyCard(r.opts)); measureStart(q, "clarify", "", askedAt); renderMeasureMark(); }
  else if(r.kind==="empty"){ statsBump("none"); push(declineCard(q, [])); measureStart(q, "refuse", "", askedAt); renderMeasureMark(); }
  else { statsBump("none"); push(declineCard(q, r.ranked, r.gap)); noteTurn(q, LANG==="en"?"no sourced answer":"مفيش إجابة موثّقة"); measureStart(q, "refuse", "", askedAt); renderMeasureMark(); }
}
document.getElementById("sendBtn").addEventListener("click", ()=>{
  const i=document.getElementById("q"); ask(i.value); i.value=""; i.focus();
});
document.getElementById("q").addEventListener("keydown", e=>{ if(e.key==="Enter"){ ask(e.target.value); e.target.value=""; } });
stream.addEventListener("click", e=>{
  const b=e.target.closest("button"); if(!b) return;
  if(b.dataset.q){ ask(b.dataset.q); return; }
  if(b.dataset.hand){ addHandoff(dat(b.dataset.hand), dat(b.dataset.why)||""); return; }
  if(b.dataset.copy){ const txt=String(dat(b.dataset.copy)||""); navigator.clipboard.writeText(txt).then(()=>toast(t("copied"))).catch(()=>toast(t("copied"))); }
});

/* ================= what is stored on this device ================= */
function showStorage(){
  const el=document.getElementById("aiStorage"); if(!el) return;
  if(!navigator.storage || !navigator.storage.estimate){ el.textContent=""; return; }
  navigator.storage.estimate().then(function(e){
    const mb=Math.round((e.usage||0)/1048576);
    el.textContent=t("aiStorage")+fmtNum(mb)+" MB";
  }).catch(function(){ el.textContent=""; });
}
function allData(){
  return {format:"muyassir-data", v:1, exported:new Date().toISOString(),
          handoff:handoff, review:review, stats:statsRead()};
}
function downloadText(name, text, type){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([text],{type:type||"text/plain;charset=utf-8"}));
  a.download=name; a.click(); URL.revokeObjectURL(a.href);
}
/* one export, one restore, one delete: the three stores used to have three separate clear
   buttons and no way back (audit 04, 17) */
function exportAllData(){
  downloadText("muyassir-data.json", JSON.stringify(allData(), null, 2), "application/json");
  toast(t("dataDone"));
}
function restoreAllData(text){
  let j=null;
  try{ j=JSON.parse(String(text||"")); }catch(e){ j=null; }
  if(!j || j.format!=="muyassir-data"){ toast(t("dataBad")); return false; }
  handoff=Array.isArray(j.handoff)? j.handoff.filter(function(h){ return h && typeof h.q==="string" && !idHit(h.q); }) : [];
  review=Array.isArray(j.review)? j.review.filter(function(x){ return x && typeof x.q==="string" && !idHit(x.q); }) : [];
  try{ localStorage.setItem(HKEY, JSON.stringify(handoff)); }catch(e){}
  try{ localStorage.setItem(REVIEW_KEY, JSON.stringify(review)); }catch(e){}
  if(j.stats && typeof j.stats==="object"){ try{ localStorage.setItem(STATS_KEY, JSON.stringify(j.stats)); }catch(e){} }
  renderHandoff(); renderReview(); renderStats();
  toast(t("dataDone"));
  return true;
}
function clearAllData(){
  if(typeof confirm==="function" && !confirm(t("dataClearConfirm"))) return;
  [HKEY, REVIEW_KEY, STATS_KEY, STATS_OLD, AI_KEY, AI_AUTO_KEY].forEach(function(k){ try{ localStorage.removeItem(k); }catch(e){} });
  handoff=[]; review=[]; turns=[];
  renderHandoff(); renderReview(); renderStats();
  toast(t("dataDone"));
}

/* ================= the 16395 handoff: a payload, and a stub =================
   What this does: builds the summary a person would hand to the Authority's 16395 line or to a
   staffed desk, from a question the app refused, together with the few questions before it that
   led there. What it does not do: send it. There is no endpoint, no key and no request anywhere in
   this app, so the person copies it or downloads it and chooses where it goes. The payload shape is
   fixed here so a hosted version can accept exactly this object at an endpoint of its own. */
const HANDOFF_FORMAT="muyassir-handoff";
const HANDOFF_V=1;
function handoffWhy(h){
  return String(h.why || t("declineBody"));
}
function handoffCtx(h){
  return (Array.isArray(h.ctx)?h.ctx:[]).filter(c=>c&&typeof c.q==="string").map(c=>({q:String(c.q).slice(0,300), a:String(c.a||"").slice(0,300)}));
}
function handoffItem(h){
  const q=String(h.q||"").slice(0,600);
  return {id:qidFor(q), q:q, why:handoffWhy(h), at:String(h.t||new Date().toISOString()),
    context:handoffCtx(h), considered:Array.isArray(h.considered)?h.considered.slice(0,4):[]};
}
/* one item, screened: a question carrying a national ID or a tax number never leaves the device */
function handoffPayload(index, channel){
  const h=handoff[Number(index)||0];
  if(!h || idHit(String(h.q||""))) return null;
  const item=handoffItem(h);
  item.context=item.context.filter(c=>!idHit(c.q));
  const summary=LANG==="en"
    ? ("The citizen asked "+(item.context.length?"these questions first: ":"")+item.context.map(c=>"«"+c.q+"»").join(", ")
       +(item.context.length?" and then: ":"")+"«"+item.q+"». The app could not answer the last one from a published text, so it refused instead of guessing. Reason: "+item.why)
    : ("الممول سأل "+(item.context.length?"الأسئلة دي الأول: ":"")+item.context.map(c=>"«"+c.q+"»").join("، ")
       +(item.context.length?" وبعدها: ":"")+"«"+item.q+"». التطبيق مالوش إجابة موثّقة على الأخير، فرفض بدل ما يخمّن. السبب: "+item.why);
  return {format:HANDOFF_FORMAT, v:HANDOFF_V, at:new Date().toISOString(), app:APP_VERSION,
    channel:(channel==="site"?"authority-site":"16395"), locale:LANG,
    summary:summary, items:[item],
    guarantees:{personalNumbersRemoved:true, requestSent:false, offline:true}};
}
/* the same thing as lines a person can read down a phone or paste into a message */
function handoff16395Text(index){
  const p=handoffPayload(index,"16395");
  if(!p) return "";
  const it=p.items[0];
  const lab=LANG==="en"
    ? {h:"Muyassir handoff", q:"Question: ", c:"Before it: ", w:"Why it was handed off: ", a:"App version "}
    : {h:"تحويل من مُيَسِّر", q:"السؤال: ", c:"قبله: ", w:"سبب التحويل: ", a:"إصدار التطبيق "};
  const ctx=it.context.length?(lab.c+it.context.map(c=>"«"+c.q+"»").join("، ")):"";
  return [lab.h, lab.q+"«"+it.q+"»", ctx, lab.w+it.why, lab.a+p.app].filter(Boolean).join("\n");
}
function render16395(){
  const sel=document.getElementById("i16395Item");
  const prev=document.getElementById("i16395Prev");
  if(!sel) return;
  const keep=sel.value;
  sel.innerHTML=handoff.map((h,i)=>'<option value="'+i+'">'+esc(String(h.q||"").slice(0,70))+'</option>').join("");
  if(keep && handoff[Number(keep)]) sel.value=keep;
  if(prev) prev.textContent = handoff.length ? handoff16395Text(sel.value||0) : t("i16395Empty");
}
function handoff16395Refresh(){
  const sel=document.getElementById("i16395Item");
  const prev=document.getElementById("i16395Prev");
  if(prev) prev.textContent = handoff.length ? handoff16395Text(sel.value||0) : t("i16395Empty");
}

/* ================= measurement: was the answer right, and how long it took =================
   A tester asks a question, the app answers, and the tester marks the answer right, partly right
   or wrong. What is recorded is the verdict, the time from the question to the answer, and which
   entry answered or that the app refused. It stays on the device and is exported as JSON; nothing
   is sent, and the question text is kept only if the tester leaves it in (it is needed to tell two
   runs apart, and it never carries a national ID because it was screened before the answer). */
const MEASURE_KEY="muyassir.measure.v1";
let measure=[];
try{ measure=JSON.parse(localStorage.getItem(MEASURE_KEY)||"[]"); }catch(e){ measure=[]; }
let measurePending=null;
function measureSave(){ try{ localStorage.setItem(MEASURE_KEY, JSON.stringify(measure)); }catch(e){} renderMeasure(); }
function measureStart(q, kind, entryId, at){
  measurePending={q:String(q||"").slice(0,300), kind:kind, entryId:entryId||"", at:at||Date.now()};
}
function measureMark(verdict){
  if(!measurePending) return false;
  const ms=Math.max(0, Date.now()-measurePending.at);
  measure.unshift({q:measurePending.q, kind:measurePending.kind, entryId:measurePending.entryId,
    ms:ms, verdict:verdict, at:new Date(measurePending.at).toISOString()});
  if(measure.length>500) measure.length=500;
  measurePending=null; measureSave();
  return true;
}
let measureRound=null;   /* {at, n} while a tester is running the twelve questions */
function measureSummary(){
  const n=measure.length;
  const right=measure.filter(m=>m.verdict==="right").length;
  const part=measure.filter(m=>m.verdict==="partly").length;
  const wrong=measure.filter(m=>m.verdict==="wrong").length;
  const confused=measure.filter(m=>m.verdict==="confused").length;
  const refRight=measure.filter(m=>m.kind==="refuse" && m.verdict==="right").length;
  const refWrong=measure.filter(m=>m.kind==="refuse" && m.verdict==="wrong").length;
  const answered=measure.filter(m=>m.kind==="answer").length;
  const refused=measure.filter(m=>m.kind==="refuse").length;
  const times=measure.map(m=>m.ms).sort((a,b)=>a-b);
  const med=times.length?times[Math.floor(times.length/2)]:0;
  return {n:n, right:right, partly:part, wrong:wrong, confused:confused, answered:answered,
    refused:refused, refusalsRight:refRight, refusalsWrong:refWrong, medianMs:med,
    round: measureRound? {of:12, at:new Date(measureRound.at).toISOString(), marked:measure.filter(m=>new Date(m.at)>=measureRound.at).length} : null};
}
function measureExport(){
  const s=measureSummary();
  return {format:"muyassir-measure", v:1, exported:new Date().toISOString(), app:APP_VERSION,
    locale:LANG, summary:s, runs:measure};
}

/* the strip under the chat where a tester marks the answer they just got */
function renderMeasureMark(){
  const box=document.getElementById("measureMark"); if(!box) return;
  if(!measurePending){ box.hidden=true; box.innerHTML=""; return; }
  box.hidden=false;
  const refused=measurePending.kind==="refuse";
  box.innerHTML='<span class="hint">'+esc(refused?t("mAskRefusal"):t("mAsk"))+'</span>'
    +'<button class="btn" data-mk="right" type="button">'+esc(refused?t("mRefRight"):t("mRight"))+'</button>'
    +(refused?"":'<button class="btn" data-mk="partly" type="button">'+esc(t("mPartly"))+'</button>')
    +'<button class="btn ghost" data-mk="wrong" type="button">'+esc(refused?t("mRefWrong"):t("mWrong"))+'</button>'
    +'<button class="btn ghost" data-mk="confused" type="button">'+esc(t("mConfused"))+'</button>'
    +(measureRound?'<span class="hint">'+esc(t("mRound").replace("{n}",String(measure.filter(m=>new Date(m.at)>=measureRound.at).length)).replace("{t}","12"))+'</span>':"");
}
function renderMeasure(){
  renderMeasureMark();
  const line=document.getElementById("measureLine");
  const list=document.getElementById("measureList");
  const s=measureSummary();
  if(line) line.textContent = s.n
    ? t("mSummary").replace("{n}",fmtNum(s.n)).replace("{r}",fmtNum(s.right)).replace("{p}",fmtNum(s.partly)).replace("{w}",fmtNum(s.wrong)).replace("{c}",fmtNum(s.confused)).replace("{s}",fmtNum(Math.round(s.medianMs/100)/10))
    : t("mEmpty");
  if(list) list.innerHTML = measure.slice(0,12).map(m=>{
    const d=new Date(m.at);
    const ts=d.toLocaleString(LANG==="en"?"en-GB":"ar-EG",{dateStyle:"short",timeStyle:"short"});
    const v=t(m.kind==="refuse"?(m.verdict==="right"?"mRefRight":"mRefWrong"):(m.verdict==="right"?"mRight":m.verdict==="partly"?"mPartly":m.verdict==="confused"?"mConfused":"mWrong"));
    return '<div class="ho"><span class="t">'+esc(ts)+'</span><span>'+esc(String(m.q).slice(0,70))
      +'<span class="why">'+esc(v)+' · '+esc(String((Math.round(m.ms/100)/10)))+'s</span></span></div>';
  }).join("");
}

/* ================= handoff tab ================= */
function handoffText(){
  const head=LANG==="en"?"Questions Muyassir could not answer from a published text:":"أسئلة مُيَسِّر مش لاقي لها إجابة موثّقة:";
  const whyLab=LANG==="en"?"Why it was handed off: ":"سبب التحويل: ";
  if(!handoff.length) return head;                 /* an empty list has no first item to describe */
  const whyOf=h=>(h.why||t("declineBody"));
  const sameWhy=handoff.every(h=>whyOf(h)===whyOf(handoff[0]));
  const parts=[]; let used=encodeURIComponent(head).length;
  for(let i=0;i<handoff.length && parts.length<8;i++){
    const h=handoff[i];
    const ctxLine = (h.ctx&&h.ctx.length) ? "\n" + (LANG==="en"?"Context before it: ":"السياق اللي قبله: ") + h.ctx.map(c=>c.q+" → "+c.a).join(" | ") : "";
    const d=new Date(h.t);
    const ts=d.toLocaleString(LANG==="en"?"en-GB":"ar-EG",{dateStyle:"short",timeStyle:"short"});
    const label=LANG==="en"?("Question "+(i+1)+" — "+ts):("السؤال "+(i+1)+" — "+ts);
    const block=label+"\n"+h.q+ctxLine+(sameWhy?"":("\n"+whyLab+whyOf(h)));
    const enc=encodeURIComponent(block).length;
    /* 6,000 encoded characters were being handed to mailto:, and several mail clients cut the
       message there; the list stays readable and the rest is named as a count (audit 25) */
    if(parts.length && used+enc>1800) break;
    parts.push(block); used+=enc;
  }
  const rest=handoff.length-parts.length;
  const more=rest>0?(LANG==="en"?("+"+rest+" more in the app."):("وفي "+rest+" سؤال كمان في التطبيق.")):"";
  const tail=[sameWhy?(whyLab+whyOf(handoff[0])):"",more].filter(Boolean).join("\n");
  return head+"\n\n"+parts.join("\n\n")+(tail?"\n\n"+tail:"");
}
function renderHandoff(){
  const n=handoff.length;
  if(typeof render16395==="function") render16395();
  document.getElementById("hoCount").textContent=n;
  document.getElementById("k3v").textContent=n;
  const box=document.getElementById("hoList");
  const row=document.getElementById("hoSendRow");
  const mail=document.getElementById("hoMail");
  const wa=document.getElementById("hoWa");
  const note=document.getElementById("hoSendNote");
  if(!n){
    box.innerHTML=`<div class="empty">${t("hoEmpty")}</div>`;
    if(row) row.hidden=true;
    if(note) note.textContent="";
    return;
  }
  box.innerHTML=handoff.map(h=>{
    const d=new Date(h.t);
    const ts=d.toLocaleString(LANG==="en"?"en-GB":"ar-EG",{dateStyle:"short",timeStyle:"short"});
    return `<div class="ho"><span class="t">${esc(ts)}</span><span>${esc(h.q)}${h.why?`<span class="why">${esc(h.why)}</span>`:""}</span></div>`;
  }).join("");
  if(row){
    row.hidden=false;
    const txt=handoffText();
    mail.href="mailto:?subject="+encodeURIComponent(t("hoSubject"))+"&body="+encodeURIComponent(txt);
    wa.href="https://wa.me/?text="+encodeURIComponent(txt);
    note.textContent=t("hoSendNote");
  }
}
document.getElementById("hoCopy").onclick=()=>{
  const txt=handoff.map(h=>new Date(h.t).toISOString()+"\t"+h.q).join("\n");
  navigator.clipboard.writeText(txt).then(()=>toast(t("copied"))).catch(()=>toast(t("copied")));
};
document.getElementById("hoDl").onclick=()=>{
  const txt=handoff.map(h=>new Date(h.t).toISOString()+"\t"+h.q).join("\n");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([txt],{type:"text/plain;charset=utf-8"}));
  a.download="muyassir-handoff.txt"; a.click(); URL.revokeObjectURL(a.href);
};
document.getElementById("hoClear").onclick=()=>{ handoff=[]; saveHandoff(); toast(t("hoCleared")); };
document.getElementById("measureMark").addEventListener("click", e=>{
  const b=e.target.closest("button[data-mk]"); if(!b) return;
  if(measureMark(b.dataset.mk)) toast(t("mSaved"));
});
document.getElementById("measureRound").onclick=()=>{
  measureRound={at:Date.now()}; measureSave(); toast(t("mRoundStart"));
};
document.getElementById("measureDl").onclick=()=>{
  if(!measure.length){ toast(t("mEmpty")); return; }
  downloadText("muyassir-measure.json", JSON.stringify(measureExport(), null, 2), "application/json");
};
document.getElementById("measureClear").onclick=()=>{ measure=[]; measurePending=null; measureSave(); toast(t("mCleared")); };
document.getElementById("i16395Item").addEventListener("change", handoff16395Refresh);
document.getElementById("i16395Copy").onclick=()=>{
  const txt=handoff16395Text(document.getElementById("i16395Item").value||0);
  if(!txt){ toast(t("i16395Empty")); return; }
  navigator.clipboard.writeText(txt).then(()=>toast(t("copied"))).catch(()=>toast(t("copied")));
};
document.getElementById("i16395Dl").onclick=()=>{
  const p=handoffPayload(document.getElementById("i16395Item").value||0, "16395");
  if(!p){ toast(t("i16395Empty")); return; }
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:"application/json"}));
  a.download="muyassir-16395-handoff.json"; a.click(); URL.revokeObjectURL(a.href);
};
document.getElementById("statsClear").onclick=()=>{ try{ localStorage.removeItem(STATS_KEY); }catch(e){} renderStats(); toast(t("statsCleared")); };
document.getElementById("statsExport").onclick=()=>{
  const agg=statsAggregate();
  const n=Object.keys(agg.days).reduce((a,d)=>a+(Number(agg.days[d].total)||0),0);
  if(!n){ toast(t("statsEmpty")); return; }
  downloadText("muyassir-aggregate.json", JSON.stringify(agg,null,2), "application/json");
  toast(t("statsExported"));
};
document.getElementById("statsFile").addEventListener("change", function(e){
  const f=e.target.files && e.target.files[0]; if(!f) return;
  const rd=new FileReader();
  rd.onload=function(){
    let j=null;
    try{ j=JSON.parse(String(rd.result||"")); }catch(err){ j=null; }
    const r=statsMergeObj(j);
    toast(r===true ? t("statsMerged") : r==="dup" ? t("statsDup") : t("statsBadFile"));
    e.target.value="";
  };
  rd.readAsText(f);
});
document.getElementById("dataExport").onclick=exportAllData;
document.getElementById("dataClear").onclick=clearAllData;
document.getElementById("dataFile").addEventListener("change", function(e){
  const f=e.target.files && e.target.files[0]; if(!f) return;
  const rd=new FileReader();
  rd.onload=function(){ restoreAllData(rd.result); e.target.value=""; };
  rd.readAsText(f);
});

/* ================= reading a question out of an image (optional, on device) ================= */
const OCR = { st:"off", err:"", prog:0, loaded:0, need:15413400, lastMb:-1, worker:null, consent:false, pending:null, digits:false, src:"img" };
const OCR_FILES = [
  {url:"./ocr/tesseract.min.js", bytes:66695},
  {url:"./ocr/worker.min.js", bytes:123724},
  {url:"./ocr/tesseract-core-simd-lstm.wasm.js", bytes:3938657},
  {url:"./ocr/ara.traineddata.gz", bytes:11452795}
];
function ocrPct(){ return OCR.need ? Math.min(99, Math.round(OCR.loaded / OCR.need * 100)) : 0; }
function ocrRender(){
  const sub=document.getElementById("ocrSub"), btn=document.getElementById("ocrBtn");
  const box=document.getElementById("ocrBox"), prog=document.getElementById("ocrProg"), fill=document.getElementById("ocrProgBar");
  if(!sub || !btn) return;
  btn.textContent = OCR.st==="consent" ? t("ocrConsentBtn") : t("ocrBtn");
  const txtBtn=document.getElementById("txtBtn"); if(txtBtn) txtBtn.textContent=t("txtBtn");
  const lab=document.getElementById("ocrTextLabel"); if(lab) lab.textContent = OCR.src==="file" ? t("txtLabel") : t("ocrTextLabel");
  if(OCR.st==="loading"){ sub.textContent=t("ocrLoading")+" — "+ocrPct()+"%"; if(prog){prog.hidden=false; if(fill) fill.style.width=ocrPct()+"%";} }
  else if(OCR.st==="reading"){ sub.textContent=t("ocrReading"); if(prog){prog.hidden=false; if(fill) fill.style.width=Math.max(5,Math.round(OCR.prog*100))+"%";} }
  else if(OCR.st==="consent"){ sub.textContent=t("ocrMetered"); if(prog) prog.hidden=true; }
  else if(OCR.st==="error"){ sub.textContent=OCR.err||t("ocrErr"); if(prog) prog.hidden=true; }
  else { sub.textContent=t("ocrHint"); if(prog) prog.hidden=true; }
  if(box) box.hidden = !(OCR.st==="reading" || OCR.st==="done" || OCR.st==="error");
}
async function ocrAssets(){
  for(const f of OCR_FILES){
    const r=await fetch(f.url,{cache:"force-cache"});
    if(!r.ok) throw new Error("ocr asset "+r.status);
    if(!r.body){ OCR.loaded+=f.bytes; continue; }
    const rd=r.body.getReader();
    for(;;){
      const g=await rd.read(); if(g.done) break;
      OCR.loaded+=g.value.byteLength;
      const mb=(OCR.loaded/1048576)|0;
      if(mb!==OCR.lastMb){ OCR.lastMb=mb; ocrRender(); }
    }
  }
}
function ocrScript(){
  return new Promise((res,rej)=>{
    if(window.Tesseract) return res();
    const el=document.createElement("script");
    el.src="./ocr/tesseract.min.js";
    el.onload=()=>res();
    el.onerror=()=>rej(new Error("ocr script"));
    document.head.appendChild(el);
  });
}
async function ocrWorker(){
  if(OCR.worker) return OCR.worker;
  await ocrScript();
  const w=await window.Tesseract.createWorker("ara", 1, {
    workerPath:"./ocr/worker.min.js",
    corePath:"./ocr/tesseract-core-simd-lstm.wasm.js",
    langPath:"./ocr",
    gzip:true,
    logger:(m)=>{ if(m && m.status==="recognizing text" && typeof m.progress==="number"){ OCR.prog=m.progress; ocrRender(); } }
  });
  OCR.worker=w; return w;
}
async function ocrStart(file){
  if(!file) return;
  OCR.src="img"; OCR.err="";
  try{
    if(!OCR.worker){
      const c=aiConn();
      const quiet = (c.type==="wifi" || c.type==="ethernet") && !c.metered;
      if(!quiet && !OCR.consent){ OCR.st="consent"; OCR.pending=file; ocrRender(); return; }
      OCR.st="loading"; OCR.loaded=0; OCR.lastMb=-1; ocrRender();
      await ocrAssets();
    }
    OCR.st="reading"; OCR.prog=0; ocrRender();
    const w=await ocrWorker();
    const r=await w.recognize(file);
    const rawTxt=String((r && r.data && r.data.text)||"").replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
    /* the reader mixes scripts inside one number ("8٠0"): ASCII everywhere, so the confirmed text
       parses exactly like a typed question */
    const txt=toAsciiDigits(rawTxt);
    OCR.st="done"; OCR.prog=1; ocrRender();
    const box=document.getElementById("ocrText"), note=document.getElementById("ocrNote");
    if(box) box.value=txt;
    /* digits are where the reader fails, so the numbers it produced are shown back and the
       question cannot be sent until they are checked (audit 09) */
    const nums = (txt.match(/\d[\d.,]*/g)||[]).filter(function(x){ return x.replace(/\D/g,"").length>=2; }).slice(0,8);
    const hasArDigits = AR_DIGITS.test(rawTxt);
    const hasNums = nums.length>0;
    OCR.digits = !!hasNums;
    if(note) note.textContent = txt ? (hasNums ? t("ocrDigits") : t("ocrExp")) : t("ocrNoText");
    /* a hard stop: with Arabic digits in the text the question cannot be sent until the numbers are confirmed */
    const row=document.getElementById("ocrConfirmRow"), cb=document.getElementById("ocrConfirm"), lab=document.getElementById("ocrConfirmLabel");
    if(row && cb && lab){
      row.hidden = !hasNums;
      cb.checked = false;
      lab.textContent = hasNums ? (t("ocrConfirm")+" — "+t("ocrNumbers")+": "+nums.join(" · ")) : t("ocrConfirm");
    }
    ocrUseState();
    if(!txt) OCR.st="error", OCR.err=t("ocrNoText"), ocrRender();
  }catch(e){
    OCR.st="error"; OCR.err=t("ocrErr"); OCR.prog=0; ocrRender();
  }
}
function ocrUseState(){
  const use=document.getElementById("ocrUse"), cb=document.getElementById("ocrConfirm");
  if(!use) return;
  use.disabled = !!(OCR.digits && cb && !cb.checked);
}
(function(){
  const btn=document.getElementById("ocrBtn"), inp=document.getElementById("ocrFile");
  const cb0=document.getElementById("ocrConfirm");
  if(cb0) cb0.addEventListener("change", ocrUseState);
  if(!btn || !inp) return;
  btn.onclick=()=>{
    if(OCR.st==="consent"){ OCR.consent=true; const f=OCR.pending; OCR.st="off"; if(f) ocrStart(f); return; }
    inp.click();
  };
  inp.addEventListener("change", e=>{
    const f=e.target.files && e.target.files[0]; e.target.value="";
    if(f) ocrStart(f);
  });
  document.getElementById("ocrUse").onclick=()=>{
    const v=(document.getElementById("ocrText").value||"").trim();
    if(!v) return;
    if(OCR.digits && !document.getElementById("ocrConfirm").checked){ ocrUseState(); toast(t("ocrDigits")); return; }
    document.getElementById("ocrBox").hidden=true;
    OCR.st="off"; OCR.digits=false; ocrUseState(); ocrRender();
    const q=document.getElementById("q"); q.value="";
    ask(v);
  };
  document.getElementById("ocrCancel").onclick=()=>{
    document.getElementById("ocrBox").hidden=true;
    document.getElementById("ocrText").value="";
    document.getElementById("ocrNote").textContent="";
    if(OCR.worker && OCR.st==="reading"){ try{ OCR.worker.terminate(); }catch(e){} OCR.worker=null; }
    OCR.st="off"; OCR.err=""; OCR.pending=null; OCR.digits=false; ocrUseState(); ocrRender();
  };
})();

/* ================= reading a question out of a text file (on device) ================= */
/* A plain text file is read in the browser with FileReader, so the file itself never leaves the
   device: no upload, no server, no request. The text lands in the same review box the image path
   uses, so what will be asked is visible and editable before it is asked. A text file carries no
   reading error, so the digit confirmation the image path needs does not apply here. */
function txtStart(file){
  if(!file) return;
  const rd=new FileReader();
  rd.onerror=function(){ toast(t("txtErr")); };
  rd.onload=function(){
    let txt=String(rd.result||"").replace(/\r\n?/g,"\n").replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
    txt=toAsciiDigits(txt);
    if(!txt){ toast(t("txtNoText")); return; }
    let cut=false;
    if(txt.length>MAX_Q){ txt=txt.slice(0,MAX_Q).replace(/\s+\S*$/,"").trim(); cut=true; }
    OCR.src="file"; OCR.st="done"; OCR.prog=1; OCR.err=""; OCR.digits=false; OCR.pending=null;
    const box=document.getElementById("ocrText"), note=document.getElementById("ocrNote");
    const row=document.getElementById("ocrConfirmRow"), cb=document.getElementById("ocrConfirm");
    if(box) box.value=txt;
    if(row) row.hidden=true;
    if(cb) cb.checked=false;
    if(note) note.textContent = cut ? t("txtCut") : t("txtNote");
    ocrRender(); ocrUseState();
  };
  rd.readAsText(file, "utf-8");
}
(function(){
  const btn=document.getElementById("txtBtn"), inp=document.getElementById("txtFile");
  if(!btn || !inp) return;
  btn.onclick=function(){ inp.click(); };
  inp.addEventListener("change", function(e){
    const f=e.target.files && e.target.files[0]; e.target.value="";
    if(f) txtStart(f);
  });
})();

/* ================= local review workspace ================= */
const REVIEW_KEY="muyassir.review.v1";
let review=[];   /* {q, why, ctx, status, note} - this device only */
const REV_ST=[{k:"open"},{k:"answered"},{k:"nosource"}];
const revStLabel=k=>t(k==="answered"?"revStAnswered":k==="nosource"?"revStNoSource":"revStOpen");
function revLoad(){
  try{ const raw=localStorage.getItem(REVIEW_KEY); if(!raw) return;
    const j=JSON.parse(raw);
    if(Array.isArray(j)) review=j.filter(x=>x&&typeof x.q==="string").map(function(x){
      x.id=x.id||qidFor(x.q); x.status=QSTATES.indexOf(x.status)>=0?x.status:"open";
      x.assignedTo=String(x.assignedTo||""); return qEntry(x);
    });
  }catch(e){ review=[]; }
}
function revSave(){ try{ localStorage.setItem(REVIEW_KEY, JSON.stringify(review)); }catch(e){} }
function revParse(text){
  const raw=String(text||"").replace(/\r/g,"");
  if(!raw.trim()) return [];
  const mapItems = items => items.map(x=>({q:String(x.q||""),why:String(x.why||""),ctx:Array.isArray(x.ctx)?x.ctx.map(String):[],status:(x.status==="answered"||x.status==="nosource")?x.status:"open",note:String(x.note||""),entryId:(x.entryId&&KB.some(e=>e.id===x.entryId))?x.entryId:""})).filter(x=>x.q);
  const asJson = txt => { try{ const j=JSON.parse(txt); if(j && Array.isArray(j.items)) return mapItems(j.items); }catch(e){} return null; };
  /* our own export first: the marker block carries the review exactly as it was saved */
  for(const mark of [REV_MARK, REPLY_MARK]){
    const mi=raw.indexOf(mark);
    if(mi>=0){ const got=asJson(raw.slice(mi+mark.length).trim()); if(got && got.length) return got; }
  }
  const whole=asJson(raw.trim());
  if(whole && whole.length) return whole;
  const out=[];
  const tabLines=raw.split("\n").filter(l=>l.includes("\t"));
  if(tabLines.length && tabLines.every(l=>/^\d{4}-\d\d-\d\dT/.test(l.split("\t")[0]))){
    tabLines.forEach(l=>{ const p=l.split("\t"); const q=p.slice(1).join("\t").trim(); if(q) out.push({q:q,why:"",ctx:[],status:"open",note:""}); });
    return out;
  }
  const labelRe=/^(السؤال|Question)\s*\d+\s*[—–-]/;
  const ctxRe=/^(السياق اللي قبله|Context before it):\s*/;
  const whyRe=/^(سبب التحويل|Why it was handed off):\s*/;
  raw.split(/\n\s*\n/).forEach(b=>{
    const lines=b.split("\n").map(s=>s.trim()).filter(Boolean);
    if(!lines.length || !labelRe.test(lines[0])) return;
    const it={q:"",why:"",ctx:[],status:"open",note:""};
    lines.slice(1).forEach(ln=>{
      if(ctxRe.test(ln)) it.ctx=ln.replace(ctxRe,"").split("|").map(s=>s.trim()).filter(Boolean);
      else if(whyRe.test(ln)) it.why=ln.replace(whyRe,"");
      else if(!it.q) it.q=ln;
      else if(!it.why) it.why=ln;
    });
    if(it.q) out.push(it);
  });
  return out;
}
function renderReview(){
  document.getElementById("revCount").textContent=review.length;
  const box=document.getElementById("revList");
  const tally=document.getElementById("revTally");
  if(tally){
    const c={open:0,claimed:0,answered:0,nosource:0,closed:0};
    review.forEach(x=>{ const k=QSTATES.indexOf(x.status)>=0?x.status:"open"; c[k]++; });
    tally.textContent=t("revTally2").replace("{o}",fmtNum(c.open)).replace("{c}",fmtNum(c.claimed)).replace("{a}",fmtNum(c.answered)).replace("{n}",fmtNum(c.nosource)).replace("{x}",fmtNum(c.closed));
  }
  if(!review.length){ box.innerHTML='<div class="empty">'+esc(t("revEmpty"))+'</div>'; return; }
  const entryOpts=it=>'<option value="">'+esc(t("revEntryNone"))+'</option>'+KB.map(e=>'<option value="'+esc(e.id)+'"'+(it.entryId===e.id?' selected':'')+'>'+esc(LANG==="en"?e.en.t:e.ar.t)+'</option>').join("");
  box.innerHTML=review.map((it,i)=>{
    qEntry(it);
    const opts=QSTATES.map(st=>'<option value="'+st+'"'+(it.status===st?' selected':'')+'>'+esc(qStateLabel(st))+'</option>').join("");
    const who=it.assignedTo?'<span class="pill">'+esc(t("qBy")+" "+it.assignedTo)+'</span>':"";
    const audit=it.history.slice(-3).map(h=>'<div class="hint" dir="auto">'+esc(h.at.slice(0,16).replace("T"," "))+" · "+esc(h.by)+" · "+esc(qActionLabel(h.action))+(h.to?" → "+esc(qStateLabel(h.to)):"")+'</div>').join("");
    return '<div class="ho" style="display:block">'
      +'<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap">'
      +'<span class="t">'+(i+1)+'</span><span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">'+who
      +'<span class="hint">'+esc(t("revStatus"))+'</span><select data-ri="'+i+'" class="revst">'+opts+'</select>'
      +'<button class="btn" data-claim="'+i+'" type="button">'+esc(t("qClaim"))+'</button>'
      +'<button class="btn ghost" data-close="'+i+'" type="button">'+esc(t("qClose"))+'</button></span></div>'
      +'<div style="margin:6px 0" dir="auto">'+esc(it.q)+'</div>'
      +(it.why?'<div class="why">'+esc(it.why)+'</div>':"")
      +((it.ctx&&it.ctx.length)?'<div class="hint">'+esc(it.ctx.join(" | "))+'</div>':"")
      +'<label class="hint" for="revent'+i+'" style="display:block;margin-top:8px">'+esc(t("revEntryLabel"))+'</label>'
      +'<select id="revent'+i+'" data-ri="'+i+'" class="revent" style="width:100%;padding:8px;border:1px solid var(--line);border-radius:10px;font:inherit">'+entryOpts(it)+'</select>'
      +'<textarea data-ri="'+i+'" class="revnote" rows="2" placeholder="'+esc(t("revNotePh"))+'" style="width:100%;margin-top:6px">'+esc(it.note||"")+'</textarea>'
      +'<div class="hint" style="margin-top:6px">'+esc(t("qAudit"))+'</div>'+audit
      +'</div>';
  }).join("");
}
function qActionLabel(a){
  return t(a==="claim"?"qActClaim":a==="close"?"qActClose":a==="status"?"qActStatus":a==="imported"?"qActImported":"qActNote");
}
const REV_MARK="--- muyassir-review ---";
const QUEUE_MARK="--- muyassir-queue ---";
/* ================= the staff queue: shared by exchanging the file =================
   The brief asks for an internal path where staff pick up a question the assistant could not
   answer, answer it from the same sourced base, and hand it back. Nothing here may leave the
   device, so there is no server and no login service: the queue is one file that two staff can
   each open, work on, and merge back together without losing a handoff or an audit entry.
   What that is not: a live queue. Two people do not see each other's work until the file moves,
   and identity is what the person typed on their own device, not a verified sign-in. A hosted
   version would need a database, accounts with real authentication, and a per-action record the
   staff cannot edit; the app says exactly that where a user can read it. */
const QUEUE_KEY = "muyassir.queue.v2";
const STAFF_KEY = "muyassir.staff.v1";
const QSTATES = ["open","claimed","answered","nosource","closed"];
let staff = {name:"", role:""};
function staffLoad(){ try{ const j=JSON.parse(localStorage.getItem(STAFF_KEY)||"null"); if(j && typeof j==="object") staff={name:String(j.name||"").slice(0,80), role:String(j.role||"").slice(0,40)}; }catch(e){} }
function staffSave(){ try{ localStorage.setItem(STAFF_KEY, JSON.stringify(staff)); }catch(e){} }
function staffBy(){ return staff.name || "?"; }
/* an id derived from the question itself, so the same question exported twice on two devices is
   one item after the merge instead of two */
function qidFor(q){
  const s = norm(String(q||""));
  let h = 2166136261;
  for(let i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return "q-" + (h>>>0).toString(36);
}
function qEntry(it){
  if(!it.history || !it.history.length) it.history=[{at:new Date().toISOString(), by:staffBy(), action:"imported"}];
  if(!it.updatedAt) it.updatedAt = it.history[it.history.length-1].at;
  return it;
}
function qLog(it, action, extra){
  const at = new Date().toISOString();
  it.history = Array.isArray(it.history) ? it.history : [];
  it.history.push(Object.assign({at:at, by:staffBy(), action:action}, extra||{}));
  it.updatedAt = at;
  return it;
}
function qStateLabel(k){
  return t(k==="claimed"?"qClaimed":k==="answered"?"revStAnswered":k==="nosource"?"revStNoSource":k==="closed"?"qClosed":"revStOpen");
}
function qClaim(i){
  const it = review[i]; if(!it) return;
  it.status = "claimed"; it.assignedTo = staffBy();
  qLog(it, "claim");
  revSave(); renderReview();
}
function qClose(i){
  const it = review[i]; if(!it) return;
  it.status = "closed";
  qLog(it, "close");
  revSave(); renderReview();
}
function qSetStatus(i, st){
  const it = review[i]; if(!it) return;
  if(QSTATES.indexOf(st)<0) return;
  if(it.status === st) return;
  const from = it.status;
  it.status = st;
  qLog(it, "status", {from:from, to:st});
  revSave(); renderReview();
}
/* the merge: every item is keyed by its question, the two histories are unioned by (at, by,
   action), and the visible state is taken from whichever copy was updated last. Deterministic:
   merging A into B or B into A gives the same queue. */
function qMergeInto(target, incoming){
  const byId = new Map();
  for(const it of target){ const e=qEntry(it); byId.set(e.id||qidFor(e.q), e); }
  for(const raw of incoming){
    if(!raw || typeof raw.q!=="string" || !raw.q) continue;
    if(idHit(raw.q)) continue;                 /* a question carrying personal numbers never lands */
    const inc = qEntry({id:raw.id||qidFor(raw.q), q:String(raw.q).slice(0,1200), why:String(raw.why||"").slice(0,600),
      ctx:Array.isArray(raw.ctx)?raw.ctx.map(String).slice(0,8):[], status:QSTATES.indexOf(raw.status)>=0?raw.status:"open",
      note:String(raw.note||"").slice(0,1200), entryId:(raw.entryId&&KB.some(e=>e.id===raw.entryId))?raw.entryId:"",
      assignedTo:String(raw.assignedTo||"").slice(0,80),
      history:Array.isArray(raw.history)?raw.history.filter(h=>h&&h.at&&h.action).map(h=>({at:String(h.at),by:String(h.by||"?"),action:String(h.action),from:h.from?String(h.from):undefined,to:h.to?String(h.to):undefined,note:h.note?String(h.note).slice(0,400):undefined})):[],
      updatedAt:String(raw.updatedAt||"")});
    const cur = byId.get(inc.id);
    if(!cur){ byId.set(inc.id, inc); continue; }
    const seen = new Set(cur.history.map(h=>h.at+"|"+h.by+"|"+h.action));
    for(const h of inc.history) if(!seen.has(h.at+"|"+h.by+"|"+h.action)) cur.history.push(h);
    cur.history.sort((a,b)=> a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
    const newer = String(inc.updatedAt||"") > String(cur.updatedAt||"");
    if(newer){
      cur.status = inc.status; cur.note = inc.note || cur.note; cur.entryId = inc.entryId || cur.entryId;
      cur.assignedTo = inc.assignedTo || cur.assignedTo; cur.updatedAt = inc.updatedAt;
    }
    if(!cur.assignedTo && inc.assignedTo) cur.assignedTo = inc.assignedTo;
    if(!cur.note && inc.note) cur.note = inc.note;
    if(!cur.entryId && inc.entryId) cur.entryId = inc.entryId;
  }
  /* one fixed key order, so two devices that merged the same two copies write byte-identical files */
  return Array.from(byId.values())
    .sort((a,b)=> String(a.updatedAt).localeCompare(String(b.updatedAt)) || String(a.id).localeCompare(String(b.id)))
    .map(it=>({id:it.id, q:it.q, why:it.why, ctx:it.ctx, status:it.status, note:it.note,
      entryId:it.entryId, assignedTo:it.assignedTo, updatedAt:it.updatedAt, history:it.history}));
}
function qExport(){
  return {format:"muyassir-queue", v:2, exportedAt:new Date().toISOString(), staff:staffBy(),
    items:review.map(it=>qEntry(it)).map(it=>({id:it.id, q:it.q, why:it.why, ctx:it.ctx, status:it.status,
      note:it.note, entryId:it.entryId, assignedTo:it.assignedTo, updatedAt:it.updatedAt, history:it.history}))};
}
function qMergeFromText(text){
  const raw = String(text||"");
  const mi = raw.indexOf(QUEUE_MARK);
  let j = null;
  try{ j = JSON.parse(mi>=0 ? raw.slice(mi+QUEUE_MARK.length).trim() : raw.trim()); }catch(e){ j=null; }
  if(!j) return null;
  const items = Array.isArray(j.items) ? j.items : (Array.isArray(j) ? j : null);
  if(!items) return null;
  const before = review.length;
  review = qMergeInto(review, items);
  revSave(); renderReview();
  return {added: review.length - before, total: review.length};
}

const REPLY_MARK="--- muyassir-reply ---";
/* the citizen's side of the staff round trip: open the reply file and read the answers in the
   chat, each with the law and article behind it. No server was involved at either end. */
function replyCard(e, note){
  return `<div class="msg bot">
    <div class="msghead"><span class="pill verified">✓ ${esc(t("replyPill"))}</span></div>
    <h3 style="margin:0 0 8px;font-size:16.5px">${esc(LANG==="en"?e.en.t:e.ar.t)}</h3>
    <div class="ans" dir="auto">${bodyHTML(LANG==="en"?e.en.a:e.ar.a)}</div>
    <p class="indic">${t("indicative")}</p>
    ${srcBlock(e)}
    ${note?`<p class="ans" style="margin:10px 0 0" dir="auto"><b>${esc(t("replyNote"))}:</b> ${esc(note)}</p>`:""}
    <div class="acts"><a class="btn" href="${esc(e.src.url)}" target="_blank" rel="noopener">↗ ${openSrcLabel(e.src.url)}</a></div>
  </div>`;
}
function hoOpenReply(text){
  const raw=String(text||"").replace(/\r/g,"");
  const mi=raw.indexOf(REPLY_MARK);
  if(mi<0) return false;
  /* one file can carry both blocks: the reply the staff member wrote and the queue they worked in.
     Cut at the queue marker first, or the trailing block breaks the reply parse (1.9.3). */
  let body=raw.slice(mi+REPLY_MARK.length);
  const qi=body.indexOf(QUEUE_MARK);
  if(qi>=0) body=body.slice(0,qi);
  let j=null;
  try{ j=JSON.parse(body.trim()); }catch(e){ j=null; }
  if(!j || j.format!=="muyassir-reply" || !Array.isArray(j.items) || !j.items.length) return false;
  const items=j.items.filter(x=>x && typeof x.q==="string" && x.q && !idHit(x.q));
  if(!items.length) return false;
  const staff=String(j.staff||"").slice(0,80);
  selectTab("chat");
  push(`<div class="msg bot"><div class="msghead"><span class="pill verified">${esc(t("replyPill"))}</span>${staff?`<span class="pill">${esc(staff)}</span>`:""}</div>
    <h3 style="margin:0 0 8px;font-size:16.5px">${esc(t("replyT"))}</h3>
    <p class="ans" style="margin:0">${esc(t("replyIntro").replace("{n}",fmtNum(items.length)))}</p></div>`);
  for(const it of items){
    const e=it.entryId ? KB.find(x=>x.id===it.entryId) : null;
    const note=String(it.note||"").slice(0,1200);
    pushUser(it.q);
    if(e) push(replyCard(e, note));
    else if(note) push(`<div class="msg bot"><div class="msghead"><span class="pill">${esc(t("replyNote"))}</span></div><p class="ans" style="margin:0" dir="auto">${esc(note)}</p></div>`);
    else push(`<div class="msg bot"><div class="msghead"><span class="pill warn">${esc(t("replyStill"))}</span></div><p class="ans" style="margin:0">${esc(t("replyStillBody"))}</p></div>`);
  }
  return true;
}
(function(){
  const inp=document.getElementById("hoReplyFile");
  if(!inp) return;
  inp.addEventListener("change", function(e){
    const f=e.target.files && e.target.files[0]; if(!f) return;
    const rd=new FileReader();
    rd.onload=function(){
      const ok=hoOpenReply(rd.result);
      toast(ok ? t("replyDone") : t("replyBad"));
      e.target.value="";
    };
    rd.readAsText(f, "utf-8");
  });
})();
/* The staff member's reply. The readable part is what a person reads: question, status, the
   sourced answer with its law and article, and the note. The block under the marker is what the
   app reads back, so the citizen opens the same file in the chat and sees the answer card. */
function revReplyText(){
  const staffEl=document.getElementById("revStaff");
  const staff=staffEl ? String(staffEl.value||"").trim().slice(0,80) : "";
  const head=(LANG==="en"?"Muyassir - reply to your exported questions":"مُيَسِّر — رد على الأسئلة اللي صدّرتها")+(staff?" — "+staff:"");
  const d=new Date();
  const lines=review.map((it,i)=>{
    const e=it.entryId ? KB.find(x=>x.id===it.entryId) : null;
    let block=(i+1)+") "+it.q+"\n   "+t("revStatus")+": "+revStLabel(it.status||"open");
    if(e){
      block+="\n   "+t("replyAnswer")+": "+(LANG==="en"?e.en.a:e.ar.a).replace(/\n/g," ");
      block+="\n   "+t("replySource")+": "+e.src.law+" — "+e.src.art+" — "+e.src.url;
    }
    if(it.note) block+="\n   "+t("revNoteLabel")+": "+it.note;
    return block;
  });
  const items=review.map(it=>({q:String(it.q||""),why:String(it.why||""),ctx:Array.isArray(it.ctx)?it.ctx.map(String):[],status:(it.status==="answered"||it.status==="nosource")?it.status:"open",note:String(it.note||""),entryId:(it.entryId&&KB.some(e=>e.id===it.entryId))?it.entryId:""}));
  return head+"\n"+d.toISOString()+"\n\n"+lines.join("\n\n")+"\n\n"+REPLY_MARK+"\n"+JSON.stringify({format:"muyassir-reply",v:1,at:d.toISOString(),staff:staff,items:items});
}
document.getElementById("revFile").addEventListener("change", e=>{
  const f=e.target.files && e.target.files[0];
  if(!f) return;
  const rd=new FileReader();
  rd.onload=()=>{
    const merged=qMergeFromText(rd.result);
    if(merged){ toast(t("qMerged").replace("{a}",String(merged.added)).replace("{t}",String(merged.total))); e.target.value=""; return; }
    const items=revParse(rd.result);
    if(!items.length){ toast(t("revBadFile")); e.target.value=""; return; }
    const bad=items.filter(x=>idHit(x.q));
    if(bad.length){ toast(t("revBlocked")); e.target.value=""; return; }
    review=items; revSave(); renderReview(); toast(t("revImported")+items.length);
    e.target.value="";
  };
  rd.readAsText(f);
});
/* staff identity: what this device records in the change log. It is a label, not a sign-in. */
function staffWire(){
  staffLoad();
  const n=document.getElementById("staffName"), r=document.getElementById("staffRole"), b=document.getElementById("staffSave"), lim=document.getElementById("qLimit");
  if(lim) lim.textContent = t("qLimit");
  if(n && !n.value) n.value = staff.name || "";
  if(r && staff.role) r.value = staff.role;
  if(b) b.onclick = () => {
    staff.name = n ? String(n.value||"").trim().slice(0,80) : "";
    staff.role = r ? String(r.value||"agent") : "agent";
    staffSave(); toast(t("staffSaved"));
    const rs=document.getElementById("revStaff"); if(rs && !rs.value) rs.value = staff.name;
  };
  const rs=document.getElementById("revStaff"); if(rs && !rs.value && staff.name) rs.value = staff.name;
}
document.getElementById("revList").addEventListener("click", e=>{
  const el=e.target;
  if(el.dataset && el.dataset.claim!==undefined){ qClaim(Number(el.dataset.claim)); }
  else if(el.dataset && el.dataset.close!==undefined){ qClose(Number(el.dataset.close)); }
});
document.getElementById("revList").addEventListener("input", e=>{
  const el=e.target; const i=Number(el.dataset.ri); if(isNaN(i)||!review[i]) return;
  if(el.classList.contains("revnote")) review[i].note=el.value;
  else if(el.classList.contains("revst")) review[i].status=el.value;
  revSave();
});
document.getElementById("revList").addEventListener("change", e=>{
  const el=e.target; const i=Number(el.dataset.ri); if(isNaN(i)||!review[i]) return;
  if(el.classList.contains("revst")){ qSetStatus(i, el.value); }
  else if(el.classList.contains("revent")){ review[i].entryId=el.value||""; revSave(); renderReview(); }
});
document.getElementById("revDl").onclick=()=>{
  if(!review.length){ toast(t("revEmpty")); return; }
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([revReplyText()+"\n\n"+QUEUE_MARK+"\n"+JSON.stringify(qExport())],{type:"text/plain;charset=utf-8"}));
  a.download="muyassir-reply.txt"; a.click(); URL.revokeObjectURL(a.href); toast(t("revSaved"));
};
document.getElementById("revClear").onclick=()=>{ review=[]; try{localStorage.removeItem(REVIEW_KEY);}catch(e){} renderReview(); toast(t("revCleared")); };

/* ================= sources tab ================= */
const EXTRA=[{t:"الخط الساخن وبيانات الاتصال بمصلحة الضرائب", basis:"صفحة «اتصل بنا» — مركز الاتصالات المتكامل", from:"ساري", status:"live", url:"https://eta.gov.eg/ar/content/atsl-bna", label:"مصلحة الضرائب المصرية — اتصل بنا"}];
function renderSources(){
  const rows=KB.map(e=>`<tr>
      <td><b>${esc(LANG==="en"?e.en.t:e.ar.t)}</b></td>
      <td>${esc(e.src.law)}<br><span class="hint">${esc(e.src.art)}</span><br><span class="hint">${esc(t("checked"))}: ${esc(fmtDate(e.src.verified||VERIFIED))}</span></td>
      <td>${esc(e.src.from)}</td>
      <td>${e.src.status==="ended"?`<span class="tag dead">${t("ended")}</span>`:`<span class="tag live">${t("live")}</span>`}</td>
      <td><a href="${e.src.url}" target="_blank" rel="noopener">${esc(e.src.urlLabel||"رابط")}</a></td></tr>`).join("");
  const ex=EXTRA.map(x=>`<tr><td>${esc(x.t)}</td><td>${esc(x.basis)}</td><td>${esc(x.from)}</td><td><span class="tag live">${t("live")}</span></td><td><a href="${x.url}" target="_blank" rel="noopener">${esc(x.label)}</a></td></tr>`).join("");
  document.querySelector("#srcTable tbody").innerHTML=rows+ex;
  if(REJECTED.length){
    const rej = REJECTED.map(x=>`<tr><td dir="auto">${esc(x.id)}</td><td colspan="4"><span class="tag dead">${LANG==="en"?"rejected: ":"مرفوض: "}</span>${esc(x.why)}</td></tr>`).join("");
    document.querySelector("#srcTable tbody").insertAdjacentHTML("beforeend", rej);
  }
  const laws = new Set(KB.map(lawIdOf)).size;
  document.getElementById("srcFoot").textContent = LANG==="en"
    ? "Coverage: "+fmtNum(KB.length)+" entries resting on "+fmtNum(laws)+" different laws. Each row carries the date that entry was checked against the published text; entries built on a consolidated version say which version (see the note on the card). Table-schedule goods, penalties, late-payment compensation, transfer pricing, double-tax treaties, customs, social insurance and estates are outside this base and are handed off."
    : "حد التغطية: "+fmtNum(KB.length)+" مدخل مستندين على "+fmtNum(laws)+" قوانين مختلفة. كل صف معاه تاريخ التحقق من النص المنشور للمدخل ده نفسه، والمدخل اللي بيستند لنسخة مجمعة بيقول النسخة إيه (في ملاحظة البطاقة). أسئلة جدول السلع، والغرامات ومقابل التأخير، والتسعير التحويلي، واتفاقيات منع الازدواج، والجمارك، والتأمينات، والتركات خارج القاعدة وبتتحول لموظف.";
}

/* ================= calculators ================= */
function renderCalcs(){
  const en=LANG==="en";
  /* a language switch rebuilds this markup, so the numbers already typed (and the chosen VAT
     rate) are carried over instead of snapping back to the defaults */
  const keep={};
  ["c1","c2","c3","c3r"].forEach(function(id){ const el=document.getElementById(id); if(el) keep[id]=el.value; });
  const v1=keep.c1!==undefined?keep.c1:"240000";
  const v2=keep.c2!==undefined?keep.c2:"800000";
  const v3=keep.c3!==undefined?keep.c3:"10000";
  const v3r=keep.c3r!==undefined?keep.c3r:"0.14";
  document.getElementById("calcs").innerHTML=`
  <div class="calc">
    <h3>${en?"Salary tax":"ضريبة المرتبات"}</h3>
    <p class="sub">${en?"Annual net income, Art. 8 brackets":"صافي الدخل السنوي، شرائح المادة 8"}</p>
    <div class="field"><label for="c1">${en?"Annual net income (EGP)":"صافي الدخل السنوي (جنيه)"}</label><input id="c1" type="text" inputmode="decimal" autocomplete="off" aria-describedby="c1h" value="${esc(v1)}"><span class="hint" id="c1h" hidden>${en?"Annual net income in Egyptian pounds":"صافي الدخل السنوي بالجنيه"}</span></div>
    <div class="out" id="o1"></div>
    <p class="basis">${en?"Personal exemption EGP 20,000 (Art. 13(1)) then Art. 8 bands. Excludes other reliefs and the phase-out above EGP 600,000.":"إعفاء شخصي 20,000 جنيه (م 13 بند 1) ثم شرائح المادة 8. مش داخل فيها إعفاءات تانية ولا التضييق فوق 600 ألف."}</p>
  </div>
  <div class="calc">
    <h3>${en?"Simplified SME tax":"الضريبة المبسطة للمشروعات"}</h3>
    <p class="sub">${en?"Turnover up to EGP 20m, Art. 10 of Law 6/2025":"حجم أعمال لحد 20 مليون، م 10 من القانون 6/2025"}</p>
    <div class="field"><label for="c2">${en?"Annual turnover (EGP)":"حجم الأعمال السنوي (جنيه)"}</label><input id="c2" type="text" inputmode="decimal" autocomplete="off" value="${esc(v2)}"></div>
    <div class="out" id="o2"></div>
    <p class="basis">${en?"Assumes opt-in and eligibility under Arts. 3 and 4. No withholding or advance payments under Art. 11.":"بافتراض طلب الاستفادة واستيفاء شروط المادتين 3 و4. مفيش خصم ولا دفعات مقدمة (م 11)."}</p>
  </div>
  <div class="calc">
    <h3>${en?"VAT":"ضريبة القيمة المضافة"}</h3>
    <p class="sub">${en?"Art. 3 rates":"نِسب المادة 3"}</p>
    <div class="field"><label for="c3">${en?"Amount (EGP)":"المبلغ (جنيه)"}</label><input id="c3" type="text" inputmode="decimal" autocomplete="off" value="${esc(v3)}"></div>
    <div class="field"><label for="c3r">${en?"Rate":"النسبة"}</label>
      <select id="c3r"><option value="0.14"${v3r==="0.14"?" selected":""}>${en?"14% general":"14% السعر العام"}</option><option value="0.05"${v3r==="0.05"?" selected":""}>${en?"5% machinery / equipment":"5% آلات ومعدات إنتاج"}</option><option value="0"${v3r==="0"?" selected":""}>${en?"0% exports":"0% تصدير"}</option></select></div>
    <div class="out" id="o3"></div>
    <p class="basis">${en?"Excludes the annexed schedule's special rates and exempt goods.":"مش داخل فيها أسعار الجدول المرافق ولا السلع المعفاة."}</p>
  </div>`;
  const c1=document.getElementById("c1"), c2=document.getElementById("c2"), c3=document.getElementById("c3"), c3r=document.getElementById("c3r");
  /* typed or pasted Arabic-Indic digits are read the same as ASCII ones, and a negative amount
     is clamped to zero instead of being computed */
  const readNum = el => {
    const v = Number(toAsciiDigits(el.value).replace(/[,\s]/g,""));
    if(!isFinite(v) || v<0){ el.value="0"; return 0; }
    return v;
  };
  function up1(){ const v=readNum(c1), r=salaryTax(v);
    document.getElementById("o1").innerHTML = r.over600k
      ? `<div class="big" style="color:var(--danger)">—</div><div class="small">${t("salOverShort")}</div>`
      : `<div class="big">${fmt(r.tax)} ${en?"EGP":"جنيه"}</div><div class="small">${en?"taxable base ":"الوعاء "}${fmt(r.base)}</div>`; }
  function up2(){ const v=readNum(c2), r=smeTax(v);
    document.getElementById("o2").innerHTML = r.overrun
      ? `<div class="big" style="color:var(--danger)">—</div><div class="small">${t("smeOverShort")}</div>`
      : `<div class="big">${fmt(r.tax)} ${en?"EGP":"جنيه"}</div><div class="small">${(r.rate*100)}% ${en?"of turnover":"من حجم الأعمال"}</div>`; }
  function up3(){ const v=readNum(c3), r=Number(c3r.value);
    document.getElementById("o3").innerHTML=`<div class="big">${fmt(v*r)} ${en?"EGP":"جنيه"}</div><div class="small">${en?"total ":"الإجمالي "}${fmt(v+v*r)}</div>`; }
  c1.oninput=up1; c2.oninput=up2; c3.oninput=up3; c3r.onchange=up3; up1(); up2(); up3();
}

/* ================= shell ================= */
function renderIntro(){
  const html=`<div class="msg bot intro">
    <div class="msghead"><span class="pill verified">مُيَسِّر · نسخة تجريبية</span><span class="pill">${KB.length} ${LANG==="en"?"entries":"مدخل"}</span><span class="pill">${VERIFIED}</span></div>
    <div class="ans" dir="auto">${bodyHTML(t("intro"))}</div>
    <div class="chips">
      <button class="chip" data-q="${esc(t("ex1"))}">${esc(t("ex1"))}</button>
      <button class="chip" data-q="${esc(t("ex2"))}">${esc(t("ex2"))}</button>
      <button class="chip" data-q="${esc(t("ex3"))}">${esc(t("ex3"))}</button>
      <button class="chip" data-q="${esc(t("ex4"))}">${esc(t("ex4"))}</button>
      <button class="chip" data-q="${esc(t("ex5"))}">${esc(t("ex5"))}</button>
      <button class="chip" data-q="${esc(t("ex6"))}">${esc(t("ex6"))}</button>
    </div>
  </div>`;
  /* switching language translates the shell; it must never throw the conversation away */
  const first=stream.firstElementChild;
  if(first && first.classList.contains("intro")){ first.outerHTML=html; return; }
  if(stream.children.length) return;
  stream.innerHTML=html;
}
function renderSide(){
  document.getElementById("chips").innerHTML=[t("ex1"),t("ex2"),t("ex3"),t("ex4"),t("ex5"),t("ex6")]
    .map(x=>`<button class="chip" data-q="${esc(x)}">${esc(x)}</button>`).join("");
  document.getElementById("gapChips").innerHTML=[t("gap1"),t("gap2"),t("gap3"),t("gap4")]
    .map(x=>`<button class="chip" data-q="${esc(x)}">${esc(x)}</button>`).join("");
}
function applyLang(){
  if(window.__regPaint) setTimeout(window.__regPaint, 0);
  document.documentElement.lang=LANG; document.documentElement.dir=LANG==="en"?"ltr":"rtl";
  document.body.dir=LANG==="en"?"ltr":"rtl";
  const set=(id,val)=>{ const el=document.getElementById(id); if(el) el.textContent=val; };
  set("brandTitle",t("brand")); set("brandSub",t("sub")); set("bVerified",t("bVerified")); set("bAsOf",t("bAsOf"));
  set("tabChat",t("tabChat")); set("tabCalc",t("tabCalc")); set("tabSrc",t("tabSrc")); set("tabHand",t("tabHand"));
  set("sideScope",t("sideScope")); set("k1",t("k1")); set("k2",t("k2")); set("k3",t("k3")); set("sideNote",t("sideNote"));
  set("sideTry",t("sideTry")); set("sideGap",t("sideGap")); set("gapNote",t("gapNote"));
  set("statsTitle",t("statsTitle")); set("statsClear",t("statsClear"));
  set("hoTitle",t("hoTitle")); set("hoIntro",t("hoIntro")); set("hoCopy",t("hoCopy")); set("hoDl",t("hoDl")); set("hoClear",t("hoClear"));
  set("hoMail",t("hoMail")); set("hoWa",t("hoWa"));
  set("tabRev",t("tabRev")); set("revTitle",t("revTitle")); set("revIntro",t("revIntro"));
  set("revPickLabel",t("revPickLabel")); set("revDl",t("revDl")); set("revClear",t("revClear")); set("revPriv",t("revPriv"));
  set("ocrUse",t("ocrUse")); set("ocrCancel",t("ocrCancel")); ocrRender();
  set("srcTitle",t("srcTitle")); set("srcIntro",t("srcIntro"));
  set("th1",t("th1")); set("th2",t("th2")); set("th3",t("th3")); set("th4",t("th4")); set("th5",t("th5"));
  set("calcNoteTitle",t("calcNoteTitle")); set("calcNote",t("calcNote")); set("calcSideTitle",t("calcSideTitle")); set("calcSide",t("calcSide"));
  set("foot1",t("foot1")); set("foot2",t("foot2"));
  document.getElementById("q").placeholder=t("ph"); document.getElementById("sendBtn").textContent=t("send");
  set("privNote", t("privNote"));
  document.getElementById("langBtn").textContent = LANG==="en"?"العربية":"English";
  document.getElementById("k1v").textContent=fmtNum(KB.length);
  document.getElementById("k2v").textContent=fmtNum(new Set(KB.map(lawIdOf)).size);
  set("bVerified", fmtNum(KB.length)+" "+t("bVerifiedUnit"));
  set("bAsOf", t("bAsOfLabel")+": "+fmtDate(VERIFIED));
  set("verLabel", t("versionLabel")+" "+APP_VERSION);
  set("footAffil", t("footAffil"));
  set("legalLink", t("legalLink"));
  set("legalLink2", t("legalLink"));
  set("statsExport", t("statsExport")); set("statsMergeLabel", t("statsMergeLabel"));
  set("revStaffLabel", t("revStaffLabel")); set("revNoServer", t("revNoServer"));
  set("staffNameLabel", t("staffNameLabel")); set("staffRoleLabel", t("staffRoleLabel")); set("staffSave", t("staffSave"));
  set("roleAgent", t("staffRoleAgent")); set("roleReviewer", t("staffRoleReviewer")); set("roleLead", t("staffRoleLead"));
  set("qLimit", t("qLimit"));
  set("measureTitle", t("measureTitle")); set("measureIntro", t("measureIntro"));
  set("measureRound", t("mRoundBtn")); set("measureDl", t("mDl")); set("measureClear", t("mClear"));
  set("i16395Title", t("i16395Title")); set("i16395Note", t("i16395Note")); set("i16395ItemLabel", t("i16395ItemLabel"));
  set("i16395Stub", t("i16395Stub")); set("i16395Copy", t("i16395Copy")); set("i16395Dl", t("i16395Dl"));
  handoff16395Refresh();
  staffWire();
  set("hoReplyLabel", t("hoReplyLabel"));
  set("dataTitle", t("dataTitle")); set("dataNote", t("dataNote"));
  set("dataExport", t("dataExport")); set("dataRestoreLabel", t("dataRestore")); set("dataClear", t("dataClear"));
  showStorage();
  buildIndex(); renderIntro(); renderSide(); renderSources(); renderCalcs(); renderHandoff(); renderStats(); renderReview(); renderMeasure(); aiRender(); ocrRender();
}
document.getElementById("langBtn").onclick=()=>{
  LANG = LANG==="en"?"ar":"en";
  history.replaceState(null,"","#lang="+LANG);
  applyLang();
};
/* the register switch: simplified MSA by default, colloquial on request. It only changes the
   wording of the answer and of the interface; no figure, article or validity date moves. */
(function(){
  const btn = document.getElementById("regBtn");
  if(!btn) return;
  const paint = () => { btn.textContent = (LANG === "en") ? (REG === "ms" ? "Colloquial" : "MSA") : (REG === "ms" ? "عامية" : "فصحى"); };
  btn.onclick = () => { setReg(REG === "ms" ? "eg" : "ms"); applyLang(); };
  btn.addEventListener("click", paint);
  const orig = applyLang;
  paint();
  window.__regPaint = paint;
})();
const TABS=["chat","calc","src","hand","rev"];
function selectTab(name){
  TABS.forEach(function(v){
    const panel=document.getElementById("view-"+v); if(panel) panel.hidden = (v!==name);
    const btn=document.querySelector('nav.tabs button[data-tab="'+v+'"]');
    if(btn){ btn.setAttribute("aria-selected", v===name?"true":"false"); btn.tabIndex = v===name?0:-1; }
  });
}
document.querySelectorAll("nav.tabs button").forEach(function(b, i){
  b.onclick=function(){ selectTab(b.dataset.tab); };
  /* arrow keys move between tabs, Home/End jump to the ends: the strip was a row of buttons with
     no keyboard model and no aria-controls (audit 13) */
  b.addEventListener("keydown", function(e){
    const k=e.key; let to=-1;
    if(k==="ArrowLeft"||k==="ArrowUp") to=(i+TABS.length-1)%TABS.length;
    else if(k==="ArrowRight"||k==="ArrowDown") to=(i+1)%TABS.length;
    else if(k==="Home") to=0;
    else if(k==="End") to=TABS.length-1;
    if(to<0) return;
    e.preventDefault();
    const next=document.querySelectorAll("nav.tabs button")[to];
    if(next){ next.focus(); selectTab(next.dataset.tab); }
  });
});
document.querySelector(".side").addEventListener("click", e=>{ const b=e.target.closest("button[data-q]"); if(b) ask(b.dataset.q); });

/* boot */
loadEntries().then(function(){
purgeStoredIds();
revLoad();
applyLang();
aiBoot();
const tab0=(location.hash.match(/tab=(chat|calc|src|hand|rev)/)||[])[1];
if(tab0){ const b=document.querySelector('nav.tabs button[data-tab="'+tab0+'"]'); if(b) b.click(); }
/* A question may arrive in the address (#q=...). It is checked before it is used: decoded,
   stripped of control characters, refused if it still carries markup, and capped in length, so a
   prepared link can only ever ask a question (audit 03). */
const q0=(location.hash.match(/q=([^&]+)/)||[])[1];
if(q0){
  let text="";
  try{ text=decodeURIComponent(q0.replace(/\+/g," ")); }catch(e){ text=""; }
  text=String(text).replace(/[\u0000-\u001F\u007F]/g," ").trim();
  if(!text || /[<>"'`]/.test(text) || text.length>MAX_Q){ toast(t("badLink")); }
  else setTimeout(()=>ask(text), 60);
  try{ history.replaceState(null,"",location.pathname+location.search+"#"+((location.hash.match(/lang=(en|ar)/)||[])[0]||"")); }catch(e){}
}
});

/* ================= service worker registration ================= */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
  /* when a newer build takes over, load it in this same open instead of leaving the old page up */
  var hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!hadController) { hadController = true; return; }
    try { if (sessionStorage.getItem('muyassir.reloaded') === '1') return; sessionStorage.setItem('muyassir.reloaded', '1'); } catch (e) {}
    location.reload();
  });
}

/* ================= test hook =================
   The automated tests run these exact functions inside a DOM, so what is checked is the shipped
   code and not a copy of it. Nothing here is used by the interface. */
/* ================= a question from a voice clip (on device) ================= */
/* The track requires the assistant to take a question as text, a voice clip, a text file or a scan.
   The clip is decoded in the browser and transcribed by a Whisper model stored in the repository
   (models/Xenova/whisper-base, quantised, gzipped the same way as the semantic model), so no audio
   and no text leaves the device and no service is contacted. Transcription is the weakest part of
   the app on numbers, so the transcript lands in the same review box the image path uses, the
   numbers it produced are shown back, and the question cannot be sent until they are confirmed. */
const VOICE_ID = "Xenova/whisper-base";
const VOICE_GZ_BYTES = 51620000; /* encoder + decoder + tokenizer, gzipped, as they are in the repo */
const VOICE_MAX_SECONDS = 60;
const VOICE = { st:"off", err:"", loaded:0, need:VOICE_GZ_BYTES, lastMb:-1, consent:false, pending:null, pipe:null, digits:false };
Object.assign(T.ar, { voiceTextLabel:"النص اللي طلع من المقطع — عدّله قبل السؤال" });
Object.assign(T.en, { voiceTextLabel:"Text from the clip — edit it before asking" });

Object.assign(T.ar, {
  measureTitle:"قياس الإجابات",
  measureIntro:"ده مش تحسين للتطبيق، ده قياس: كل سؤال تجاوبه، علّم الإجابة صح ولا غلط ولا جزئي، أو «مافهمتش السؤال» لو الصياغة هي المشكلة مش الإجابة. التطبيق بيسجل الحكم والوقت من السؤال للإجابة، ولو الإجابة رفض بيسألك الرفض صح ولا غلط. كله على جهازك، والمخرج ملف تنزّله وتبعته.",
  mAsk:"الإجابة دي صح؟", mAskRefusal:"الرفض ده صح؟",
  mRight:"صح", mPartly:"جزئي", mWrong:"غلط", mConfused:"مافهمتش السؤال",
  mRefRight:"الرفض صح", mRefWrong:"الرفض غلط",
  mSummary:"{n} سؤال · صح {r} · جزئي {p} · غلط {w} · مافهمش {c} · الوسيط {s} ثانية",
  mEmpty:"مفيش قياس لحد الآن.", mSaved:"اتسجل", mCleared:"اتمسح القياس",
  mRound:"{n} من {t}", mRoundStart:"الجولة بدأت: ١٢ سؤال",
  mRoundBtn:"ابدأ جولة الـ١٢ سؤال", mDl:"نزّل القياس (JSON)", mClear:"امسح القياس",
  mRoundDone:"خلصت الجولة"
});
Object.assign(T.en, {
  measureTitle:"Measuring the answers",
  measureIntro:"This is measurement, not tuning: for every question you ask, mark the answer right, partly right or wrong, or «I did not understand the question» when the wording is the problem rather than the answer. The app records the verdict and the time from the question to the answer, and when the app refused it asks whether the refusal was right. It all stays on your device; the output is a file you download and send.",
  mAsk:"Was that answer right?", mAskRefusal:"Was refusing right?",
  mRight:"Right", mPartly:"Partly", mWrong:"Wrong", mConfused:"I did not understand the question",
  mRefRight:"Refusal was right", mRefWrong:"Refusal was wrong",
  mSummary:"{n} questions · right {r} · partly {p} · wrong {w} · not understood {c} · median {s}s",
  mEmpty:"Nothing measured yet.", mSaved:"Recorded", mCleared:"Measurement cleared",
  mRound:"{n} of {t}", mRoundStart:"Round started: 12 questions",
  mRoundBtn:"Start the round of 12 questions", mDl:"Download the measurement (JSON)", mClear:"Clear the measurement",
  mRoundDone:"Round finished"
});

Object.assign(T.ar, {
  i16395Title:"التحويل لخط 16395",
  i16395Note:"ده ملخص للسؤال اللي التطبيق رفض يجاوب عليه، مع الأسئلة اللي قبله، عشان اللي بيجاوب على الخط يبدأ من نفس النقطة. انسخه والصقه في مكالمة أو رسالة، أو نزّله ملفًا وابعته بنفسك.",
  i16395ItemLabel:"السؤال اللي عايز تحوّله",
  i16395Copy:"انسخ ملخص التحويل", i16395Dl:"نزّل ملف التحويل (JSON)",
  i16395Empty:"مفيش أسئلة محوّلة لحد الآن. اسأل سؤال مش مغطى وهيظهر هنا.",
  i16395Stub:"التطبيق مش بيبعت حاجة لوحده: مفيش سيرفر ولا اتصال ولا مفتاح. الملف ده شكل الطلب اللي نسخة مستضافة هتبعته للخط أو للبوابة، ومعاه ملخص المحادثة. اللي لسه ناقص عندنا: الطرف اللي بيستقبل، وتسجيل رقم للطلب، وحد أقصى لمدة الاحتفاظ بالبيانات."
});
Object.assign(T.en, {
  i16395Title:"Handing it to the 16395 line",
  i16395Note:"This is a summary of the question Muyassir refused, with the questions before it, so whoever answers on the line starts where the citizen is. Copy it into a call or a message, or download it and send it yourself.",
  i16395ItemLabel:"The question to hand over",
  i16395Copy:"Copy the handoff summary", i16395Dl:"Download the handoff file (JSON)",
  i16395Empty:"Nothing has been handed off yet. Ask a question the app does not cover and it appears here.",
  i16395Stub:"The app sends nothing on its own: no server, no request, no key. This file is the shape a hosted version would post to the line or to the Authority's site, with the conversation summary on it. What is still missing on our side: a receiving end, a ticket number to return, and a stated retention period."
});
Object.assign(T.ar, {
  qClaimed:"مستلم", qClosed:"مغلق", qClaim:"استلم", qClose:"أغلق",
  qBy:"المسؤول:", qAudit:"سجل التغييرات",
  qActClaim:"استلام", qActClose:"إغلاق", qActStatus:"تغيير الحالة", qActImported:"دخل القائمة", qActNote:"ملاحظة",
  qMerged:"اتدمج: {a} سؤال جديد، الإجمالي {t}.",
  revTally2:"مفتوح: {o} · مستلم: {c} · اتجاوب: {a} · محتاج مصدر: {n} · مغلق: {x}",
  staffNameLabel:"اسمك (بيتسجل في سجل التغييرات)", staffRoleLabel:"دورك", staffSave:"احفظ هويتي", staffSaved:"اتحفظت",
  staffRoleAgent:"موظف خدمة ممولين", staffRoleReviewer:"مراجع", staffRoleLead:"مسؤول مكتب",
  qLimit:"الطابور ده مشترك بتبادل الملف، مش بسيرفر: الموظف يفتح نسخة، يشتغل عليها، ويدمجها مع نسخة زميله من غير ما يضيع استلام ولا سطر من سجل التغييرات. الهوية اللي بتتسجل هي اللي الشخص كتبها على جهازه، مش تسجيل دخول متحقق منه. النسخة اللي على سيرفر محتاجة قاعدة بيانات، وحسابات بتوثيق حقيقي، وسجل إجراءات الموظف ما يقدرش يعدله."
});
Object.assign(T.en, {
  qClaimed:"claimed", qClosed:"closed", qClaim:"Claim", qClose:"Close",
  qBy:"assigned to:", qAudit:"Change log",
  qActClaim:"claimed", qActClose:"closed", qActStatus:"status change", qActImported:"entered the queue", qActNote:"note",
  qMerged:"Merged: {a} new question(s), {t} in total.",
  revTally2:"open: {o} · claimed: {c} · answered: {a} · needs source: {n} · closed: {x}",
  staffNameLabel:"Your name (recorded in the change log)", staffRoleLabel:"Your role", staffSave:"Save my identity", staffSaved:"Saved",
  staffRoleAgent:"Investor services officer", staffRoleReviewer:"Reviewer", staffRoleLead:"Office lead",
  qLimit:"This queue is shared by exchanging the file, not by a server: a staff member opens a copy, works on it, and merges it with a colleague's copy without losing a claim or a line of the change log. The identity recorded is what the person typed on their own device, not a verified sign-in. A hosted version needs a database, accounts with real authentication, and a per-action record staff cannot edit."
});
function voicePct(){ return VOICE.need ? Math.min(99, Math.round(VOICE.loaded / VOICE.need * 100)) : 0; }
function voiceRender(){
  const btn = document.getElementById("voiceBtn"), sub = document.getElementById("voiceSub");
  if(!btn) return;
  btn.textContent = VOICE.st === "consent" ? t("voiceConsentBtn") : t("voiceBtn");
  btn.disabled = (VOICE.st === "loading" || VOICE.st === "reading");
  if(!sub) return;
  if(VOICE.st === "loading") sub.textContent = t("voiceLoading") + " — " + voicePct() + "%";
  else if(VOICE.st === "reading") sub.textContent = t("voiceReading") + " · " + t("voiceSlow");
  else if(VOICE.st === "consent") sub.textContent = t("voiceMetered");
  else if(VOICE.st === "error") sub.textContent = VOICE.err || t("voiceErr");
  else sub.textContent = t("voiceHint");
}
async function voiceLoad(){
  if(VOICE.st === "loading" || VOICE.st === "ready") return;
  VOICE.st = "loading"; VOICE.loaded = 0; VOICE.lastMb = -1; VOICE.err = "";
  voiceRender();
  try{
    aiPatchFetch();
    const mod = await import("./transformers.min.js");
    const env = mod.env;
    env.allowRemoteModels = false; env.allowLocalModels = true; env.localModelPath = "./models/";
    env.backends.onnx.wasm.numThreads = 1; env.backends.onnx.wasm.wasmPaths = "./";
    if(!env.backends.onnx.wasm.wasmBinary){
      const gz = await window.fetch("./ort-wasm-simd-threaded.asyncify.wasm.gz");
      if(!gz.ok) throw new Error("wasm " + gz.status);
      env.backends.onnx.wasm.wasmBinary = await new Response(gz.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    }
    VOICE.pipe = await mod.pipeline("automatic-speech-recognition", VOICE_ID, { quantized: true });
    VOICE.st = "ready";
  }catch(e){
    VOICE.st = "error"; VOICE.err = t("voiceErr");
    VOICE.lastError = String((e && e.message) || e);
  }
  voiceRender();
}
/* decode the clip to 16 kHz mono, which is what Whisper expects, and cap it at one minute */
async function voiceDecode(file){
  const buf = await file.arrayBuffer();
  const AC = window.AudioContext || window.webkitAudioContext;
  if(!AC || !window.OfflineAudioContext) throw new Error("no audio context");
  const ctx = new AC();
  const decoded = await ctx.decodeAudioData(buf);
  const secs = Math.min(decoded.duration || 0, VOICE_MAX_SECONDS);
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(secs * 16000)), 16000);
  const src = off.createBufferSource(); src.buffer = decoded; src.connect(off.destination); src.start();
  const rendered = await off.startRendering();
  try{ ctx.close(); }catch(e){}
  return { audio: rendered.getChannelData(0), trimmed: (decoded.duration || 0) > VOICE_MAX_SECONDS };
}
async function voiceStart(file){
  if(!file) return;
  VOICE.err = ""; VOICE.digits = false;
  try{
    if(VOICE.st !== "ready"){
      const c = aiConn();
      const quiet = (c.type === "wifi" || c.type === "ethernet") && !c.metered;
      if(!quiet && !VOICE.consent){ VOICE.st = "consent"; VOICE.pending = file; voiceRender(); return; }
      await voiceLoad();
      if(VOICE.st !== "ready"){ voiceRender(); return; }
    }
    VOICE.st = "reading"; voiceRender();
    const { audio, trimmed } = await voiceDecode(file);
    const out = await VOICE.pipe(audio, { language: "ar", task: "transcribe" });
    const raw = String((out && out.text) || "").trim();
    const txt = toAsciiDigits(raw).replace(/\s+/g, " ").trim();
    VOICE.st = "ready"; voiceRender();
    if(!txt){ toast(t("voiceNoText")); return; }
    /* the same review box the image path uses: the text is visible, editable, and a question with
       numbers cannot be sent until the numbers are confirmed */
    OCR.src = "voice"; OCR.st = "done"; OCR.prog = 1; OCR.err = ""; OCR.pending = null;
    const box = document.getElementById("ocrText"), note = document.getElementById("ocrNote");
    const row = document.getElementById("ocrConfirmRow"), cb = document.getElementById("ocrConfirm"), lab = document.getElementById("ocrConfirmLabel");
    const nums = (txt.match(/\d[\d.,]*/g) || []).filter(x => x.replace(/\D/g, "").length >= 1).slice(0, 8);
    if(box) box.value = txt;
    VOICE.digits = nums.length > 0;
    OCR.digits = VOICE.digits;
    if(row && cb && lab){
      row.hidden = !VOICE.digits;
      cb.checked = false;
      lab.textContent = VOICE.digits ? (t("voiceConfirm") + " — " + t("voiceNumbers") + ": " + nums.join(" · ")) : t("voiceConfirm");
    }
    if(note) note.textContent = trimmed ? (t("voiceLong") + " " + (VOICE.digits ? t("voiceDigits") : t("voiceExp"))) : (VOICE.digits ? t("voiceDigits") : t("voiceExp"));
    ocrRender(); ocrUseState();
  }catch(e){
    VOICE.st = (VOICE.pipe ? "ready" : "error"); VOICE.err = t("voiceErr");
    VOICE.lastError = String((e && e.message) || e);
    voiceRender(); toast(t("voiceErr"));
  }
}
(function(){
  const btn = document.getElementById("voiceBtn"), inp = document.getElementById("voiceFile");
  if(!btn || !inp) return;
  btn.onclick = () => {
    if(VOICE.st === "consent"){ VOICE.consent = true; const f = VOICE.pending; VOICE.st = "off"; if(f) voiceStart(f); return; }
    inp.click();
  };
  inp.addEventListener("change", e => {
    const f = e.target.files && e.target.files[0]; e.target.value = "";
    if(f) voiceStart(f);
  });
  voiceRender();
})();



window.__muyassir = {
  get KB(){ return KB; },
  get T(){ return T; },
  get t(){ return t; },
  match: match, matchAI: matchAI, aiDecide: aiDecide, aiRank: aiRank, aiAutoStartAllowed: aiAutoStartAllowed, aiConn: aiConn,
  parseAmount: parseAmount, idHit: idHit, esc: esc, keep: keep, dat: dat,
  answerCard: answerCard, ask: ask, salaryTax: salaryTax, smeTax: smeTax, validEntry: validEntry,
  lawIdOf: lawIdOf, cover: cover, norm: norm, toks: toks, fmtDate: fmtDate, allData: allData,
  GUIDE: GUIDE, A_MS: A_MS, T_MS: T_MS, arText: arText, setReg: setReg, guideBlock: guideBlock, voiceStart: voiceStart, voiceRender: voiceRender,
  get REG(){ return REG; }, get VOICE(){ return VOICE; }, setVOICE: function(o){ Object.assign(VOICE,o||{}); },
  txtStart: txtStart,
  statsAggregate: statsAggregate, statsMergeObj: statsMergeObj, mergedTotals: mergedTotals,
  revReplyText: revReplyText, hoOpenReply: hoOpenReply, revParse: revParse,
  setReview: function(items){ review = Array.isArray(items)? items : []; revSave(); renderReview(); },
  get review(){ return review; }, statsBump: statsBump,
  qidFor: qidFor, qMergeInto: qMergeInto, qClaim: qClaim, qClose: qClose, qExport: qExport,
  qMergeFromText: qMergeFromText, qStateLabel: qStateLabel, qSetStatus: qSetStatus,
  handoffPayload: handoffPayload, handoff16395Text: handoff16395Text, handoffItem: handoffItem,
  measureStart: measureStart, measureMark: measureMark, measureSummary: measureSummary,
  measureExport: measureExport, get measure(){ return measure; }, setMeasure: function(a){ measure=Array.isArray(a)?a:[]; measureSave(); },
  get handoff(){ return handoff; }, setHandoff: function(a){ handoff = Array.isArray(a)? a : []; renderHandoff(); },
  setStaff: function(o){ Object.assign(staff,o||{}); staffSave(); }, get staff(){ return staff; }
};
