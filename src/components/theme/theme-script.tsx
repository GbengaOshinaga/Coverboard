// Sets the dark class on <html> before the first paint, so a dark-mode page
// never flashes light. The saved choice wins; with none (or "system") it
// follows the device, and keeps following it if the device switches.
// A choice is only saved when the person picks one (ThemeToggle), and it is a
// preference they asked for, so it needs no cookie consent.

export const THEME_KEY = "coverboard-theme";

const script = `(function(){try{
var k=${JSON.stringify(THEME_KEY)},m=window.matchMedia("(prefers-color-scheme: dark)");
function apply(){var t=localStorage.getItem(k);var d=t==="dark"||(t!=="light"&&m.matches);
document.documentElement.classList.toggle("dark",d);}
apply();m.addEventListener("change",apply);window.addEventListener("storage",function(e){if(e.key===k)apply();});
}catch(e){}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
