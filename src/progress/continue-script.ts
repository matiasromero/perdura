import { key } from "./store";

export type Lesson = { id: string; title: string; href: string };

// The same choice as Continue's, made by the page while it loads, before it
// is drawn and before React runs. It changes the link just before it.
export function continueScript(lessons: Lesson[], t: string) {
  // Inside a <script>, "<" could end it.
  // Stryker disable next-line StringLiteral: no title or text of the site has a "<".
  const data = JSON.stringify([key, lessons, t]).replace(/</g, "\\u003c");
  return `(function(a,d){try{var done=JSON.parse(localStorage.getItem(d[0])).done,l=d[1];if(!Object.keys(done).length)return;for(var i=0;i<l.length;i++)if(!done[l[i].id]){a.href=l[i].href;a.textContent=d[2].replace("{title}",l[i].title);return}}catch(e){}})(document.currentScript.previousElementSibling,${data})`;
}
