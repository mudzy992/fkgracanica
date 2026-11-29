import test from 'node:test';
import assert from 'node:assert/strict';
import { campaignLabel,campaignPercent,campaignProgress,validCampaign } from '../lib/communications-admin-model.ts';

test('newsletter campaign status and progress handle draft and settled counts',()=>{assert.equal(campaignLabel('DRAFT'),'Nacrt');assert.equal(campaignProgress({id:'c1',subject:'x',htmlBody:'',textBody:'',status:'DRAFT',sentCount:0,failCount:0,targetCount:0,createdAt:''}),'—');assert.equal(campaignPercent({id:'c2',subject:'x',htmlBody:'',textBody:'',status:'SENDING',sentCount:7,failCount:1,targetCount:10,createdAt:''}),80);assert.match(campaignProgress({id:'c2',subject:'x',htmlBody:'',textBody:'',status:'SENDING',sentCount:7,failCount:1,targetCount:10,createdAt:''}),/čeka 2/);});
test('campaign draft requires safe CTA URL when enabled',()=>{assert.equal(validCampaign('Naslov','Tekst',false,'',''),true);assert.equal(validCampaign('Naslov','Tekst',true,'Saznaj više','https://example.ba'),true);assert.equal(validCampaign('','Tekst',false,'',''),false);assert.equal(validCampaign('Naslov','Tekst',true,'','javascript:alert(1)'),false);});
