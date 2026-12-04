import type { ContentResult } from "../types/content";
import {getPublishedPages} from "./pages";
import {pathFor} from "./paths";
import {routeForSlug} from "../types/routes";

export function indexableUrls(data: ContentResult, site: URL): string[] {
  if(data.source!=="sanity" || data.content.settings.isFictional) return [];
  return getPublishedPages(data.content).filter(page=>!page.noindex)
    .map(page=>new URL(pathFor(routeForSlug(page.slug)),site).href);
}
export function sitemap(data: ContentResult, site: URL): Response {
  const urls=indexableUrls(data,site);
  const escape=(value:string)=>value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
    urls.map(url=>"<url><loc>"+escape(url)+"</loc></url>").join("")+"</urlset>",
    {headers:{"Content-Type":"application/xml; charset=utf-8"}});
}
export function robots(data: ContentResult, site: URL): Response {
  const link=indexableUrls(data,site).length ? `Sitemap: ${new URL(pathFor("/sitemap.xml"),site)}\n` : "";
  return new Response("User-agent: *\nAllow: /\n"+link,{headers:{"Content-Type":"text/plain; charset=utf-8"}});
}
