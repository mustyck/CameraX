/* Açılışta yeni sürüm var mı bakar (yalnızca Android uygulamasında) */
(async()=>{
 const C=window.Capacitor;if(!C?.isNativePlatform?.())return;
 let rel;try{rel=await(await fetch('https://api.github.com/repos/'+window.APP_REPO+'/releases/latest',{cache:'no-store'})).json()}catch(e){return}
 const n=parseInt(String(rel.tag_name||'').replace(/^v/,''),10),apk=(rel.assets||[]).find(a=>a.name.endsWith('.apk'));
 if(!apk||!(n>window.APP_BUILD))return;
 const el=(t,s,txt)=>{const e=document.createElement(t);e.style.cssText=s;if(txt)e.textContent=txt;return e};
 const back=el('div','position:fixed;inset:0;z-index:2147483647;background:#000b;display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,sans-serif');
 const box=el('div','background:#fff;color:#111;border-radius:16px;padding:20px;width:100%;max-width:320px;text-align:center');
 const msg=el('p','margin:0 0 16px;font-size:15px;line-height:1.5','Yeni özellikler hazır. Uygulamayı güncellemek ister misin?');
 const btn='font:600 15px system-ui,sans-serif;border:0;border-radius:24px;padding:12px 20px;margin:4px;';
 const later=el('button',btn+'background:#e5e7eb;color:#111','Sonra'),go=el('button',btn+'background:#2563eb;color:#fff','Güncelle');
 later.onclick=()=>back.remove();
 go.onclick=async()=>{
  const U=C.Plugins.Updater;go.disabled=true;msg.textContent='İndiriliyor…';
  const h=await U.addListener('progress',p=>msg.textContent='İndiriliyor… %'+p.percent);
  try{await U.install({url:apk.browser_download_url});msg.textContent='Açılan ekranda "Güncelle" ya da "Yükle"ye dokun.'}
  catch(e){msg.textContent=/izin/.test(e.message)?'"Bu kaynaktan yüklemeye izin ver" seçeneğini aç, geri dön ve tekrar Güncelle\'ye dokun.':'İndirilemedi. İnternetini kontrol edip tekrar dene.'}
  h.remove();go.disabled=false;
 };
 box.append(el('h3','margin:0 0 8px;font-size:18px','Güncelleme var'),msg,later,go);back.append(box);document.body.append(back);
})();
