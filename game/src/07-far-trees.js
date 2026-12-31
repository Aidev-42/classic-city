/* ================= Trees at the horizon: one picture each =================
   Every kind of tree is drawn once into a small picture. Far away, a single card with that picture takes the place of the whole
   tree: two triangles and not some hundred. The card gets the same light, the same wind and the same colours of the week. */
const CARD = { w: 7.2, h: 9.2, y: -0.4 },
  cardG = new T.PlaneGeometry(CARD.w, CARD.h).translate(0, CARD.h / 2 + CARD.y, 0);
cardG.setAttribute('normal', new T.Float32BufferAttribute([0, 0.8, 0.6, 0, 0.8, 0.6, 0, 0.8, 0.6, 0, 0.8, 0.6], 3));
cardG.setAttribute('color', new T.Float32BufferAttribute(new Array(12).fill(1), 3));
/* the target is there at once, its picture comes later: the leaves have to be loaded first */
function treeCard(w) {
  if (w.card) return w.card;
  const N = touch ? 128 : 256,
    t = new T.WebGLRenderTarget(N, N, {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      magFilter: T.LinearFilter,
    });
  return (w.card = { t, m: leafMat(t.texture), ok: false });
}
const cardS = new T.Scene(),
  cardC = new T.OrthographicCamera(-CARD.w / 2, CARD.w / 2, CARD.h + CARD.y, CARD.y, 0.1, 30),
  cardL = new T.MeshBasicMaterial({ map: leafT, alphaTest: 0.36, side: T.DoubleSide, vertexColors: true, fog: false }),
  cardW = new T.MeshBasicMaterial({ color: new T.Color(0.2, 0.15, 0.11), vertexColors: true, fog: false });
cardC.position.z = 15;
cardL.onBeforeCompile = s => {
  s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', DYEF + '\n#include <color_fragment>');
};
function drawCard(w) {
  const c = w.card,
    a = new T.Color();
  if (!c || c.ok || !leafT.image) return !!c?.ok;
  const was = ren.getRenderTarget(),
    k = ren.getClearColor(new T.Color()).clone(),
    al = ren.getClearAlpha(),
    sh = ren.shadowMap.needsUpdate,
    l = new T.Mesh(w.leaf, cardL),
    b = new T.Mesh(w.wood, cardW),
    v = w.leaf.attributes.color.array;
  // the empty part has the colour of the leaves, or every card would get a dark edge
  a.setRGB(v[0] * 0.12, v[1] * 0.14, v[2] * 0.06);
  cardS.add(l, b);
  ren.setClearColor(a, 0);
  ren.setRenderTarget(c.t);
  ren.clear();
  ren.render(cardS, cardC);
  ren.setRenderTarget(was);
  ren.setClearColor(k, al);
  ren.shadowMap.needsUpdate = sh;
  cardS.remove(l, b);
  return (c.ok = true);
}
/* from which distance on: a light copy, then a card. Low changes early, Ultra late */
const lodQ = () => U.uQ.value + (more > 1 ? 1 : 0),
  lodAt = () => [26, 34, 46, 62][lodQ()] ?? 46,
  cardAt = () => [46, 66, 92, 128][lodQ()] ?? 92,
  /* small things around the houses: grass, flowers and bushes */
  bitsAt = () => [26, 48, 84, 130][lodQ()] ?? 84;
