const $ = id => document.getElementById(id);
const bridges = ['BTC','ETH','BNB','USDT','USDC'];
let market = null;
function fmt(n){ if(!Number.isFinite(n)) return '—'; return n>=1000?n.toLocaleString('en-US',{maximumFractionDigits:2}):n>=1?n.toFixed(6):n.toPrecision(6); }
function find(symbol){ return market[symbol]; }
function scanRows(){
  const quote=$('quote').value, threshold=Math.max(0,Number($('minDiff').value)||0), capital=Math.max(0,Number($('capital').value)||0);
  const out=[]; let checked=0;
  for(const symbol of Object.keys(market)){
    if(!symbol.endsWith(quote)) continue;
    const coin=symbol.slice(0,-quote.length); if(!coin || bridges.includes(coin)) continue;
    const direct=find(coin+quote); if(!direct) continue;
    checked++;
    const directMid=(direct.bid+direct.ask)/2;
    for(const bridge of bridges){
      if(bridge===coin || bridge===quote) continue;
      const cb=find(coin+bridge), bq=find(bridge+quote), qc=find(quote+bridge), bc=find(bridge+coin);
      let implied=null, route='';
      // Implied mid-price from coin/bridge and bridge/quote markets.
      if(cb && bq){ implied=((cb.bid+cb.ask)/2)*((bq.bid+bq.ask)/2); route=bridge; }
      else if(qc && bc){ implied=((bc.bid+bc.ask)/2)/((qc.bid+qc.ask)/2); route=bridge; }
      if(!(implied>0)) continue;
      const diff=(implied/directMid-1)*100;
      if(Math.abs(diff)<threshold) continue;
      out.push({coin,direct:directMid,implied,bridge:route,diff,est:capital*Math.abs(diff)/100});
    }
  }
  out.sort((a,b)=>Math.abs(b.diff)-Math.abs(a.diff));
  $('checked').textContent=checked.toLocaleString();
  $('found').textContent=out.length.toLocaleString();
  $('best').textContent=out.length?Math.abs(out[0].diff).toFixed(3)+'%':'—';
  $('updated').textContent=new Date().toLocaleTimeString();
  $('rows').innerHTML=out.slice(0,250).map(r=>`<tr><td class="coin">${r.coin}</td><td>${fmt(r.direct)}</td><td>${fmt(r.implied)}</td><td>${r.bridge}</td><td class="${r.diff>=0?'positive':'negative'}">${r.diff>=0?'+':''}${r.diff.toFixed(4)}%</td><td>${fmt(r.est)} ${quote}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">No differences above your threshold. Try a lower threshold.</td></tr>';
  $('message').textContent=`Showing ${Math.min(out.length,250)} results · absolute difference ranking`;
}
async function run(){
  $('scan').disabled=true; $('message').textContent='Loading Binance public market data…';
  try{
    const r=await fetch('/api/markets'); const data=await r.json();
    if(!r.ok) throw new Error(data.error||'Could not load market data');
    market=data.symbols; scanRows();
  }catch(e){$('message').textContent=e.message;$('rows').innerHTML=`<tr><td colspan="6" class="empty">${e.message}</td></tr>`;}
  finally{$('scan').disabled=false;}
}
$('scan').addEventListener('click',run);
$('minDiff').addEventListener('change',()=>market&&scanRows());
$('capital').addEventListener('change',()=>market&&scanRows());
$('quote').addEventListener('change',()=>market&&scanRows());
