import assert from 'node:assert/strict';
import {test} from 'node:test';
import {solitaireOverview,solitaireMeshData,solitairePips,solitaireAtlasSize,BACK,EMPTY,EDGE} from '../graphics/solitaire-overview.js';
test('public overview keeps stock, waste, four foundations and all seven column positions',()=>{
 const board={stockCount:20,waste:[2,25],foundations:[[0,1],[],[26],[]],tableau:[{cards:[null,14]},{cards:[]},{cards:[null,null,5]},{cards:[51]}, {cards:[null]}, {cards:[27,28]}, {cards:[]}]};
 const old=JSON.stringify(board),v=solitaireOverview(board);assert.equal(v.preview,false);assert.equal(v.slots.length,13);
 assert.deepEqual(v.slots.map(s=>s.value),[BACK,25,1,EMPTY,26,EMPTY,14,EMPTY,5,51,BACK,28,EMPTY]);
 assert.deepEqual(v.slots.filter(s=>s.row===1).map(s=>s.column),[0,1,2,3,4,5,6]);assert.equal(JSON.stringify(board),old);
 assert.equal(solitaireOverview().preview,true);assert.equal(solitaireOverview({}).slots.filter(x=>x.value!==EMPTY).length,0);
});
test('no invalid or hidden card values escape the public projection',()=>{
 const v=solitaireOverview({stockCount:0,stock:[51],waste:[65],foundations:[[-1]],tableau:[{cards:[51,null]},{cards:[52]}]});
 assert.equal(v.slots[0].value,EMPTY);assert.equal(v.slots[1].value,EMPTY);assert.equal(v.slots[6].value,BACK);assert.equal(v.slots[7].value,EMPTY);assert(!v.slots.some(s=>s.value===51));
});
test('batched rounded geometry provides finite matching positions/normals/UVs',()=>{
 const v=solitaireOverview({stockCount:24,waste:[],tableau:[{cards:[0]}]});const m=solitaireMeshData(v.slots,new Map([[BACK,[0,0,.2,.2]],[0,[.2,.2,.4,.4]],[EDGE,[.75,0,1,.25]]]));
 assert.equal(m.positions.length/3,2*16*9);assert.equal(m.positions.length,m.normals.length);assert.equal(m.texcoords.length/2,m.positions.length/3);
 assert([...m.positions,...m.normals,...m.texcoords].every(Number.isFinite));assert(m.texcoords.every(x=>x>=0&&x<=1));
 for(let n=1;n<=10;n++)assert.equal(solitairePips(n),n);
});

test('texture resolution follows drawing-buffer card scale, not an unconditional high allocation',()=>{assert.deepEqual(solitaireAtlasSize(960,151,true),[416,640]);assert.deepEqual(solitaireAtlasSize(2160,850,true),[832,1280]);assert.deepEqual(solitaireAtlasSize(2160,850,false),[416,640]);});
