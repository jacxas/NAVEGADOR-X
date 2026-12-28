import { useEffect, useMemo, useRef, useState } from 'react';
import { Gamepad2, Pause, Play, RotateCcw, ShieldCheck, Trophy } from 'lucide-react';
import {
  GAME_CATALOG,
  parseGameStateMessage,
  validateGameManifest,
  type GameStatus,
} from '../games/game-center';
import { getGameHighScore, saveGameHighScore } from '../games/saveBroker';

const manifest = GAME_CATALOG[0];

const GAME_DOCUMENT = (nonce: string) => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:">
<style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#050914;color:#dff7ff;font-family:Inter,system-ui,sans-serif}
body{display:grid;place-items:center}canvas{display:block;width:100%;height:100%;max-height:540px;object-fit:contain;outline:none;touch-action:none}
</style>
</head>
<body>
<canvas id="game" width="960" height="540" tabindex="0" aria-label="NEXUS DEFENDER. Usa las flechas o A y D para moverte y espacio para disparar."></canvas>
<script>
(() => {
  'use strict';
  const NONCE = ${JSON.stringify(nonce)};
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const keys = new Set();
  let playerX = W / 2, bullets = [], enemies = [], score = 0, lives = 3;
  let paused = false, over = false, last = 0, spawn = 0, shot = 0, lastReport = 0;
  let status = 'ready';
  const stars = Array.from({length:90}, (_,i) => ({x:(i*137)%W,y:(i*71)%H,r:(i%3)+1}));
  function report(force=false) {
    const now = performance.now();
    if (!force && now-lastReport<120) return;
    lastReport=now;
    parent.postMessage({source:'nexus-defender',nonce:NONCE,type:'state',score,lives,status},'*');
  }
  function reset() {
    playerX=W/2; bullets=[]; enemies=[]; score=0; lives=3;
    paused=false; over=false; spawn=0; shot=0; status='playing'; report(true);
  }
  function command(action) {
    if(action==='pause' && !over) { paused=!paused; status=paused?'paused':'playing'; report(true); }
    if(action==='restart') reset();
  }
  window.addEventListener('message', event => {
    if(event.source!==parent || !event.data || event.data.nonce!==NONCE) return;
    if(event.data.type==='nx-launch'){report(true);return;}
    if(event.data.type==='nx-command') command(event.data.action);
  });
  window.addEventListener('keydown', event => {
    const key=event.key.toLowerCase();
    if(['arrowleft','arrowright',' ','a','d','p','r'].includes(key)) event.preventDefault();
    keys.add(key);
    if(key==='p') command('pause');
    if(key==='r' && over) command('restart');
  });
  canvas.addEventListener('pointermove', event => {
    const rect=canvas.getBoundingClientRect();
    if(rect.width>0) playerX=Math.max(28,Math.min(W-28,(event.clientX-rect.left)/rect.width*W));
  });
  canvas.addEventListener('pointerdown', event => {
    if(!paused&&!over){bullets.push({x:playerX,y:H-78});event.preventDefault();}
  });
  window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  function draw() {
    ctx.fillStyle='#050914'; ctx.fillRect(0,0,W,H);
    for(const s of stars){ctx.fillStyle='rgba(125,211,252,'+(0.25+s.r*0.12)+')';ctx.fillRect(s.x,s.y,s.r,s.r);}
    ctx.strokeStyle='rgba(34,211,238,.08)';ctx.lineWidth=1;
    for(let x=0;x<W;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    ctx.fillStyle='#22d3ee';ctx.shadowColor='#22d3ee';ctx.shadowBlur=18;
    ctx.beginPath();ctx.moveTo(playerX,H-74);ctx.lineTo(playerX-23,H-28);ctx.lineTo(playerX,H-38);ctx.lineTo(playerX+23,H-28);ctx.closePath();ctx.fill();ctx.shadowBlur=0;
    for(const b of bullets){ctx.fillStyle='#a5f3fc';ctx.fillRect(b.x-2,b.y-10,4,15);}
    for(const e of enemies){ctx.fillStyle='#fb7185';ctx.shadowColor='#fb7185';ctx.shadowBlur=12;ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#fecdd3';ctx.stroke();}
    ctx.fillStyle='#dff7ff';ctx.font='bold 18px system-ui';ctx.fillText('SCORE '+score,24,34);ctx.fillText('LIVES '+lives, W-120,34);
    if(paused||over||status==='ready'){
      ctx.fillStyle='rgba(2,6,23,.72)';ctx.fillRect(0,0,W,H);
      ctx.textAlign='center';ctx.fillStyle=over?'#fda4af':'#67e8f9';ctx.font='bold 42px system-ui';
      ctx.fillText(over?'NÚCLEO COMPROMETIDO':paused?'PAUSA':'NEXUS DEFENDER',W/2,H/2-14);
      ctx.fillStyle='#cbd5e1';ctx.font='18px system-ui';
      ctx.fillText(over?'Pulsa Reiniciar para volver a defender':paused?'Pulsa P o Reanudar':'Flechas/A-D para moverte · Espacio para disparar',W/2,H/2+28);
      ctx.textAlign='left';
    }
  }
  function update(dt) {
    if(paused||over||status==='ready') return;
    if(keys.has('arrowleft')||keys.has('a')) playerX=Math.max(28,playerX-420*dt);
    if(keys.has('arrowright')||keys.has('d')) playerX=Math.min(W-28,playerX+420*dt);
    shot-=dt;
    if(keys.has(' ')&&shot<=0){bullets.push({x:playerX,y:H-78});shot=.22;}
    for(const b of bullets)b.y-=590*dt;
    bullets=bullets.filter(b=>b.y>-20);
    spawn-=dt;
    if(spawn<=0){enemies.push({x:35+Math.random()*(W-70),y:-20,r:14+Math.random()*7,speed:78+Math.min(score*.16,180)});spawn=Math.max(.28,1.05-score*.0015);}
    for(const e of enemies)e.y+=e.speed*dt;
    for(let i=enemies.length-1;i>=0;i--){
      const e=enemies[i];
      const hit=bullets.findIndex(b=>Math.hypot(b.x-e.x,b.y-e.y)<e.r+7);
      if(hit>=0){bullets.splice(hit,1);enemies.splice(i,1);score+=10;continue;}
      if(e.y>H-42){enemies.splice(i,1);lives=Math.max(0,lives-1);if(!lives){over=true;status='game-over';report(true);}}
    }
  }
  function frame(now) {
    const dt=Math.min((now-last)/1000||0,.04);last=now;
    update(dt);draw();report();requestAnimationFrame(frame);
  }
  canvas.focus();reset();requestAnimationFrame(frame);
  parent.postMessage({source:'nexus-defender',nonce:NONCE,type:'state',score,lives,status},'*');
})();
</script>
</body></html>`;

export function GameCenter() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const nonce = useMemo(() => {
    try { return globalThis.crypto?.randomUUID?.() || `launch-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
    catch { return `launch-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
  }, []);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [status, setStatus] = useState<GameStatus>('ready');
  const [highScore, setHighScore] = useState(0);
  const srcDoc = useMemo(() => GAME_DOCUMENT(nonce), [nonce]);

  useEffect(() => {
    let active = true;
    void getGameHighScore(manifest.id).then((savedScore) => { if (active) setHighScore((current) => Math.max(current, savedScore)); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!validateGameManifest(manifest)) return;
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow || event.origin !== 'null') return;
      const message = parseGameStateMessage(event.data, nonce);
      if (!message) return;
      setScore(message.score);
      setLives(message.lives);
      setStatus(message.status);
      setHighScore((current) => {
        const next = Math.max(current, message.score);
        if (next > current) void saveGameHighScore(next, manifest.id, manifest.version);
        return next;
      });
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [nonce]);

  const sendCommand = (action: 'pause' | 'restart') => {
    frameRef.current?.contentWindow?.postMessage({ type: 'nx-command', action, nonce }, '*');
    frameRef.current?.focus();
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-4 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-3 text-cyan-300"><Gamepad2 size={24} /></div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.28em] text-cyan-300">NAVEGADOR X · ARCADE</p>
            <h1 className="text-2xl font-black tracking-wide text-white md:text-3xl">Game Center</h1>
            <p className="mt-1 text-xs text-slate-400">Juegos locales, aislados y disponibles sin conexión.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-emerald-400/20 bg-emerald-400/5 px-3 py-2 text-xs text-emerald-300">
          <ShieldCheck size={15} /> Juego integrado · sin red ni permisos del sistema
        </div>
      </header>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="overflow-hidden rounded-2xl border border-cyan-400/20 bg-[#050914] shadow-2xl shadow-cyan-950/30">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
            <div><h2 className="text-sm font-bold tracking-widest text-cyan-100">{manifest.title}</h2><p className="mt-1 text-[10px] text-slate-500">Versión {manifest.version} · {manifest.genre}</p></div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => sendCommand('pause')} disabled={status==='ready'||status==='game-over'} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200 hover:bg-white/5 disabled:opacity-40">{status==='paused'?<Play size={14}/>:<Pause size={14}/>} {status==='paused'?'Reanudar':'Pausar'}</button>
              <button type="button" onClick={() => sendCommand('restart')} className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-300"><RotateCcw size={14}/> Reiniciar</button>
            </div>
          </div>
          <iframe
            ref={frameRef}
            title="NEXUS DEFENDER — juego arcade aislado"
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            srcDoc={srcDoc}
            onLoad={() => frameRef.current?.contentWindow?.postMessage({ type: 'nx-launch', nonce }, '*')}
            className="block aspect-video w-full border-0"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3 text-[10px] text-slate-400">
            <span>Controles: ← → / A-D o mouse/táctil para moverte · Espacio o clic/tap para disparar · P para pausar</span>
            <span className="uppercase tracking-widest text-cyan-300">{status==='game-over'?'Partida finalizada':status==='paused'?'En pausa':'Arcade offline'}</span>
          </div>
        </div>

        <aside className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <div className="rounded-2xl border border-white/10 bg-white/[.03] p-4"><p className="text-[10px] uppercase tracking-widest text-slate-500">Puntuación</p><p className="mt-2 font-mono text-3xl font-bold text-cyan-200">{score}</p></div>
          <div className="rounded-2xl border border-white/10 bg-white/[.03] p-4"><p className="text-[10px] uppercase tracking-widest text-slate-500">Vidas</p><p className="mt-2 font-mono text-3xl font-bold text-rose-300">{lives}</p></div>
          <div className="col-span-2 rounded-2xl border border-amber-300/20 bg-amber-300/[.04] p-4 lg:col-span-1"><div className="flex items-center gap-2 text-amber-200"><Trophy size={15}/><p className="text-[10px] uppercase tracking-widest">Récord local</p></div><p className="mt-2 font-mono text-3xl font-bold text-white">{highScore}</p><p className="mt-1 text-[10px] text-slate-500">Guardado en este navegador</p></div>
        </aside>
      </section>
      <p className="text-center text-[10px] leading-relaxed text-slate-500">El juego se ejecuta en un iframe con sandbox y origen opaco. No recibe Node, acceso al DOM principal ni acceso directo al almacenamiento; la puntuación se guarda mediante un broker limitado del host.</p>
    </main>
  );
}
