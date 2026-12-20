// 島の予想屋。第五話「十一人の夜」からの三日間だけの興行。
// 通常レース・所持金には接続しない。保存するのは興行番号と配った記事だけ。
// 種に対する走りと目撃は先に決まり、取材・配信・予想は票、物販、再来場にだけ作用する。
(function(root,factory){
  if(typeof module==='object' && module.exports)module.exports=factory(require('./shingan_economy_lab.js'));
  else root.ShinganIsland=factory(root.ShinganEconomyLab);
})(typeof globalThis==='object'?globalThis:this,function(lab){
  'use strict';
  const sites=['flag','stall','pier'];
  const place={flag:'旗の坂',stall:'朝市',pier:'桟橋'};
  const names={rubel:'ルベル',gando:'ガンド',seram:'セラム',miruka:'ミルカ',rosso:'ロッソ',baran:'バラン',momu:'モム',raika:'ライカ'};
  const fields=[
    ['霧の曲がり角','霧の中から、短い内回りへ。',['miruka','rosso','gando']],
    ['雷雲の直線','追い風を受けて、一気に飛ばせる。',['baran','raika','rubel']],
    ['海風の谷','横風の次に長い下りが来る。',['seram','momu','rosso']],
    ['朝靄の海峡','前へ出てしまえば、霧の中も直線だ。',['gando','miruka','raika']],
    ['港の急降下','ゲートのすぐ先から急な下りへ。',['momu','rubel','seram']],
    ['夕日の大回り','大きく旋回したあとは追い風だ。',['baran','rosso','seram']]
  ];
  const events={
    flag:['応援旗の配布','坂で予想会か中継を開いて当てると、旗を見た仲間も次の約束に加わる。さらに3人。'],
    stall:['朝市の大売り出し','マクラが朝市の屋台で上映すると、食事の利益が倍。ミミが行くと屋台は出せない。'],
    pier:['臨時便の到着','マクラが桟橋から中継すると、新たに10人が集まる。ほかの場所からだと4人。']
  };
  const initial=24, target=20, cost=24;
  const sum=a=>a.reduce((x,y)=>x+y,0);
  const each=fn=>Object.fromEntries(sites.map((x,i)=>[x,fn(x,i)]));
  const total=a=>sum(Object.values(a));
  const money=x=>Math.round(x*100)/100;
  function random(seed){
    let x=seed>>>0;
    return n=>{
      x=(x+0x6d2b79f5)>>>0;
      let y=Math.imul(x^(x>>>15),1|x);
      y^=y+Math.imul(y^(y>>>7),61|y);
      return Math.floor(((y^(y>>>14))>>>0)/4294967296*n);
    };
  }
  function shuffle(a,r){
    a=a.slice();
    for(let i=a.length-1;i>0;i--){
      const j=r(i+1);
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  // 取材前の出走表。下見で三か所ともよく飛んだ子が一頭、残る三頭に見せ場が一つずつ。
  // 下見の出来と本番は別。好調でも外れ得る。全情報はこの関数の外へ出さない。
  function draw(seed,day){
    const r=random(seed^Math.imul(day+1,0x517cc1b7));
    const [course,weather,fits]=shuffle(fields,random(seed^0x22cdf))[day];
    const ids=Object.keys(names),other=shuffle(ids.filter(id=>!fits.includes(id)),r);
    const oracle=other.pop(),list=shuffle([...shuffle(fits,r).slice(0,2),...other.slice(0,2)],r);
    const [hot,...rest]=shuffle(list,r),sights=each((at,i)=>shuffle([hot,rest[i]],r));
    const hype=shuffle([5,3,2,1],r);
    const runners=list.map((id,i)=>({id,fit:fits.includes(id),support:hype[i]+Number(fits.includes(id))}));
    const bag=runners.flatMap(d=>Array((d.id===hot?6:1)*(d.fit?2:1)).fill(d.id));
    const second=bag[r(bag.length)];
    const agenda=shuffle(sites,random(seed^0x563ae));
    const event=agenda[day],visits=each(at=>(at===event?5:1)+r(3));
    return {course,weather,oracle,runners,second,sights,event,visits,tomorrow:agenda[day+1]||null};
  }
  function start(seed,links={}){
    if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('開催番号を確認してください。');
    return {version:1,seed,links:each(k=>typeof links[k]==='string'?links[k].slice(0,72):''),turns:[],at:null,call:null};
  }
  function validate(f,at,call){
    if(!sites.includes(at))throw Error('ミミが予想会を開く場所を選んでください。');
    if(call!==null && (!sites.includes(call)||call===at||!f.links[call]||f.used))
      throw Error('別の場所にいる知り合いに、一度だけ取材を頼めます。');
  }
  function ledger(game){
    if(game.version!==1||!Array.isArray(game.turns)||game.turns.length>3)throw Error('三日間の営業記録を確認してください。');
    if(game.turns.length===3&&(game.at!==null||game.call!==null))throw Error('三日目はすでに終了しています。');
    for(const turn of game.turns)if(!turn||!turn.at||typeof turn!=='object')throw Error('配った号外を確認してください。');
    const book=start(game.seed,game.links);
    let fans={flag:5,stall:3,pier:3},cash=initial,used=false;
    const receipts=[];
    for(let i=0;i<=game.turns.length;i++){
      const base={cash,fans,used,links:book.links,day:i+1,receipts};
      if(i===3){
        const success=cash>=cost&&total(fans)>=target;
        return {...base,done:true,success};
      }
      const {sights,second,...field}=draw(game.seed,i);
      const {at,call}=game.turns[i]||game;
      if(at!==null||call!==null)validate(base,at,call);
      const seen=[];
      for(const k of [at,call])if(k)seen.push({at:k,ids:sights[k]});
      const live=each(k=>fans[k]+field.visits[k]);
      const view={...base,...field,live,seen,at,call,done:false};
      if(!game.turns[i])return view;
      const result=settle(view,game.turns[i],second);
      receipts.push(result);
      fans=result.fans;cash=result.cash;used=used||!!call;
    }
  }
  // 1 単位＝千コイン。一人の財布は竜券8、食事2まで。同じ客を複数の会場に数えない。
  function quote(v,plan){
    const {at,event,runners,oracle}=v,{mode,to,pick}=plan;
    if(v.done||!at||!sites.includes(to)||at===to||!['live','shop'].includes(mode)||
      !runners.some(d=>d.id===pick))throw Error('取材先と別の会場、予想する一頭を選んでください。');
    const relay=mode==='live',bonus=to===event;
    const reach=each(k=>k===at?v.live[k]:k===to? v.live[k]+(relay?(bonus&&k==='pier'?10:4):0):0);
    const people=each(k=>reach[k]||v.live[k]);
    const audience=total(people);
    const followers=each(k=>Math.round(reach[k]*(k===at?.21:relay?.59:.06)));
    const tickets=total(reach)*8,win=(audience-total(reach))*8;
    const directed=total(followers)*8;
    const god=Math.floor((tickets-directed)*(event==='flag'?.19:event==='stall'?.32:.44));
    const loose=tickets-god-directed,weights=sum(runners.map(d=>d.support));
    const stake={[oracle]:god};
    let seen=0;
    for(const d of runners){
      stake[d.id]=Math.floor(loose*(seen+d.support)/weights)-Math.floor(loose*seen/weights)+(d.id===pick?directed:0);
      seen+=d.support;
    }
    const meals=relay?0:Math.min(14,reach[to]+Math.floor(reach[at]/3));
    const food=meals*(to==='stall'&&bonus?2:1);
    const fee=cost+(relay?27:20);
    return {mode,to,pick,at,reach,people,audience,followers,stake,tickets,win,food,meals,fee};
  }
  // 先に全員の購入が済み、最後に本人が千コイン一枚を買う。
  // 同じ竜でも単勝と複勝は別。自分の一票を含めて各候補を仮精算する。
  // 予言した一着は先に公表済み。本人の買い目を見せるのは締切後。
  function bestTicket(q,oracle,second,winStake={[oracle]:q.win*3/4,others:q.win/4}){
    const choices=[['win',oracle],['place',oracle],['place',second]].map(([kind,id])=>{
      const target=kind==='win'?winStake:q.stake;
      const pool=lab.settlePool({...target,[id]:target[id]+1},kind==='win'?[oracle]:[oracle,second]);
      const paid=Math.round(pool.payouts[id]*1000/(target[id]+1));
      return {kind,id,paid,pool};
    });
    const best=choices.reduce((a,b)=>b.paid>a.paid?b:a);
    const winPool=best.kind==='win'?best.pool:lab.settlePool(winStake,[oracle]);
    const pool=best.kind==='place'?best.pool:lab.settlePool(q.stake,[oracle,second]);
    const options=choices.map(({kind,id,paid})=>({kind,id,paid}));
    return {winPool,pool,bet:options[choices.indexOf(best)],options};
  }
  // 帳簿の写しで追随を試す。全票からほぼ同比率を取り、彼女の元の買い目へ移す。
  // 表示するのは締切後のみ。金額も屋台の注文も元のまま。彼女は最後にもう一度選び直せる。
  function follow(q,pct){
    if(!Number.isInteger(pct)||pct<0||pct>100)throw Error('載せる割合は0〜100で選んでください。');
    const {oracle,second,bet}=q;
    let before=0,after=0;
    function keep(n){
      before+=n;
      const next=Math.round(before*(100-pct)/100);
      const left=next-after;
      after=next;
      return left;
    }
    const winStake={[oracle]:keep(q.win*3/4),others:keep(q.win/4)};
    const stake=Object.fromEntries(Object.entries(q.stake).map(([k,n])=>[k,keep(n)]));
    const box=bet.kind==='win'?winStake:stake;
    box[bet.id]+=before-after;
    const c=bestTicket({stake},oracle,second,winStake);
    const net=money(c.pool.houseNet+c.winPool.houseNet+q.food-q.fee);
    return {...c,net,portion:before-after,tickets:before,imitated:box[bet.id]};
  }

  function settle(v,plan,second){
    const q=quote(v,plan),{at,to,pick,mode}=q;
    const hit=pick===second,{winPool,pool,bet,options}=bestTicket(q,v.oracle,second);
    const net=money(pool.houseNet+winPool.houseNet+q.food-q.fee);
    // 的中時に実際に戻った倍率。外れた時の参考値は使わない。
    const odds=pool.odds[pick]||0;
    // 1.00 倍に丸められる小さな利益と、元返しを区別する。
    const units=q.stake[pick]+Number(bet.kind==='place'&&bet.id===pick);
    const refund=hit&&pool.payouts[pick]===units;
    const fans=each(k=>{
      const visited=k===at,away=k!==at&&k!==to;
      if(away)return Math.floor(v.live[k]*.3);
      const market=k===to&&mode==='shop';
      const returning=market?.73:visited?.72:.58;
      const cheer=hit?Math.min(1.2,Math.max(0,odds-1))*(visited?1.7:market?.2:1.7):-.26;
      const extra=hit&&k==='flag'&&v.event==='flag'&&!market?3:0;
      return Math.max(0,Math.round(q.reach[k]*returning+q.followers[k]*cheer+(k===to&&!market?2:0))+extra);
    });
    return {...q,course:v.course,hit,second,oracle:v.oracle,pool,winPool,bet,options,odds,refund,net,fans,prior:v.fans,visits:v.visits,event:v.event,cash:money(v.cash+net),day:v.day};
  }
  // 締切前に見せるのは、同じ票で二着候補を全頭入れ替えた場合の見積もりだけ。
  function outlook(v,plan){
    const examples=v.runners.map(r=>settle(v,plan,r.id));
    const yes=examples.find(d=>d.hit),no=examples.filter(d=>!d.hit);
    return {odds:yes.odds,refund:yes.refund,stake:yes.stake,followers:total(yes.followers),meals:yes.meals,food:yes.food,
      audience:yes.audience,fee:yes.fee,hit:{cash:yes.cash,fans:total(yes.fans)},
      miss:{cash:Math.min(...no.map(d=>d.cash)),fans:total(no[0].fans)}};
  }
  function send(game,plan){
    const {at,call}=game;
    const next={...game,at:null,call:null,turns:[...game.turns,{at,call,pick:plan.pick,to:plan.to,mode:plan.mode}]};
    ledger(next);
    return next;
  }
  return {names,sites,place,events,initial,cost,target,total,start,ledger,send,quote,outlook,follow};
});
