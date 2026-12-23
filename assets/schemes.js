/* Схемы узлов: нарисованы сами, упрощённые, не в масштабе. Чужие рисунки сюда не копировать.
 * pts: номер точки → at — где стоит номер, to — куда ведут выноски. Номера совпадают с units[].points в data.js. */
window.SCHEMES = {
  "front-brake": {
    title: "Передний тормоз, вид со стороны двигателя", box: "0 0 360 400",
    pts: { 1: { at: [262, 32], to: [[272, 112]] }, 2: { at: [190, 366], to: [[229, 262]] }, 3: { at: [332, 84], to: [[303, 142]] },
      4: { at: [332, 300], to: [[314, 226]] }, 5: { at: [34, 48], to: [[136, 158]] } },
    svg: '<circle class="s-body" cx="150" cy="200" r="124"/><circle class="s-line" cx="150" cy="200" r="76"/><circle class="s-part" cx="150" cy="200" r="58"/>' +
      '<circle class="s-body" cx="150" cy="200" r="24"/><circle class="s-bolt" cx="140" cy="162" r="6"/>' +
      '<path class="s-part" d="M216 118 H284 V148 H246 V252 H284 V282 H216 Z"/>' +
      '<rect class="s-body" x="240" y="140" width="70" height="120" rx="12"/><circle class="s-line" cx="272" cy="200" r="27"/><circle class="s-line" cx="272" cy="200" r="19"/>' +
      '<rect class="s-body" x="260" y="108" width="24" height="34" rx="4"/><rect class="s-body" x="260" y="258" width="24" height="34" rx="4"/>' +
      '<circle class="s-bolt" cx="272" cy="120" r="8"/><circle class="s-bolt" cx="272" cy="280" r="8"/>' +
      '<circle class="s-bolt" cx="229" cy="138" r="8"/><circle class="s-bolt" cx="229" cy="262" r="8"/>' +
      '<path class="s-hose" d="M308 220 C346 220 344 180 344 140"/><circle class="s-bolt" cx="310" cy="220" r="7"/><rect class="s-bolt" x="297" y="136" width="10" height="16" rx="2"/>'
  },
  "timing-chain": {
    title: "Цепь ГРМ, вид спереди, передняя крышка снята", box: "0 0 360 520",
    pts: { 1: { at: [185, 26], to: [[140, 64], [230, 64]] }, 2: { at: [185, 494], to: [[185, 446]] }, 3: { at: [332, 270], to: [[256, 270]] },
      4: { at: [28, 220], to: [[88, 190]] }, 5: { at: [28, 360], to: [[66, 352]] }, 6: { at: [332, 110], to: [[238, 110]] }, 7: { at: [332, 420], to: [[192, 420]] } },
    svg: '<path class="s-block" d="M58 52 H306 V214 H290 V380 L262 464 H108 L58 400 Z"/><path class="s-line" d="M58 214 H306"/>' +
      '<circle class="s-part" cx="140" cy="110" r="38"/><circle class="s-part" cx="230" cy="110" r="38"/><circle class="s-part" cx="185" cy="420" r="18"/>' +
      '<path class="s-chain" d="M140 66 H230 A44 44 0 0 1 273 119 L207.5 425 A23 23 0 0 1 162.5 425 L97 119 A44 44 0 0 1 140 66 Z"/>' +
      '<path class="s-chain-in" d="M140 66 H230 A44 44 0 0 1 273 119 L207.5 425 A23 23 0 0 1 162.5 425 L97 119 A44 44 0 0 1 140 66 Z"/>' +
      '<path class="s-shoe" d="M92 166 Q124 290 142 392 L130 396 Q88 310 76 172 Z"/><circle class="s-bolt" cx="88" cy="184" r="6"/>' +
      '<path class="s-shoe" d="M269 170 L281 173 L238 380 L226 377 Z"/><circle class="s-bolt" cx="266" cy="214" r="5"/><circle class="s-bolt" cx="240" cy="338" r="5"/>' +
      '<rect class="s-body" x="64" y="328" width="32" height="48" rx="4"/><rect class="s-part" x="96" y="345" width="14" height="14"/><circle class="s-bolt" cx="74" cy="338" r="5"/><circle class="s-bolt" cx="74" cy="366" r="5"/>' +
      '<circle class="s-bolt" cx="140" cy="110" r="10"/><circle class="s-bolt" cx="230" cy="110" r="10"/><circle class="s-bolt" cx="185" cy="420" r="8"/>' +
      '<rect class="s-mark" x="131" y="59" width="18" height="14" rx="4"/><rect class="s-mark" x="221" y="59" width="18" height="14" rx="4"/><rect class="s-mark" x="176" y="441" width="18" height="14" rx="4"/>' +
      '<circle class="s-mark" cx="140" cy="82" r="4"/><circle class="s-mark" cx="230" cy="82" r="4"/><circle class="s-mark" cx="185" cy="433" r="4"/>'
  }
};
