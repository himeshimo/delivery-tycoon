// Himeyama/nambu-simulator f55cace app/loading.js, see engine16/README.md
const loading16=(()=>{
// 読み込み中の画面。重い準備を小さく区切り、合間に画面を描き直して、止まって見えないようにする。
const box = document.querySelector("#loading");

/** 画面が描き直されるまで待つ。裏のタブでは描き直しが来ないので、待たずに進む。 */
const painted = () => new Promise((resolve) => {
  if (document.hidden) return setTimeout(resolve);
  const spare = setTimeout(resolve, 30);
  requestAnimationFrame(() => { clearTimeout(spare); setTimeout(resolve); });
});

let shown = 0;
/** 進み具合 (0〜1) と、いましていることを表示する。 */
function show(ratio, label) {
  shown = Math.max(shown, ratio);
  box.style.setProperty("--done", shown);
  box.setAttribute("aria-valuenow", Math.round(shown * 100));
  box.querySelector("output").textContent = `${Math.round(shown * 100)}%`;
  if (label) box.querySelector("p").textContent = label;
}

/** 表示を更新してから、準備を1つ進める。 */
async function stage(ratio, label, work) {
  show(ratio, label);
  await painted();
  return work?.();
}

/** work が false を返すまで、少しずつ繰り返す。count は繰り返すおよその回数。1回の間は、画面を止めない長さに収める。 */
async function gradually(from, to, label, count, work) {
  for (let i = 0, more = true; more; ) {
    show(from + (to - from) * Math.min(1, i / count), label);
    await painted();
    for (const start = performance.now(); more && performance.now() - start < 50; i++) more = work();
  }
}

return {stage,gradually};
})();
