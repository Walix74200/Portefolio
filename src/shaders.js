export const VERT_TERRAIN = /* glsl */`
uniform float uExa;
varying vec2 vUv; varying vec3 vPos; varying vec3 vMonde;
void main() {
  vUv = uv; vPos = position;
  vMonde = vec3(position.x, position.y * uExa, position.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(vMonde, 1.);
}`;

// Une affiche lithographiée : trois tons francs par matière, sans dégradé.
export const FRAG_TERRAIN = /* glsl */`
uniform sampler2D tPente, tOmbre, tBruit;
uniform vec3 uSoleil, uParcelle; uniform vec4 uOnde; uniform vec2 uDemi, uCap;
uniform float uExa, uVoile, uNiveau, uTemps, uDetail, uLumieres;
uniform vec3 neige, neigeM, neigeO, roche, rocheO, foret, foretO, pre, preO, lac, lacR, brume, trait;
varying vec2 vUv; varying vec3 vPos; varying vec3 vMonde;

float seuil(float v, float s) { float w = fwidth(v) * .75 + mix(.004, .0007, uDetail); return smoothstep(s - w, s + w, v); }
float courbe(float h, float epais) { float w = max(fwidth(h), 1e-6); return 1. - smoothstep(epais - .6, epais + .6, abs(h) / w); }

void main() {
  vec2 q = vPos.xz - uParcelle.xy;
  if (uParcelle.z > 0. && max(abs(q.x * uCap.y - q.y * uCap.x), abs(q.x * uCap.x + q.y * uCap.y)) < uParcelle.z) discard;
  float alpha = 1.;
  if (uDemi.x > 0.) {
    vec2 b = uDemi - abs(vPos.xz);
    alpha = smoothstep(0., 9., b.x) * smoothstep(0., 7., b.y);
    if (alpha < .01) discard;
  }
  vec4 t = texture2D(tPente, vUv);
  vec2 s = t.rg * 2. - 1.; vec2 g = s * abs(s) * 4.;
  vec4 br = texture2D(tBruit, vPos.xz * .045);
  vec4 bf = texture2D(tBruit, vPos.xz * .42 + .37);
  if (uDetail > 0.) {
    vec4 bd = texture2D(tBruit, vPos.xz * 1.9);
    vec4 be = texture2D(tBruit, vPos.xz * 1.9 + vec2(.013, 0.));
    vec4 bg = texture2D(tBruit, vPos.xz * 1.9 + vec2(0., .013));
    g += vec2(be.b - bd.b, bg.b - bd.b) * (.28 + .5 * smoothstep(.5, 1.1, length(g)));
  }
  float pente = length(g), h = vPos.y;
  vec3 n = normalize(vec3(-g.x * uExa, 1., -g.y * uExa));
  float ombre = texture2D(tOmbre, vUv).r;
  // 1 = un sol plat éclairé.
  float r = dot(n, uSoleil) / max(uSoleil.y, .16) + (bf.g - .5) * .16;
  float clair = seuil(r, .82) * step(.5, ombre), moyen = seuil(r, .3) * smoothstep(.2, .5, ombre);
  float creux = t.a - .5;

  float hn = h + (br.r - .5) * .55 + (bf.b - .5) * .16;
  float enneige = seuil(hn, .74);
  float rocheux = seuil(pente + (bf.r - .5) * .42 + creux * .5, mix(1.02, 1.3, uDetail)) * seuil(hn, .8);
  float boise = seuil(br.g * .55 + bf.g * .45 + creux * -.35 + smoothstep(.12, .5, pente) * .24, .6)
    * (1. - seuil(hn, 1.72)) * seuil(h + (bf.a - .5) * .1, .47) * (1. - seuil(pente, 1.25));

  vec3 A = mix(pre, neige, enneige), M = mix(mix(pre, preO, .45), neigeM, enneige), O = mix(preO, neigeO, enneige);
  A = mix(A, roche, rocheux); M = mix(M, mix(roche, rocheO, .5), rocheux); O = mix(O, rocheO, rocheux);
  float dist = length(cameraPosition - vMonde);
  // De près, la forêt est faite de vrais arbres : le sol redevient blanc.
  float f = boise * (1. - rocheux * .8) * mix(1., .75 * smoothstep(.7, 2.6, dist), uDetail);
  A = mix(A, foret, f); M = mix(M, mix(foret, foretO, .5), f); O = mix(O, foretO, f);
  vec3 c = mix(mix(O, M, moyen), A, clair);
  c *= 1. + creux * .22;

  if (t.b > .003) {
    float l = seuil(t.b, .5);
    vec2 vers = normalize(vPos.xz - cameraPosition.xz);
    float face = max(0., dot(vers, normalize(uSoleil.xz)));
    float v = texture2D(tBruit, vec2(vPos.x * .035 + uTemps * .0016, vPos.z * .33 - uTemps * .004)).g;
    float w = texture2D(tBruit, vec2(vPos.x * .11 - uTemps * .002, vPos.z * .9)).b;
    vec3 eau = mix(lac, lacR, seuil(v * .7 + w * .3, .78 - .34 * pow(face, 10.)) * .85);
    c = mix(c, eau, l);
  }

  // Les villages s'allument dans les vallées.
  if (uLumieres > 0.) {
    vec2 maille = floor(vPos.xz * 3.2), dans = fract(vPos.xz * 3.2) - .5;
    float al = fract(sin(dot(maille, vec2(127.1, 311.7))) * 43758.5);
    float ville = smoothstep(.5, .8, br.b) * (1. - smoothstep(.55, 1.05, h)) * (1. - t.b) * (1. - smoothstep(.12, .3, pente));
    float pt = 1. - smoothstep(.05, .34, length(dans - (vec2(al, fract(al * 57.)) - .5) * .6));
    c = mix(c, vec3(1., .82, .46), pt * step(1. - ville * .75, al) * uLumieres);
  }

  // Courbe de niveau sous la souris, et onde de courbes au clic.
  if (uNiveau > 0.) c = mix(c, trait, courbe(h - uNiveau, 1.2) * mix(.95, .5, smoothstep(25., 80., dist)) * (1. - t.b));
  if (uOnde.w > 0.) {
    float d = distance(vPos.xz, uOnde.xy), a = exp(-pow((d - uOnde.z) / (1.2 + uOnde.z * .16), 2.)) * uOnde.w;
    float e = h * 10.; float w = max(fwidth(e), 1e-5);
    c = mix(c, trait, (1. - smoothstep(.7, 1.7, abs(fract(e + .5) - .5) / w)) * a * step(w, .7) * (1. - t.b));
  }

  float voile = 1. - exp(-dist * uVoile * (1.25 - .75 * smoothstep(.4, 2.6, h)));
  c = mix(c, brume, clamp(voile, 0., .93));
  float grain = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) - .5;
  c += grain * .028;
  gl_FragColor = vec4(c * alpha, alpha);
}`;

