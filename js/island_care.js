// Small paid care for an existing place; this never constructs a new facility.
(function (root, factory) {
  const api = factory(typeof module === 'object' && module.exports ? require('./island_discovery.js') : root.IslandDiscovery);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.IslandCare = api;
})(typeof globalThis === 'object' ? globalThis : this, function (discovery) {
  'use strict';
  const job = { id: 'waterCarrier', caseId: 'water', cost: 300, spotId: 'tanada', title: '水番の運び架',
    image: 'images/konron/discovery/waterworks.webp',
    detail: '雨で縄が伸びると、甕を一つ降ろすんだ。留め具を一緒に直してくれるかい？' };
  function knows(p) { return !!discovery?.exportDiscoveries(p?.islandDiscovery).some(d => d.caseId === job.caseId); }
  function paid(p) { return knows(p) && p?.islandCare?.version === 1 && p.islandCare.waterCarrier?.cost === job.cost; }
  function capture(p) { return paid(p) ? { waterCarrier: { cost: job.cost } } : null; }
  function offer(p) {
    const coins = Number.isSafeInteger(p?.coins) ? p.coins : 0;
    return { ...job, known: knows(p), paid: paid(p), affordable: coins >= job.cost, coins, remaining: coins - job.cost };
  }
  function purchase(p) {
    const v = offer(p);
    if (!v.known) return { ok: false, error: 'まず、屋台へ届く飲み水の道を現地で確かめよう。' };
    if (v.paid) return { ok: false, error: '運び架の手入れは、すでに水番と終えている。' };
    if (!v.affordable) return { ok: false, error: '材料代300コインを残せるときに、また水番へ会いに来よう。' };
    return { ok: true, coins: v.remaining, care: { ...(p.islandCare || {}), version: 1, waterCarrier: { cost: job.cost } } };
  }
  // 初めの一杯は、市場の人と交わした記憶。開催の収支や支払い済みの手入れとは切り分ける。
  const stalls={
    steam:{name:"蒸し器の屋台",meal:"t_nikuman",topic:"せいろの湯気",
      reply:"ふたを持ち上げたら、あの水が真っ白い湯気になった。せいろの中は、ふかふかのおまんじゅうでいっぱいだ。",
      call:"あのときの甕だよ。ほら、せいろの湯気、今日は旗と同じ方になびいてるだろ？"},
    ice:{name:"かき氷の屋台",meal:"t_kakigori",topic:"透き通った氷",
      reply:"「昨日の水で出来た氷を見てごらん。今日の一杯も、明日にはこうなるよ」氷の向こうに、提灯が透けて見えた。",
      call:"今日の氷も、あの棚田の水で作ったんだよ。声が枯れるほど応援した子たちに、今から削ってやるのさ。"}
  };
  function firstCup(p){
    const id=p?.islandCare?.waterCarrier?.first;
    return paid(p)&&typeof id==="string"&&Object.hasOwn(stalls,id)?{id,...stalls[id]}:null;
  }
  function deliver(p,spot,id){
    if(spot!=="market"||!paid(p)||firstCup(p)||typeof id!=="string"||!Object.hasOwn(stalls,id))return null;
    const care=p.islandCare;
    return {...care,waterCarrier:{...care.waterCarrier,first:id}};
  }
  return { job, knows, paid, capture, offer, purchase, firstCup, deliver };
});
