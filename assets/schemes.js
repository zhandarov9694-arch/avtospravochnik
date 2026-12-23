/* Схемы узлов: нарисованы сами, упрощённые, не в масштабе. Чужие рисунки сюда не копировать.
 * pts: номер точки → at — где стоит номер, to — куда ведут выноски. Номера совпадают с units[].points в data.js.
 * more: точки, которые есть не у всех машин; ищутся по названию и важнее pts, svg дорисовывается только вместе с точкой. */
window.SCHEMES = {
  "front-brake": {
    title: "Передний тормоз, вид со стороны двигателя", box: "0 0 360 400",
    pts: { 1: { at: [262, 32], to: [[272, 112]] }, 2: { at: [190, 366], to: [[229, 262]] }, 3: { at: [332, 84], to: [[303, 142]] },
      4: { at: [332, 300], to: [[314, 226]] }, 5: { at: [34, 48], to: [[136, 158]] } },
    more: [
      { re: /кол[её]с/i, at: [34, 352], to: [[119, 231]], svg: '<circle class="s-bolt" cx="119" cy="169" r="8"/><circle class="s-bolt" cx="181" cy="169" r="8"/><circle class="s-bolt" cx="181" cy="231" r="8"/><circle class="s-bolt" cx="119" cy="231" r="8"/>' }
    ],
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
  },
  "rear-drum": {
    title: "Задний тормоз, барабан снят, ступица показана кругом", box: "0 0 360 400",
    pts: { 1: { at: [306, 46], to: [[204, 116]] }, 2: { at: [54, 46], to: [[158, 132]] }, 3: { at: [28, 200], to: [[62, 200]] },
      4: { at: [180, 372], to: [[180, 298]] }, 5: { at: [332, 200], to: [[272, 222]] }, 6: { at: [180, 26], to: [[180, 78]] } },
    more: [
      { re: /кол[её]с(а|ные)/i, at: [34, 356], to: [[150, 238]], svg: '<circle class="s-bolt" cx="150" cy="178" r="8"/><circle class="s-bolt" cx="210" cy="178" r="8"/><circle class="s-bolt" cx="210" cy="238" r="8"/><circle class="s-bolt" cx="150" cy="238" r="8"/>' },
      { re: /^гайка барабана/i, at: [332, 120], to: [[186, 204]], svg: '<circle class="s-bolt" cx="180" cy="208" r="11"/>' },
      { re: /^винт барабана/i, at: [332, 120], to: [[186, 163]], svg: '<circle class="s-bolt" cx="180" cy="164" r="6"/>' },
      { re: /^(болты|направляющие штифты) барабана/i, at: [332, 120], to: [[186, 163]], svg: '<circle class="s-bolt" cx="180" cy="164" r="6"/><circle class="s-bolt" cx="180" cy="252" r="6"/>' }
    ],
    svg: '<circle class="s-block" cx="180" cy="200" r="144"/>' +
      '<path class="s-band" d="M151 92 A112 112 0 0 0 151 308"/><path class="s-band-in" d="M151 92 A112 112 0 0 0 151 308"/>' +
      '<path class="s-band" d="M209 92 A112 112 0 0 1 209 308"/><path class="s-band-in" d="M209 92 A112 112 0 0 1 209 308"/>' +
      '<rect class="s-body" x="152" y="76" width="56" height="26" rx="6"/><rect class="s-part" x="156" y="300" width="48" height="16" rx="3"/>' +
      '<path class="s-spring" d="M116 116 H140 l5 -6 l8 12 l8 -12 l8 12 l8 -12 l8 12 l8 -12 l8 12 l5 -6 H244"/>' +
      '<rect class="s-shoe" x="104" y="126" width="152" height="11" rx="3"/><rect class="s-part" x="146" y="122" width="18" height="19" rx="3"/>' +
      '<circle class="s-part" cx="180" cy="208" r="60"/><circle class="s-body" cx="180" cy="208" r="24"/>' +
      '<path class="s-spring" d="M124 290 H146 l5 -6 l8 12 l8 -12 l8 12 l8 -12 l8 12 l8 -12 l5 6 H236"/>' +
      '<path class="s-shoe" d="M262 142 L272 142 L276 268 L264 268 Z"/><circle class="s-bolt" cx="267" cy="150" r="5"/><circle class="s-bolt" cx="68" cy="200" r="9"/><circle class="s-bolt" cx="292" cy="200" r="9"/>'
  },
  "front-suspension": {
    title: "Передняя подвеска, вид спереди", box: "0 0 360 490",
    pts: { 1: { at: [300, 34], to: [[206, 46]] }, 2: { at: [56, 226], to: [[166, 268], [162, 300]] }, 3: { at: [330, 200], to: [[227, 268]] },
      4: { at: [332, 276], to: [[190, 334]] }, 5: { at: [100, 464], to: [[146, 424]] }, 6: { at: [214, 464], to: [[262, 430]] },
      7: { at: [332, 460], to: [[316, 404]] }, 8: { at: [28, 400], to: [[66, 362]] } },
    more: [
      { re: /кол[её]са|кол[её]сные/i, at: [28, 286], to: [[66, 316]], svg: '<rect class="s-bolt" x="64" y="312" width="20" height="10" rx="2"/><rect class="s-bolt" x="64" y="394" width="20" height="10" rx="2"/>' },
      { re: /^(гайки|болты) верхней опоры/i, at: [300, 34], to: [[244, 48]], svg: '<circle class="s-bolt" cx="160" cy="52" r="7"/><circle class="s-bolt" cx="240" cy="52" r="7"/>' },
      { re: /^гайка штока, под кузовом/i, at: [84, 116], to: [[193, 67]], svg: '<circle class="s-bolt" cx="200" cy="67" r="7"/>' },
      { re: /^гайка штока/i, at: [100, 26], to: [[193, 46]], svg: '' }
    ],
    svg: '<path class="s-block" d="M120 62 L150 44 H250 L280 62 V74 H120 Z"/><path class="s-block" d="M250 384 H350 V440 H290 Z"/>' +
      '<rect class="s-body" x="192" y="70" width="16" height="130"/><path class="s-spring s-coil" d="M168 86 L232 98 L168 112 L232 126 L168 140 L232 154 L168 168 L232 182 L168 194"/>' +
      '<rect class="s-part" x="160" y="74" width="80" height="10" rx="4"/><rect class="s-part" x="160" y="194" width="80" height="10" rx="4"/>' +
      '<path class="s-body" d="M186 204 H214 V262 L180 316 L154 306 Z"/>' +
      '<rect class="s-body" x="84" y="282" width="14" height="150" rx="3"/><rect class="s-body" x="70" y="342" width="110" height="32" rx="4"/><path class="s-spring" d="M180 358 H340"/>' +
      '<path class="s-part" d="M150 262 H178 L176 318 L196 326 V342 L172 346 L166 422 H132 L128 340 Z"/>' +
      '<path class="s-shoe" d="M134 416 H170 L300 392 L330 396 V412 L280 438 L250 440 L170 432 H134 Z"/>' +
      '<path class="s-spring" d="M190 334 L346 320"/><path class="s-spring" d="M218 228 L246 372"/>' +
      '<circle class="s-bolt" cx="218" cy="228" r="7"/><circle class="s-bolt" cx="246" cy="372" r="7"/><circle class="s-bolt" cx="188" cy="334" r="8"/>' +
      '<circle class="s-bolt" cx="200" cy="48" r="8"/><circle class="s-bolt" cx="166" cy="272" r="7"/><circle class="s-bolt" cx="160" cy="302" r="7"/>' +
      '<circle class="s-bolt" cx="150" cy="420" r="9"/><circle class="s-bolt" cx="264" cy="426" r="8"/><circle class="s-bolt" cx="314" cy="402" r="8"/><circle class="s-bolt" cx="68" cy="358" r="9"/>'
  },
  "clutch": {
    title: "Сцепление, детали раздвинуты: слева двигатель, справа коробка", box: "0 0 360 330",
    pts: { 1: { at: [178, 26], to: [[172, 84]] }, 2: { at: [130, 304], to: [[130, 236]] }, 3: { at: [82, 26], to: [[90, 74]] },
      4: { at: [222, 304], to: [[222, 186]] }, 5: { at: [298, 26], to: [[266, 62]] }, 6: { at: [298, 304], to: [[266, 268]] } },
    svg: '<path class="s-block" d="M6 50 H64 V280 H6 Z"/><path class="s-block" d="M256 48 L300 78 H354 V252 H300 L256 282 Z"/>' +
      '<path class="s-spring" d="M64 165 H82"/><rect class="s-part" x="82" y="62" width="18" height="206" rx="3"/><circle class="s-bolt" cx="91" cy="146" r="5"/><circle class="s-bolt" cx="91" cy="184" r="5"/>' +
      '<rect class="s-shoe" x="126" y="88" width="8" height="154" rx="2"/><rect class="s-body" x="120" y="146" width="20" height="38" rx="3"/>' +
      '<path class="s-body" d="M160 74 H172 L194 118 V212 L172 256 H160 Z"/><rect class="s-part" x="156" y="92" width="9" height="146"/><circle class="s-bolt" cx="168" cy="86" r="6"/><circle class="s-bolt" cx="168" cy="244" r="6"/>' +
      '<rect class="s-body" x="206" y="158" width="150" height="14"/><rect class="s-part" x="212" y="142" width="20" height="46" rx="4"/>' +
      '<rect class="s-bolt" x="248" y="58" width="20" height="10" rx="2"/><rect class="s-bolt" x="248" y="262" width="20" height="10" rx="2"/>'
  }
};

/* Та же подвеска, но стойка стабилизатора закреплена на рычаге: Granta, Priora, Largus, XRAY */
(function (S) {
  var b = S["front-suspension"], pts = {};
  Object.keys(b.pts).forEach(function (n) { pts[n] = b.pts[n]; });
  pts[3] = { at: [332, 300], to: [[227, 376]] }; pts[4] = { at: [332, 226], to: [[190, 334]] };
  S["front-suspension-arm"] = { title: "Передняя подвеска, вид спереди, стабилизатор на рычаге", box: b.box, pts: pts, more: b.more,
    svg: b.svg.replace('<path class="s-spring" d="M218 228 L246 372"/>', '<path class="s-spring" d="M220 376 V412"/>')
      .replace('<circle class="s-bolt" cx="218" cy="228" r="7"/><circle class="s-bolt" cx="246" cy="372" r="7"/>', '<circle class="s-bolt" cx="220" cy="376" r="7"/><circle class="s-bolt" cx="220" cy="412" r="7"/>') };
})(window.SCHEMES);
