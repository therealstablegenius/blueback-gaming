import assert from 'node:assert/strict';
import {test} from 'node:test';
import {matchedCells} from '../graphics/cabinet-reels.js';
const lines=[[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2]];
test('no markers in a preview, while spinning, or without server coordinates',()=>{
 assert.equal(matchedCells(5,3,false,[],lines).size,0);
 assert.equal(matchedCells(5,3,true,[{lineIndex:0,count:5}],lines).size,0);
 assert.equal(matchedCells(5,3,false,[{lineIndex:8,count:5}],lines).size,0);
});
test('only the projected matching cells, and de-duplicate overlapping lines',()=>{
 assert.deepEqual([...matchedCells(5,3,false,[{lineIndex:0,count:5},{lineIndex:3,count:3}],lines)].sort((a,b)=>a-b),[0,1,4,7,8,10,13]);
 assert.deepEqual([...matchedCells(3,1,false,[{lineIndex:0,count:3}],[[0,0,0]])],[0,1,2]);
 assert.deepEqual([...matchedCells(5,3,false,[{lineIndex:0,count:2},{lineIndex:0,count:NaN}],lines)],[]);
});
