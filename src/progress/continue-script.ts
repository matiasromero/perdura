import { dictionaries, type Locale } from "@/i18n";
import { levelsOf } from "./levels";
import { key } from "./store";

// What the home page's way into the path is made of: the lessons, where else it
// can lead, and what it says to someone with progress.
export function wayIn(lang: Locale) {
  const t = dictionaries[lang].progress;
  return {
    lessons: levelsOf(lang).flatMap(({ lessons }) =>
      lessons.map(({ id, title, href }) => ({ id, title, href })),
    ),
    path: `/${lang}/path/`,
    diploma: `/${lang}/diploma/`,
    account: `/${lang}/account/`,
    // What goes before and after its link.
    notice: t.expired.split("{signIn}"),
    t: {
      enter: t.enter,
      signIn: t.signIn,
      continue: t.continue,
      diploma: t.diploma,
      summary: t.summary,
      browser: t.browser,
      account: t.account,
      waiting: t.waiting,
      nowhere: t.nowhere,
      all: t.all,
      path: t.path,
    },
  };
}

export type Way = ReturnType<typeof wayIn>;

// The same choice as Continue's, made by the page while it loads, before it
// is drawn and before React runs. It changes what is just before it: the link,
// or the link and its note. A lesson counts as in `completed` of store.ts.
export function continueScript(way: Way) {
  // Inside a <script>, "<" could end it.
  // Stryker disable next-line StringLiteral: no title or text of the site has a "<".
  const data = JSON.stringify([key, way]).replace(/</g, "\\u003c");
  return `(function(last,[key,{lessons,path,diploma,account,notice,t}]){try{
const {owner,done,pending,expired}=JSON.parse(localStorage.getItem(key));
const saved=lessons.filter(({id})=>!isNaN(Date.parse(done[id])));
if(!saved.length&&!expired)return;
const next=lessons.find((lesson)=>!saved.includes(lesson));
const link=last.matches("a")?last:last.previousElementSibling;
link.href=expired?account:next?next.href:diploma;
link.textContent=expired?t.enter:next?t.continue.replace("{title}",next.title):t.diploma;
if(link===last)return;
const [all,far,where]=last.children;
if(expired){
all.textContent=notice[0];
far.href=account;
far.textContent=t.signIn;
where.textContent=notice[1];
}else if(next){
far.textContent=t.summary.replace("{done}",saved.length).replace("{total}",lessons.length);
where.textContent=" · "+t[owner?pending.length?"waiting":"account":"browser"];
}else{
all.textContent=t.all.replace("{total}",lessons.length)+" ";
far.textContent=t.path;
}
last.hidden=false;
}catch{}})(document.currentScript.previousElementSibling,${data})`;
}
