import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { handle } from './lib/handler.mjs';

const files = {
  '/pieces/noble.webp':['pieces/noble.webp','image/webp'],
  '/theme.js':['theme.js','text/javascript; charset=utf-8'],
  '/club-access.css':['club-access.css','text/css; charset=utf-8'],
  '/western-table.js':['western-table.js','text/javascript; charset=utf-8'],
  '/development-table.js':['development-table.js','text/javascript; charset=utf-8'],
  '/developing.js':['developing.js','text/javascript; charset=utf-8'],
  '/room-design.css':['room-design.css','text/css; charset=utf-8'],
  '/waiting-room.js':['waiting-room.js','text/javascript; charset=utf-8'],
  '/new-tables.js':['new-tables.js','text/javascript; charset=utf-8'],
  '/new-tables.css':['new-tables.css','text/css; charset=utf-8'],
  '/othello.webp':['othello.webp','image/webp'],
  '/playing-surfaces.js':['playing-surfaces.js','text/javascript; charset=utf-8'],
  '/playing-surfaces.css':['playing-surfaces.css','text/css; charset=utf-8'],
  '/club-practice.js':['club-practice.js','text/javascript; charset=utf-8'],
  '/practice-bots.js':['practice-bots.js','text/javascript; charset=utf-8'],
  '/club-art.js':['club-art.js','text/javascript; charset=utf-8'],
  '/club-tables.css':['club-tables.css','text/css; charset=utf-8'],
  '/vabanque.webp':['vabanque.webp','image/webp'],
  '/coup.webp':['coup.webp','image/webp'],
  '/avalon.webp':['avalon.webp','image/webp'],

  '/table.css':['table.css','text/css; charset=utf-8'],
  '/practice.js':['practice.js','text/javascript; charset=utf-8'],
  '/kraken-rules.js':['kraken-rules.js','text/javascript; charset=utf-8'],
  '/kraken-table.js':['kraken-table.js','text/javascript; charset=utf-8'],
  '/kraken-crew.webp':['kraken-crew.webp','image/webp'],
  '/kraken-shadow.webp':['kraken-shadow.webp','image/webp'],
  '/kraken-attack.webp':['kraken-attack.webp','image/webp'],
  '/kraken-victory.webp':['kraken-victory.webp','image/webp'],

  '/panel.js':['panel.js','text/javascript; charset=utf-8'],
  '/card-signal.webp': ['card-signal.webp', 'image/webp'],
  '/card-empty.webp': ['card-empty.webp', 'image/webp'],
  '/card-noise.webp': ['card-noise.webp', 'image/webp'],
  '/club-sans.woff2': ['club-sans.woff2', 'font/woff2'],
  '/SUIT-LICENSE.txt': ['SUIT-LICENSE.txt', 'text/plain; charset=utf-8'],
  '/strategy.js': ['strategy.js', 'text/javascript; charset=utf-8'],
  '/splendor.webp': ['splendor.webp','image/webp'],
  '/dalmuti.webp': ['dalmuti.webp','image/webp'],
  '/werewolf.webp': ['werewolf.webp','image/webp'],
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/kraken.webp': ['kraken.webp', 'image/webp'],
  '/auction.webp': ['auction.webp', 'image/webp'],
  '/dice.webp': ['dice.webp', 'image/webp'],
};
for(const [family,count,start] of [['coup',5,0],['avalon',6,0],['wolf',5,0],['rank',13,1],['bid',3,0],['gem',6,0],['market',5,0],['casino',6,1]]){
  for(let index=start;index<start+count;index++){
    const path='pieces/'+family+'-'+index+'.webp';
    files['/'+path]=[path,'image/webp'];
  }
}
for(let i=0;i<20;i++)files['/bang-person-'+i+'.webp']=['bang-person-'+i+'.webp','image/webp'];
for(let i=0;i<5;i++)files['/west-'+i+'.webp']=['west-'+i+'.webp','image/webp'];
for(const g of ['stones','fifteen','quoridor','saboteur','connect4','halli','bang','yacht','hanoi','lights','nothanks','code777','davinci'])files['/'+g+'.webp']=[g+'.webp','image/webp'];
for(const module of ['duels','puzzles','deduction','party','quoridor','saboteur','connect4','random','table-utils','casino','avalon','coup','classic','strategy','othello']){
  files['/rules/'+module+'.js']=['rules/'+module+'.js','text/javascript; charset=utf-8'];
}
const port = Number(process.env.PORT || 3000);
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/room') {
    const options = { method: req.method, headers: req.headers };
    if (req.method === 'POST') Object.assign(options, { body: Readable.toWeb(req), duplex: 'half' });
    const request=new Request(url,options);
    const response=await handle(request,true);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    return res.end(Buffer.from(await response.arrayBuffer()));
  }
  const file = files[url.pathname];
  if (!file) { res.writeHead(404); return res.end(); }
  try {
    const body = await readFile(new URL('./public/' + file[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': file[1] }).end(body);
  } catch {
    res.writeHead(500).end();
  }
}).listen(port, '0.0.0.0', () => console.log('http://localhost:' + port));
