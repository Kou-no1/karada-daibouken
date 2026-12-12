const {test}=require('node:test'),assert=require('node:assert/strict'),D=require('../../src/content.js'),E=require('../../src/engine.js');
const search=(q,f='all')=>E.atlasFind(D.organs,D.systems,f,q),ids=(q,f)=>search(q,f).map(r=>r.organ.id);
test('empty search preserves all 63 items and original order',()=>{assert.deepEqual(ids('　 '),D.organs.map(o=>o.id));});
test('exact reading first; kana and width normalization',()=>{assert.equal(ids('しんぞう')[0],'circ-heart');assert.deepEqual(ids('シンゾウ'),ids('しんぞう'));assert.deepEqual(ids('ｼﾅﾌﾟｽ'),ids('シナプス'));});
test('alternate names and precise organ ranking',()=>{assert.equal(ids('膵臓')[0],'digest-pancreas');assert.equal(ids('血漿')[0],'circ-plasma');assert.equal(ids('ニューロン')[0],'nerve-neuron');});
test('search concepts from original descriptions, not made up text',()=>{assert.ok(ids('酸素').includes('resp-alveoli'));assert.ok(ids('養分').includes('digest-small-intestine'));assert.ok(ids('酸素 血液').every(id=>ids('酸素').includes(id)&&ids('血液').includes(id)));});
test('system filters intersect with keyword; empty result remains empty',()=>{assert.ok(search('酸素','resp').every(r=>r.organ.system==='resp'));assert.equal(ids('unmatchableZZZZ').length,0);assert.equal(ids('しんぞう','life').length,0);});
test('name matches explain why and search is read only',()=>{const before=JSON.stringify(D.organs);assert.equal(search('しんぞう')[0].reason,'名前・読み');assert.equal(JSON.stringify(D.organs),before);});
