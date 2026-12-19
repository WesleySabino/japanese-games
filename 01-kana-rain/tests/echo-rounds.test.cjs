const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Echo=require('../src/echo-rounds.js');
const context=vm.createContext({});
vm.runInContext(fs.readFileSync(require.resolve('../src/data.js'),'utf8'),context);
const D=context.JPData;
const kana=(...chars)=>chars.map(c=>D.kanaByChar[c]);
const vowels=kana('あ','い','う','え','お');
function seeded(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
}
function verifyChoices({target,answer,choices}){
  assert.equal(choices.length,3);
  assert.equal(choices[answer],target);
  const readings=new Set();
  for(const k of choices){
    assert.equal(k.script,target.script);
    for(const variant of D.romajiVariants(k.char)){
      assert.ok(!readings.has(variant),'ambiguous sound '+variant+' in '+choices.map(c=>c.char));
      readings.add(variant);
    }
  }
}

test('the standalone browser API needs no learner and keeps the pool intact',()=>{
  vm.runInContext(fs.readFileSync(require.resolve('../src/echo-rounds.js'),'utf8'),context);
  const pool=Object.freeze(vowels.slice());
  const run=context.KanaEchoRounds.create(pool,seeded(10));
  const targets=new Set();
  for(let i=0;i<pool.length;i++){
    const wave=run.next();
    targets.add(wave.target);
    run.tap(wave.answer,.4);
  }
  assert.equal(targets.size,pool.length);
  assert.equal(run.stats.streak,pool.length);
  assert.equal(Echo.create(pool).stats.streak,0);
});

test('every kana can be the target with two unambiguous same-script alternatives',()=>{
  for(const k of D.kana){
    const run=Echo.create([k,...D.kana.filter(item=>item!==k)],()=>0);
    const wave=run.next();
    assert.equal(wave.target,k);
    verifyChoices(wave);
  }
  // Only three sounds available even though there are six spellings.
  const pool=kana('じ','ぢ','ず','づ','を','お');
  const run=Echo.create(pool,seeded(23));
  const lanes=new Set();
  let previous;
  for(let i=0;i<120;i++){
    const wave=run.next();
    verifyChoices(wave);
    lanes.add(wave.answer);
    const readings=D.romajiVariants(wave.target.char);
    if(previous)assert.ok(!previous.some(r=>readings.includes(r)));
    previous=readings;
    if(i%2)run.expire();
    else run.tap(wave.answer,.5);
  }
  assert.equal(lanes.size,3);
  assert.throws(()=>Echo.create(kana('ア','イ','ウ','じ','ぢ','あ')),RangeError);
  assert.throws(()=>Echo.create([]),RangeError);
});

test('the visual confusion graph can supply a similar foil without giving away its lane',()=>{
  const pool=kana('シ','ア','イ','ツ');
  const run=Echo.create(pool,seeded(7));
  const picked=new Set();
  for(let i=0;i<160;i++){
    const wave=run.next();
    run.tap(wave.answer,.2);
    if(wave.target.char!=='シ')continue;
    const lane=wave.choices.findIndex(k=>k.char==='ツ');
    if(lane!==-1)picked.add(lane);
  }
  assert.equal(picked.size,3);
});

test('wrong taps count once per lane and the prompt returns once three waves later',()=>{
  const run=Echo.create(vowels,seeded(42));
  assert.equal(run.tap(0,0),'ignored');
  assert.equal(run.expire(),false);
  run.tap(run.next().answer,.3);
  const wave=run.next();
  const bad=(wave.answer+1)%3;
  for(const invalid of [-1,3,1.5,'1'])assert.equal(run.tap(invalid,.1),'ignored');
  assert.equal(run.tap(bad,.2),'wrong');
  assert.equal(run.stats.streak,0);
  assert.equal(run.tap(bad,.3),'ignored');
  assert.equal(run.next(),wave);
  assert.equal(run.tap((bad+1)%3,.4),'wrong');
  assert.equal(run.tap(wave.answer,.5),'hit');
  assert.equal(run.tap(wave.answer,.5),'ignored');
  assert.equal(run.expire(),false);
  assert.deepEqual(run.stats,{score:2,clean:1,streak:0,high:1,errors:2,misses:0});
  for(let i=0;i<2;i++){
    const other=run.next();
    assert.notEqual(other.target,wave.target);
    run.tap(other.answer,.4);
  }
  assert.equal(run.next().target,wave.target);
  run.tap(run.next().answer,.4);
  assert.notEqual(run.next().target,wave.target);
});

test('speed grows on quick independent catches, slows on misses and stays bounded',()=>{
  const run=Echo.create(vowels,seeded(1337));
  const first=run.next();
  assert.equal(first.fallSeconds,4.4);
  run.tap(first.answer,.7);
  const corrected=run.next();
  run.tap((corrected.answer+1)%3,.1);
  run.tap(corrected.answer,.1);
  assert.equal(run.stats.streak,0);
  assert.equal(run.stats.clean,1);
  assert.equal(run.next().fallSeconds,4.4);
  run.tap(run.next().answer,.35);
  assert.ok(run.next().fallSeconds<4.4);
  for(let i=0;i<30;i++)run.tap(run.next().answer,.3);
  const timeout=run.next();
  assert.equal(timeout.fallSeconds,2);
  assert.equal(run.expire(),true);
  assert.equal(run.expire(),false);
  assert.deepEqual(run.stats,{score:33,clean:32,streak:0,high:31,errors:1,misses:1});
  assert.ok(run.next().fallSeconds>2);
  for(let i=0;i<2;i++)run.tap(run.next().answer,.7);
  assert.equal(run.next().target,timeout.target);
  for(let i=0;i<12;i++){run.next();run.expire();}
  assert.equal(run.next().fallSeconds,4.4);
});