export const VERT_PLEIN = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

// Ombres portées : on marche vers le soleil et on regarde si le relief dépasse le rayon.
export const FRAG_OMBRE = /* glsl */`
uniform sampler2D tAltitude, tOmbreLoin; uniform vec3 uSoleil; uniform vec2 uTaille, uTailleLoin, uCentre, uCap;
uniform float uExa, uPortee; uniform bool uLocal; varying vec2 vUv;
void main() {
  vec2 dir = uSoleil.xz / length(uSoleil.xz); float monte = uSoleil.y / length(uSoleil.xz);
  vec2 loc = uLocal ? vec2(dir.x * uCap.y - dir.y * uCap.x, dir.x * uCap.x + dir.y * uCap.y) : dir;
  float h0 = texture2D(tAltitude, vUv).r * uExa, libre = 1., pas = uTaille.x / float(textureSize(tAltitude, 0).x);
  float d = pas * 1.6;
  for (int i = 0; i < 60; i++) {
    vec2 p = vUv + loc * d / uTaille;
    if (d > uPortee || p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) break;
    float ecart = h0 + d * monte + pas * .12 - texture2D(tAltitude, p).r * uExa;
    libre = min(libre, .5 + ecart / (d * .03 + pas * .25));
    if (libre < 0.) break;
    d += pas * (.8 + float(i) * .11);
  }
  if (uLocal) {
    vec2 q = (vUv - .5) * uTaille;
    vec2 m = uCentre + vec2(q.x * uCap.y + q.y * uCap.x, -q.x * uCap.x + q.y * uCap.y);
    // Les montagnes hors de la parcelle comptent aussi, mais on ignore les ombres proches, déjà calculées en détail.
    libre = min(libre, texture2D(tOmbreLoin, m / uTailleLoin + .5).r + .35);
  }
  gl_FragColor = vec4(vec3(clamp(libre, 0., 1.)), 1.);
}`;

