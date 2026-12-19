// Shared routing for the premium static assets. APIs are routed before this.
export function siteAssetPath(path: string): string {
  const pages: Record<string,string> = {
    '/':'/index.html','/cabinet':'/cabinet.html','/room':'/room.html',
    '/admin':'/admin.html','/display':'/display.html','/pair':'/pair.html',
    '/casino-floor/':'/casino-floor/index.html'
  };
  return Object.hasOwn(pages,path) ? pages[path] : path;
}
const FLOOR = "default-src 'self'; script-src 'self' https://unpkg.com; style-src 'self'; img-src 'self' data:; media-src 'self' blob: https:; frame-src https://www.youtube-nocookie.com https://kansascity.granicus.com; connect-src 'self' https:; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'";
const CABINET = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src http: https:; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'";
export function sitePagePolicy(path: string): string | undefined {
  if(path==='/casino-floor/index.html')return FLOOR;
  if(path==='/slots.html')return CABINET.replace('connect-src http: https:',"connect-src 'none'");
  if(path==='/orbital.html')return CABINET.replace('connect-src http: https:','connect-src \'none\'');
  return undefined; // retain standard Worker/API policy on all other routes
}

// Media-only cache; HTML, scripts and configuration revalidate on release.
export function assetCacheControl(path:string,status:number):string {
 return (status===200||status===206)&&/\.(?:webp|jpg|png|mp4)$/i.test(path)
   ?'public, max-age=3600':'no-cache';
}
