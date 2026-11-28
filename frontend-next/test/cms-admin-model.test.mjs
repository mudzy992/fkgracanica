import test from 'node:test';
import assert from 'node:assert/strict';
import { canDeleteCmsPage,flattenCmsMenu,pageHref,parseSectionConfig,validCmsSlug } from '../lib/cms-admin-model.ts';

test('CMS deletion policy and slug rules protect system and published pages',()=>{assert.equal(canDeleteCmsPage({id:'d',slug:'draft',title:'Draft',status:'DRAFT',isSystem:false}),true);assert.equal(canDeleteCmsPage({id:'s',slug:'home',title:'Home',status:'DRAFT',isSystem:true}),false);assert.equal(canDeleteCmsPage({id:'p',slug:'news',title:'News',status:'PUBLISHED',isSystem:false}),false);assert.equal(validCmsSlug('about-us-2026'),true);assert.equal(validCmsSlug('Bad Slug'),false);assert.equal(pageHref({id:'h',slug:'home',title:'Home',status:'PUBLISHED',isSystem:true}),'/');});
test('CMS menu flatten keeps parent relations and order for nested items',()=>{const result=flattenCmsMenu([{id:'root',label:'Glavno',sortOrder:0,children:[{id:'child',label:'Podmeni',sortOrder:0}]}]);assert.deepEqual(result.map(item=>[item.id,item.parentId,item.sortOrder]),[['root',null,0],['child','root',1]]);});
test('widget configuration accepts only JSON objects',()=>{assert.deepEqual(parseSectionConfig('{"title":"Naslov"}'),{title:'Naslov'});assert.equal(parseSectionConfig('[]'),null);assert.equal(parseSectionConfig('{'),null);});
