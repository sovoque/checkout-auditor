import { createServer } from 'node:http';
import { once } from 'node:events';

const product = engraving => ({currency:'EUR',totalMinor:4900,items:{'CUSTOM-01':{quantity:1,options:{engraving}}}});
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Workshop / Test checkout</title>
<style>body{font:16px system-ui;max-width:680px;margin:64px auto;padding:24px;color:#202020;background:#f7f6f2}small{letter-spacing:.1em}h1{font-size:36px;font-weight:500}label,input,button{display:block;margin:16px 0}input,button{padding:10px;font:inherit}button{background:#242424;color:white;border:0}pre{white-space:pre-wrap;background:white;padding:16px}</style>
<small>WORKSHOP / LOCAL TEST FIXTURE</small><h1>Engraved brass tag</h1><p>€49.00 · Made to order</p>
<form><label for="engraving">Engraving</label><input id="engraving" required maxlength="24"><button>Place test order</button></form>
<p id="status" role="status">No payment is collected.</p><pre id="receipt"></pre>
<script>
document.querySelector('form').addEventListener('submit',async e=>{
e.preventDefault();
const response=await fetch('/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({engraving:document.querySelector('#engraving').value})});
const {id}=await response.json();
document.querySelector('#receipt').textContent=JSON.stringify(await (await fetch('/order/'+id)).json(),null,2);
document.querySelector('#status').textContent='Order stored';
});
</script></html>`;

export async function startShop({dropOption = false, dropRequestOption = false} = {}) {
  const orders = new Map();
  const server = createServer(async (req,res)=>{
    const json = (code,data)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data));};
    try {
      if(req.method==='GET' && req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(dropRequestOption ? html.replace("JSON.stringify({engraving:document.querySelector('#engraving').value})", "JSON.stringify({engraving:'DEFAULT'})") : html);}
      if(req.method==='POST' && req.url==='/order'){
        let body='';
        for await(const chunk of req){body+=chunk;if(body.length>4096)return json(413,{error:'too large'});}
        const {engraving}=JSON.parse(body);
        if(typeof engraving!=='string'||!engraving.length||engraving.length>24)return json(400,{error:'invalid engraving'});
        const order=product(engraving);
        if(dropOption)delete order.items['CUSTOM-01'].options.engraving;
        const id=String(orders.size+1);
        orders.set(id,order);return json(201,{id});
      }
      if(req.method==='GET' && req.url?.startsWith('/order/')){
        const order=orders.get(req.url.slice(7));return order?json(200,order):json(404,{error:'not found'});
      }
      json(404,{error:'not found'});
    } catch {json(400,{error:'bad request'});}
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  return {url:'http://127.0.0.1:'+server.address().port,close:()=>new Promise(resolve=>server.close(resolve))};
}
