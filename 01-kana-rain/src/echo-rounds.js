/* Listening practice is local to one run. No reading evidence or unlocks. */
(function(root){
  'use strict';

  // Pair IDs distinguish spellings that a spoken prompt cannot, e.g. じ/ぢ.
  // Include alternative readings so お/を never appear together either.
  function sameSound(a,b){
    return a.romaji===b.romaji||a.alt.includes(b.romaji)||b.alt.includes(a.romaji)||
      a.alt.some(v=>b.alt.includes(v));
  }
  function create(pool,random=Math.random){
    const scripts=new Map();
    for(const k of pool){
      if(!scripts.has(k.script))scripts.set(k.script,[]);
      scripts.get(k.script).push(k);
    }
    if(!pool.length)throw new RangeError('Echo Rain needs a kana pool.');
    for(const items of scripts.values()){
      const distinct=[];
      for(const k of items){
        if(!distinct.some(other=>sameSound(k,other)))distinct.push(k);
        if(distinct.length===3)break;
      }
      if(distinct.length<3)throw new RangeError('Echo Rain needs three distinct sounds per script.');
    }

    const pick=items=>items[Math.floor(random()*items.length)];
    const stats={score:0,streak:0,high:0,clean:0,errors:0,misses:0};
    const reviews=[],wrong=new Set();
    let deck=[],previous=null,wave=null,number=0,pace=0;

    function draw(){
      // After a mistake leave two intervening prompts, including in the vowel set.
      if(reviews.length&&reviews[0].due<=number)return reviews.shift().target;
      const fresh=k=>(!previous||!sameSound(previous,k))&&!reviews.some(r=>sameSound(r.target,k));
      if(!deck.length)deck=pool.slice();
      const options=deck.filter(fresh);
      // Keep any temporarily blocked cards for the next draw.
      if(!options.length)return pick(pool.filter(fresh));
      const k=pick(options);
      deck.splice(deck.indexOf(k),1);
      return k;
    }
    function next(){
      if(wave)return wave;
      number++;
      const target=draw();
      previous=target;
      wrong.clear();
      const foils=scripts.get(target.script).filter(k=>!sameSound(target,k));
      const similar=foils.filter(k=>target.confusables.includes(k.id));
      const first=pick(similar.length&&random()<.4+.5*pace?similar:foils);
      const second=pick(foils.filter(k=>!sameSound(first,k)));
      const choices=random()<.5?[first,second]:[second,first];
      const answer=Math.floor(random()*3);
      choices.splice(answer,0,target);
      // A fast, unaided catch shortens the next descent. Never speed up mid-wave.
      wave={target,choices,answer,fallSeconds:2+2.4*(1-pace)};
      return wave;
    }
    function review(){
      stats.streak=0;
      if(!wrong.size)reviews.push({target:wave.target,due:number+3});
    }
    function tap(index,progress){
      if(!wave||!Number.isInteger(index)||index<0||index>2||wrong.has(index))return 'ignored';
      if(index!==wave.answer){
        review();
        wrong.add(index);
        stats.errors++;
        return 'wrong';
      }
      stats.score++;
      // Repeating the audio is free. Only a wrong choice breaks a clean catch.
      if(!wrong.size){
        stats.clean++;
        stats.streak++;
        stats.high=Math.max(stats.high,stats.streak);
        if(progress<.65)pace=Math.min(1,pace+.065);
      }else stats.streak=0;
      wave=null;
      return 'hit';
    }
    function expire(){
      if(!wave)return false;
      review();
      stats.misses++;
      pace=Math.max(0,pace-.18);
      wave=null;
      return true;
    }
    return {next,tap,expire,get stats(){return {...stats};}};
  }

  const api=Object.freeze({create});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.KanaEchoRounds=api;
})(typeof window!=='undefined'?window:globalThis);