const FRAG_BRUME = /* glsl */`
uniform vec3 brume; uniform float uVoile;
vec3 voiler(vec3 c, vec3 m, float h) { return mix(c, brume, clamp(1. - exp(-length(cameraPosition - m) * uVoile * (1.25 - .75 * smoothstep(.4, 2.6, h))), 0., .93)); }`;

export const VERT_ARBRE = /* glsl */`
attribute vec4 aLieu; attribute float aTeinte; uniform float uExa;
varying vec3 vN; varying vec3 vM; varying float vH, vAlt, vT;
void main() {
  vN = normal; vH = position.y; vAlt = aLieu.y; vT = aTeinte;
  float a = aTeinte * 6.28, c = cos(a), s = sin(a);
  // Un arbre collé à la caméra cacherait tout : il s'efface.
  float pres = smoothstep(.14, .27, distance(cameraPosition, vec3(aLieu.x, aLieu.y * uExa, aLieu.z)));
  vec3 p = position * vec3(aLieu.w, aLieu.w * (.85 + aTeinte * .45), aLieu.w) * pres;
  p.xz = mat2(c, s, -s, c) * p.xz; vN.xz = mat2(c, s, -s, c) * vN.xz;
  vM = vec3(aLieu.x, aLieu.y * uExa, aLieu.z) + p;
  gl_Position = projectionMatrix * viewMatrix * vec4(vM, 1.);
}`;
export const FRAG_ARBRE = /* glsl */`
uniform vec3 uSoleil, foret, foretO, neige, neigeM, neigeO; varying vec3 vN; varying vec3 vM; varying float vH, vAlt, vT;
${FRAG_BRUME}
void main() {
  float l = dot(normalize(vN), uSoleil), clair = step(.12, l);
  vec3 c = mix(foretO, foret, clair);
  float etage = fract(vH * 3. / 1.02), givre = step(.62 + vT * .2 - smoothstep(.8, 1.7, vAlt) * .3, etage);
  c = mix(c, mix(neigeO, neige, clair), givre);
  gl_FragColor = vec4(voiler(c, vM, vAlt), 1.);
}`;

export const VERT_TRACE = /* glsl */`
attribute float aBord; uniform float uExa; varying vec3 vM; varying float vB;
void main() { vB = aBord; vM = vec3(position.x, position.y * uExa + .0028, position.z); gl_Position = projectionMatrix * viewMatrix * vec4(vM, 1.); }`;
export const FRAG_TRACE = /* glsl */`
uniform vec3 neigeO, neige, uCouleur; uniform float uMode; varying vec3 vM; varying float vB;
${FRAG_BRUME}
void main() {
  vec3 c = uMode > .5 ? uCouleur : mix(neigeO, neige, step(.62, vB));
  gl_FragColor = vec4(voiler(c, vM, 1.6), 1.);
}`;

export const VERT_OBJET = /* glsl */`varying vec3 vN; varying vec3 vM; void main() { vec4 m = modelMatrix * vec4(position, 1.); vM = m.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * m; }`;
export const FRAG_OBJET = /* glsl */`uniform vec3 uClair, uSombre, uSoleil; varying vec3 vN; varying vec3 vM; void main() { gl_FragColor = vec4(mix(uSombre, uClair, step(.18, dot(normalize(vN), uSoleil))), 1.); }`;

export const VERT_POUDRE = /* glsl */`
attribute vec4 aVie; uniform float uTaille; varying float vV;
void main() { vV = aVie.x; vec4 p = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = aVie.x <= 0. ? 0. : uTaille * aVie.y * (.35 + .65 * aVie.x) / -p.z; }`;
export const FRAG_POUDRE = /* glsl */`uniform vec3 neige, neigeM; varying float vV; void main() { vec2 p = gl_PointCoord - .5; if (dot(p, p) > .25) discard; gl_FragColor = vec4(mix(neigeM, neige, step(p.y, .2)), 1.); }`;
