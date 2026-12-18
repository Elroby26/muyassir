import {JSDOM} from 'jsdom'; import fs from 'node:fs';
const html=fs.readFileSync('index.html','utf8').replace(/<script src="app\.js"><\/script>/,'');
const dom=new JSDOM(html,{url:'https://example.test/',runScripts:'outside-only',pretendToBeVisual:true});
dom.window.eval(fs.readFileSync('app.js','utf8'));
const a=dom.window.__muyassir;
const qs=[
 ['رسم المغادرة كام لما أسافر بره مصر؟','dev-resources-fee'],
 ['عندي محل حجم أعماله ٧٠٠ ألف في السنة، النظام المبسط إيه وبقدمه إزاي؟','sme-simplified'],
 ['إزاي أدخل القائمة البيضاء وكارت التميز الضريبي؟','white-list'],
 ['عندي نزاع ضريبي قديم، ينفع أنهيه بالاتفاق؟','dispute-settlement'],
 ['دمغة تداول الأسهم في البورصة كام؟','egx-stamp'],
 ['المساهمة التكافلية للتأمين الصحي بتتحصل إزاي؟','solidarity-contribution'],
 ['فيه تمويل للمشروعات اللي داخلة النظام المبسط؟','sme-financing'],
 ['أنا لسه بأسس مصنع ومش معايا سند حيازة، أعمل بطاقة ضريبية إزاي؟','temp-tax-card'],
 ['مشروعي في النظام المبسط، استرداد رصيد القيمة المضافة بياخد قد إيه؟','vat-refund-balance'],
 ['كنت شغال من غير تسجيل، ينفع أسوي وضعي دلوقتي؟','settle-unregistered'],
 ['مقابل التأخير على ضريبة قديمة ممكن يوصل لكام في المية؟','delay-cap'],
 ['أنا بشتغل في السعودية، ضريبة الدخل هناك كام؟','DECLINE']
];
for(const [q,exp] of qs){ const r=a.match(q); const got=r.kind==='answer'?r.e.id:r.kind; console.log((got===exp?'OK  ':'MISS')+' '+got+' (want '+exp+') :: '+q); }
