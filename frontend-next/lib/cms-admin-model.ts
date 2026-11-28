export type CmsSection={id:string;pageId:string;widgetType:string;sortOrder:number;config:Record<string,unknown>;enabled:boolean};
export type CmsPage={id:string;slug:string;title:string;status:'DRAFT'|'PUBLISHED'|string;seoTitle?:string|null;seoDesc?:string|null;isSystem:boolean;sections?:CmsSection[]};
export type CmsWidget={type:string;label:string;category:string};
export type CmsMenuItem={id?:string;label:string;sortOrder:number;pageId?:string|null;path?:string|null;externalUrl?:string|null;parentId?:string|null;isSystem?:boolean;enabled?:boolean;page?:{slug:string}|null;children?:CmsMenuItem[]};
export function canDeleteCmsPage(page:CmsPage){return !page.isSystem&&page.status==='DRAFT';}
export function pageHref(page:CmsPage){return page.slug==='home'?'/':`/p/${page.slug}`;}
export function flattenCmsMenu(items:CmsMenuItem[]):CmsMenuItem[]{const result:CmsMenuItem[]=[];const visit=(nodes:CmsMenuItem[],parentId?:string|null)=>nodes.forEach((item)=>{const normalized={...item,parentId:parentId===undefined?(item.parentId??null):parentId,sortOrder:result.length};result.push(normalized);if(item.children?.length)visit(item.children,item.id);});visit(items);return result;}
export function validCmsSlug(value:string){return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.trim());}
export function parseSectionConfig(text:string):Record<string,unknown>|null{try{const value:unknown=JSON.parse(text);return value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;}catch{return null;}}
