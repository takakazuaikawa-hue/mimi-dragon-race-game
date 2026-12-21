// 前夜の崑崙島。手伝いはどの順でもよく、観客を増やす条件を競走の条件にしない。
(function(root){
  'use strict';
  const chapters={atlas:'聖龍レースの準備',tavern:'夜市の上映会',supper:'屋台に戻った客',tide:'ふたりの寄り道',scrap:'読みの手帖'};
  const circuit=['town','dispatch','contact','desk','studio','trialDesk','issue','loom','vow'];
  function gifts(s,m){
    return {pen:!!(m.notes.length||m.walk.race),projector:!!s.screening,
      lens:!!m.walk.name,mic:!!(s.aired&&s.shots?.length===3)};
  }
  // いつもの席。客は推しのどちらかが映る回なら残る。
  // 最初に見えた並びだけで決め打ちできないよう、客の並びと竜を毎回入れ替える。
  const scenes=['fugaku','phenix','yomi','glaze','raiou','souten'];
  function schedule(seed,encore=false){
    if(!Number.isSafeInteger(seed)||seed<0||seed>4294967295)throw Error('上映会の案内を開き直してください。');
    let k=seed;
    function mix(arr){
      for(let i=arr.length-1;i>0;i--){
        k=(Math.imul(1664525,k)+1013904223)>>>0;
        const j=k%(i+1);[arr[i],arr[j]]=[arr[j],arr[i]];
      }
      return arr;
    }
    const ids=mix(scenes.slice());
    const seats=mix([[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]].map(([a,b])=>[ids[a],ids[b]]));
    const lineup=mix(ids.slice());
    if(!encore)return {seats,lineup};
    // 2回目。各席に来られる上映回を持たせる。船と仕事の前後で交代する。
    // 6席の輪で隣り合う2席が一つのフィルムを共有する。
    // ①だけの席と③だけの席を隣り合わせ、そこだけは共有不能にする。
    const start=(seed>>>4)%6;
    const reverse=!!(seed&8);
    const slots=[1,3,2,6,4,4];
    if(seed&1)slots[2]=3;
    if(seed&2)slots[3]=2;
    if(seed&4)slots[4]=6;
    const times=seats.map(([id])=>{
      const mask=slots[(ids.indexOf(id)+6-start)%6];
      return reverse?((mask&1)<<2)|(mask&2)|((mask&4)>>2):mask;
    });
    return {seats,lineup,times};
  }
  function screening(seed,program,encore=false){
    if(!Array.isArray(program)||new Set(program.filter(id=>id!==null)).size!==program.filter(id=>id!==null).length||program.length>3||
      program.some(id=>!(encore&&id===null)&&!scenes.includes(id)))throw Error('上映する竜を三頭まで選んでください。');
    const {seats,times}=schedule(seed,encore);
    const invited=seats.map((pair,i)=>program.some((id,j)=>pair.includes(id)&&(!times||!!(times[i]&(1<<j)))));
    return {invited,full:invited.every(Boolean),count:invited.filter(Boolean).length};
  }
  function motor(s){
    const ticket=s?.nightDrive;
    if(!ticket||!Array.isArray(s.screening))return false;
    try{return screening(ticket.seed,ticket.reels,true).full;}
    catch(_){return false;}
  }
  // 取材先を替えても、写真と見つけた練習法はそのまま引き出しにしまう。
  const draftKeys=['clips','source','aim','boardRound','callout','live','focus','lessons','ticket','student','answer','topic','byline','edition','campNotes','camp','club','team','redo','attachment','otherLens','watch','chase'];
  function draft(s){
    return Object.fromEntries(draftKeys.map(k=>[k,s[k]??null]));
  }
  // 旧版の合図は全体で一つ。取材先や応援相手が替わる前にその時の分を各写真に結び付ける。
  function settleSignal(clips,from){
    if(!Array.isArray(clips)||clips.every(c=>Object.hasOwn(c,'signalFrom')))return clips;
    return clips.map(c=>Object.hasOwn(c,'signalFrom')?c:{...c,signalFrom:from||null});
  }
  function visit(s,site){
    if(!['flag','pier','stall'].includes(site))throw Error('催しを選んでください。');
    const albums={...s.albums};
    if(s.town){
      const here=draft(s);
      if(s.boardHelper)here.clips=settleSignal(here.clips,s.boardHelper);
      albums[s.town]=here;
    }
    const old=albums[site];
    delete albums[site];
    const patch={...draft({}),site,town:site,mate:root.ShinganPress.teams[site].mate,clips:[],cameras:2,albums,...old};
    if(s.boardHelper)patch.clips=settleSignal(patch.clips,null);
    const next=patch.redo?'dispatch':patch.camp?'studio':patch.lessons?'trialDesk':patch.ticket?'studio':patch.clips?.length?'contact':'dispatch';
    return {next,patch};
  }
  function approach(s,to,patch){
    if(!s.atlas&&s.reportStep)return patch;
    const extra={atlas:1,journal:1,...patch};
    if(circuit.includes(to))extra.paperStage=to;
    if(Object.hasOwn(patch,'boardHelper')&&patch.boardHelper!==s.boardHelper&&s.clips?.length&&!Object.hasOwn(patch,'clips')){
      extra.clips=settleSignal(s.clips,s.boardHelper);
    }
    return extra;
  }
  function node(s,m){
    const ready=m.scouted.length>=8,progress=s.paperStage;
    if(!ready)return 'stable';
    return progress||s.welcome?'arena':'stable';
  }
  // 一枚の開催予定表から現在地と各工程の入口を読む。別の進行フラグは立てない。
  function program(s,m,opened){
    const count=m.scouted.length,crew=count===8;
    const resume=circuit.includes(s.paperStage)?s.paperStage:'town';
    const stage=!crew?'coast':!s.welcome?'welcome':!s.paperStage&&opened<3?'works':resume;
    const at=stage==='welcome'||stage==='coast'?0:stage==='works'?1:stage==='vow'?3:2;
    return {stage,at,count,crew};
  }
  // 新しい取材では、撮影順と実際の区間を別に持つ。
  function round(c,i){return Number.isInteger(c?.round)?c.round:i;}
  function free(s){
    const seen=(s.clips||[]).map(round);
    return [0,1,2].filter(i=>!seen.includes(i));
  }
  // 竜舎で選んだ一頭を追う。撮影済みなら届いた手紙、空きがあれば
  // その子を追える区間へ。三枠埋まっている場合は元の写真を残して撮り直す。
  function follow(s,id){
    const J=root.ShinganJournal,P=root.ShinganPress;
    if(!s.atlas||!s.journal||!id)return null;
    const options=[];
    for(const site of new Set([s.town,'flag','pier','stall'])){
      const mate=J.invitation(site,id);
      if(!mate)continue;
      const {patch}=visit(s,site);
      const base={site,mate,student:id};
      const present=J.photoTeams({...s,...patch})[id];
      if(present){
        options.push({...base,priority:0,next:'desk',patch});continue;
      }
      const practice=P.rehearsal(site);
      for(const [i,cam] of practice.rounds.entries()){
        if(!P.field(practice,cam.from).some(d=>d.id===id&&d.pos>1))continue;
        const old=patch.clips.find((d,k)=>round(d,k)===i);
        if(old&&!old.stamp)continue;
        const cost=old?3:patch.clips.length?1:0;
        options.push({...base,priority:1+cost,next:'dispatch',replace:old?.id,
          patch:{...patch,aim:id,boardRound:i,redo:old?.stamp||null,attachment:null,otherLens:null,live:false}});
      }
    }
    return options.sort((a,b)=>a.priority-b.priority)[0]||null;
  }
  // 他の催しで自分が試した旗だけを持ってこられる。相棒・応援・結果は持ち込まない。
  // 読者の写真と組が揃う記録だけから、その時の走りを組み直す。
  function awayPractice(s,id){
    if(!s.atlas||!s.journal||!id||!s.town)return null;
    const J=root.ShinganJournal;
    for(const town of Object.keys(s.albums||{}).reverse()){
      const old=s.albums[town];
      if(town===s.town||!['flag','pier','stall'].includes(town)||!old?.clips?.length)continue;
      try{
        const place={...s,...old,town,site:town};
        const pages=J.pages(place);
        const notes=J.notebook(town,[old.camp,...(old.campNotes||[])],J.offer(place,pages),J.photoTeams(place,pages));
        const seen=notes.find(row=>row.id===id&&row.lessons.length===2);
        if(!seen)continue;
        const plan=J.rehearse(town,id,seen.lessons,seen.club,seen.team);
        return {town,lessons:seen.lessons.slice(),plan};
      }catch(_){ /* 古い号で再生できない試走は見送る */ }
    }
    return null;
  }
  root.ShinganAtlas={chapters,follow,awayPractice,screening,schedule,motor,approach,circuit,gifts,visit,node,program,round,free};
})(window);
