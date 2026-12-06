import { test } from 'node:test';
import assert from 'node:assert/strict';
import { imageMetrics, pairLandmarks } from './metrics.mjs';
class PNG { constructor({width,height}) { this.data = new Uint8Array(width*height*4); } }
test('height padding and each 100px strip are counted even with transparent pixels', () => {
  const a={width:1,height:101,data:new Uint8Array(404)}, b={width:1,height:100,data:new Uint8Array(400)};
  const result=imageMetrics(a,b,()=>0,PNG);
  assert.equal(result.strips.length,2);
  assert.equal(result.strips[0].exactPercent,0);
  assert.equal(result.strips[1].exactPercent,100);
  assert.equal(result.strips[1].pixelmatchPercent,100);
  assert.equal(result.exactPercent,100/101);
});
test('unpaired and mutually missing landmarks are explicit', () => {
  const pairs=pairLandmarks({header:[{x:0}],nav:[],buttons:[{key:'A'},{key:'B'}]}, {header:[],nav:[],buttons:[{key:'A'}]});
  assert.equal(pairs.header[0].status,'nedostaje Next');
  assert.equal(pairs.nav[0].status,'nedostaje oboje');
  assert.equal(pairs.buttons[1].status,'nedostaje Next');
});

test('headings and cards with different semantic keys are not paired by position', () => {
  const pairs=pairLandmarks({h2:[{key:'one'}],cards:[{key:'/vijesti/one'}]}, {h2:[{key:'two'}],cards:[{key:'/vijesti/two'}]});
  assert.deepEqual(pairs.h2.map(x=>x.status), ['nedostaje Next','nedostaje Vite']);
  assert.deepEqual(pairs.cards.map(x=>x.status), ['nedostaje Next','nedostaje Vite']);
});
