const hex = bytes => Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2,"0")).join("");
const token = () => hex(crypto.getRandomValues(new Uint8Array(12)));
const reply = (data,status=200) => Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const fail = (status,error) => reply({error},status);
const valid = p => Array.isArray(p)&&p.length===5&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<100000)
  &&Number.isInteger(p[4])&&p[4]>=-2&&p[4]<seats.length;
const limits = new Map();
function allowed(request,kind) {
  const key=(request.headers.get("CF-Connecting-IP")||"local")+kind, now=Date.now();
  if(limits.size>8000)for(const [k,v] of limits)if(v.until<now)limits.delete(k);
  let b=limits.get(key);
  if(!b||b.until<now)limits.set(key,b={n:0,until:now+60000});
  return ++b.n<=(kind==="move"?2500:kind==="save"?30:100);
}
async function cloud(db,op,q){
  if(typeof q.auth!=="string"||!/^([a-f0-9]{64})$/.test(q.auth))return fail(400,"Ogiltig nyckel.");
  const id=hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(q.auth)));
  if(op==="load"){
    const row=await db.prepare("SELECT rev, packet FROM saves WHERE id=?").bind(id).first();
    return row?reply(row):fail(404,"Ingen sparning med den koden.");
  }
  if(!Number.isSafeInteger(q.rev)||q.rev<0||typeof q.packet!=="string"||q.packet.length>399000||
      q.packet.length<40||!/^[A-Za-z0-9+/=]+$/.test(q.packet))return fail(400,"Ogiltigt sparpaket.");
  const stmt=q.rev===0?db.prepare("INSERT OR IGNORE INTO saves(id,rev,packet) VALUES(?,1,?)").bind(id,q.packet)
    :db.prepare("UPDATE saves SET rev=rev+1,packet=? WHERE id=? AND rev=?").bind(q.packet,id,q.rev);
  const result=await stmt.run();
  return result.meta.changes===1?reply({rev:q.rev+1}):fail(409,"Det finns en nyare sparning. Hämta den innan du skriver över något.");
}
export default {
  async fetch(req,env){
    const u=new URL(req.url),op=u.pathname.slice(5);
    if(!u.pathname.startsWith("/api/"))return env.ASSETS.fetch(req);
    const origin=req.headers.get("Origin");
    if(origin&&origin!==u.origin)return fail(403,"Okänd speladress.");
    try{
      const live=op.match(/^live\/([a-f0-9]{24})$/);
      if(live&&req.headers.get("Upgrade")?.toLowerCase()==="websocket"){
        if(origin!==u.origin||!allowed(req,"connect"))return fail(403,"Anslut via spelet.");
        return env.ROOMS.get(env.ROOMS.idFromName(live[1])).fetch(req);
      }
      if(req.method!=="POST"||!["room","load","save"].includes(op)||req.headers.get("content-type")!=="application/json")return fail(400,"Ogiltigt anrop.");
      const max=op==="save"?400000:2048;
      if(Number(req.headers.get("content-length"))>max)return fail(413,"För stor fil.");
      const reader=req.body?.getReader(),decoder=new TextDecoder();
      if(!reader)return fail(400,"Tomt anrop.");
      let count=0,s="";
      for(;;){
        const {value,done}=await reader.read();if(done)break;
        if((count+=value.byteLength)>max){await reader.cancel();return fail(413,"För stor fil.");}
        s+=decoder.decode(value,{stream:true});
      }
      const q=JSON.parse(s+decoder.decode());
      if(!q||typeof q!=="object"||Array.isArray(q))return fail(400,"Ogiltigt anrop.");
      if(!allowed(req,op==="room"&&q.op==="move"?"move":op))return fail(429,"Försök igen om en minut.");
      if(op!=="room")return await cloud(env.DB,op,q);
      if(!["create","join","leave","move","board","exit"].includes(q.op)||!["leave","board","exit"].includes(q.op)&&!valid(q.p))return fail(400,"Ogiltig förflyttning.");
      if(q.op==="create")q.code=token();
      if(typeof q.code!=="string"||!(/^[a-f0-9]{24}$/).test(q.code))return fail(404,"Ogiltig rumskod.");
      return await env.ROOMS.get(env.ROOMS.idFromName(q.code)).fetch("https://room/internal",{method:"POST",body:JSON.stringify(q)});
    }catch(e){return e instanceof SyntaxError?fail(400,"Ogiltigt meddelande."):fail(503,"Servern kunde inte svara. Försök igen.");}
  }
};
// Seat counts exclude the driver. Index order matches the stable garage catalogue.
const seats = [3,1,3,1,3,3,1,3,3,1,3,1,1,3,1,1,0,1,3,1,0,3,0,3,1,3,1,0,3,3,3,3,3,1,3,0,1,3,0,3,3,3,1,1,0];
export class GameRoom {
  constructor(state){
    this.state=state;
    this.players=new Map();this.at=0;this.seq=Date.now();
    for(const ws of state.getWebSockets()){
      const data=ws.deserializeAttachment();
      if(data){
        this.seq=Math.max(this.seq,data.seq||0);
        if(!data.slot)data.slot=[1,2,3,4].find(n=>![...this.players.values()].some(p=>p.slot===n));
        this.players.set(data.sid,{...data,ws});this.at=Math.max(this.at,data.t);}
    }
  }
  find(id){return [...this.players.values()].find(v=>v.id===id);}
  snapshot(v){
    const driver=this.find(v.ride);
    return {id:v.id,slot:v.slot,p:driver?.p||v.p,ride:v.ride,seat:v.seat};
  }
  payload(v){
    const others=[...this.players.values()].filter(o=>o!==v).map(o=>this.snapshot(o));
    return {seq:this.seq,others,me:this.snapshot(v)};
  }
  unseat(v){
    const d=this.find(v.ride);
    if(d&&d.p[4]>=0)v.p=[...d.p.slice(0,4),-1];
    v.ride=null;v.seat=0;v.vehicle=-1;
  }
  reconcile(){
    for(const v of this.players.values())if(v.ride){
      const d=this.find(v.ride);
      if(!d||d.ride||d.p[4]!==v.vehicle)this.unseat(v);
      else v.p=[...d.p.slice(0,4),-1];
    }
  }
  push(){
    this.seq=Math.max(this.seq+1,Date.now());
    this.reconcile();
    for(const v of this.players.values())if(v.ws){
      try{
        const {ws,...session}=v;
        ws.serializeAttachment({...session,seq:this.seq});
        ws.send(JSON.stringify(this.payload(v)));
      }catch{v.ws=null;}
    }
  }
  expire(now){
    for(const [sid,v] of this.players)if(now-v.t>18000){
      this.players.delete(sid);v.ws?.close(1000,"Tid ute");
    }
    this.reconcile();
  }
  async fetch(req){
    const now=Date.now();
    this.expire(now);
    if(req.headers.get("Upgrade")?.toLowerCase()==="websocket"){
      if(!this.players.size||this.state.getWebSockets().length>=10)return fail(404,"Rummet är stängt.");
      const [client,server]=Object.values(new WebSocketPair());
      this.state.acceptWebSocket(server);
      return new Response(null,{status:101,webSocket:client});
    }
    const {op,code,p,sid,driver}=await req.json();
    if(op!=="create"&&now-this.at>180000)return fail(404,"Rummet finns inte längre.");
    let v=this.players.get(sid);
    if(op==="leave"){
      if(v){this.players.delete(sid);v.ws?.close(1000,"Lämnat");this.push();}
      return reply({});
    }
    if(op==="create"||op==="join"){
      if(this.players.size>=4)return fail(409,"Rummet är fullt.");
      const slot=[1,2,3,4].find(n=>![...this.players.values()].some(p=>p.slot===n));
      v={sid:token(),id:token().slice(0,10),slot,p,seat:0,ride:null,vehicle:-1};
      this.players.set(v.sid,v);
    }else if(!v)return fail(410,"Anslut till rummet igen.");
    if(op==="board"){
      const d=this.find(driver);
      if(!d||d===v||d.ride||v.ride||!seats[d.p[4]])return fail(409,"Det finns ingen passagerarplats här.");
      if([...this.players.values()].some(o=>o.ride===v.id))return fail(409,"Släpp av dina passagerare först.");
      const seat=[1,2,3].find(i=>i<=seats[d.p[4]]&&![...this.players.values()].some(o=>o.ride===d.id&&o.seat===i));
      if(!seat)return fail(409,"Fordonet är fullt.");
      v.ride=d.id;v.seat=seat;v.vehicle=d.p[4];
    }else if(op==="exit")this.unseat(v);
    else if(!v.ride)v.p=p;
    this.at=v.t=now;this.push();
    return reply({code,sid:v.sid,...this.payload(v),socket:true});
  }
  webSocketMessage(ws,raw){
    try{
      if(typeof raw!=="string"||raw.length>512)throw Error();
      const {sid,p}=JSON.parse(raw),now=Date.now();
      this.expire(now);
      const v=this.players.get(sid),prior=ws.deserializeAttachment();
      if(!v||!valid(p)||(prior&&prior.sid!==sid))throw Error();
      if(v.ws===ws&&now-v.t<60)return;
      if(v.ws&&v.ws!==ws)v.ws.close(1000,"Ny anslutning");
      this.at=v.t=now;v.ws=ws;if(!v.ride)v.p=p;
      this.push();
    }catch{ws.close(1008,"Anslut igen");}
  }
  webSocketClose(ws){for(const v of this.players.values())if(v.ws===ws)v.ws=null;}
  webSocketError(ws){this.webSocketClose(ws);}
}
