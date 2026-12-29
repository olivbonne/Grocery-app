/* Market List — which photo (the household's list, 27 December 2026: "when pressing photo, show camera on top, photo (for photo library) below, and
   file below (make it same order when pressing receipt)"). One small sheet for a photo of a list and a photo of a receipt: Camera, Photo library, File.
   No imports: the app passes in its words, drawings and its door to the phone (pickFile, js/platform.js). It lives in <body>, like the fan round
   the +, so a change from another phone redraws the page under it.

   What an iPhone does with each (read in WebKit's own source, WKFileUploadPanel.mm, not tried on one):
   - Camera: an input with `capture` opens the camera at once.
   - Photo library: a page cannot open it directly. Any input that takes pictures shows the iPhone's own small menu first (Photo Library, Take Photo,
     Choose File, in that order, which a page can't change).
   - File: an input that takes no picture type opens Files at once. application/octet-stream is "any data", so pictures can still be picked there, and
     so can everything else: what isn't a picture is turned away here, in words. */

const PIC = /\.(jpe?g|png|webp|heic|heif|gif|avif|bmp|tiff?)$/i;
/* a picture by its type, or by its name where the phone gives no type */
export function isPicture(f){ const ty = String((f && f.type) || ""); return /^image\//i.test(ty) || ((!ty || ty === "application/octet-stream") && PIC.test(String((f && f.name) || ""))); }
let box = null, back = null;
export function photoAskOpen(){ return !!box; }
export function closePhotoAsk(){ if(!box) return; box.remove(); box = null; document.removeEventListener("keydown", onKey, true);
  if(back && back.isConnected) try{ back.focus({ preventScroll:true }); }catch(e){} back = null; }
function onKey(e){ if(!box) return;
  if(e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); closePhotoAsk(); return; }
  if(e.key !== "Tab") return;   // the page behind stays out of reach
  const b = [...box.querySelectorAll("button")], i = b.indexOf(document.activeElement); e.preventDefault();
  b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); }
/* o: { t, title, sub (a line under it), icons:{camera,library,file}, pick (pickFile), iphone (true on an iPhone or iPad), got(file), wrong(), many } — many: several may be chosen, and got is handed a list; the camera takes one — the choice opens inside
   the tap: a phone opens its camera or files only for one */
export function askPhoto(o){ if(box) return;
  const ways = [["camera", "Camera", { accept:"image/*", capture:"environment" }], ["library", "Photo library", { accept:"image/*" }], ["file", "File", { accept:o.iphone ? "application/octet-stream" : "image/*" }]];
  const d = document.createElement("div"); d.className = "sheet-bg photoask"; d.id = "photoAsk";
  d.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="phTitle"><div class="disp phtitle" id="phTitle">${o.t(o.title)}${o.sub ? `<small>${o.t(o.sub)}</small>` : ""}</div>
    <div class="sprows">${ways.map(([k, l]) => `<button class="sprow1 phway" data-ph="${k}">${o.icons[k]}<span>${o.t(l)}</span></button>`).join("")}</div>
    <button class="optaction" id="phClose">${o.t("Cancel")}</button></div>`;
  back = document.activeElement; document.body.appendChild(d); box = d; document.addEventListener("keydown", onKey, true);
  d.addEventListener("click", e => { if(e.target === d) closePhotoAsk(); }); d.querySelector("#phClose").onclick = closePhotoAsk;
  d.addEventListener("touchmove", e => e.preventDefault(), { passive:false });
  d.querySelectorAll("[data-ph]").forEach(b => { b.onclick = () => { const w = ways.find(x => x[0] === b.dataset.ph); back = null; closePhotoAsk();
    o.pick(o.many && w[0] !== "camera" ? Object.assign({ multiple:true }, w[2]) : w[2]).then(f => { const fs = [].concat(f || []), ok = fs.filter(isPicture); if(!fs.length) return; if(ok.length) o.got(o.many ? ok : ok[0]); else o.wrong(); }); }; });
  d.querySelector("[data-ph]").focus({ preventScroll:true }); }
