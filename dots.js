// One field of dots that rearranges itself as the page scrolls.
// Every scene stores a place for every dot. The graphics card blends between the
// two scenes nearest the scroll position, so scrolling back plays it in reverse.
(function () {
  const canvas = document.getElementById('dots');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return canvas.remove();

  const COUNT = 3600;
  const HALO = true; // trial: a circle with rays behind the first portrait
  const STRIDE = 6; // x, y, z, k, size, seed
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const random = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(20250912);
  const seeds = Float32Array.from({ length: COUNT }, random);

  // Portrait: 76 x 76 cells, 0 is empty, then 1 (light) to z (dark)
  const FACE = 76;
  const TONES =
    '00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' +
    '00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' +
    '00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' +
    '00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000prqrrqopn000000000000000000000000000000000000' +
    '00000000000000000000000000000strstttttsusro0000000000000000000000000000000000000000000000000000000000000utssrstsrtuuusrqq0000000000000000000000000000000' +
    '00000000000000000000000000rvuwvvvutuutuvuvvsrsu000000000000000000000000000000000000000000000000000000uxwwwwwxvuvvuvuuuvvustv0000000000000000000000000000' +
    '000000000000000000000000sxwvvwuustuuvvvutvuuwvvvt000000000000000000000000000000000000000000000000000wvuvwwwvwwwwwxwwvwxxxxwxxu00000000000000000000000000' +
    '00000000000000000000000uxwvwxwwxxwwxxxyzyyyzyzzzzws00000000000000000000000000000000000000000000000ozxxxxxwwxyyxyxwyzzzzyyyyxxwss000000000000000000000000' +
    '0000000000000000000000yyyyxxyxxxxwvuuvwxyzzyxvtrutsx0000000000000000000000000000000000000000000000zyyzyyzyxvsqonoqrstuutroljnqtz000000000000000000000000' +
    '000000000000000000000pzzyzzyzxsomkjiiklmoonnljhhkntzo00000000000000000000000000000000000000000000ozzzzzywsnkjjjjiiijjjjjjihilnsyt00000000000000000000000' +
    '000000000000000000000ozyzzzyupmljjjkjjiiiiiiijjjlnpvy00000000000000000000000000000000000000000000pzzzzzyuomlkjjjjihhhhgghhijlmmsz00000000000000000000000' +
    '000000000000000000000tzzzzzytpmlkkjjihgffgggffgikklrzp0000000000000000000000000000000000000000000uzzzzzxrnmllkjiigfedffeddfhjkkrzr0000000000000000000000' +
    '000000000000000000000uzzzzztnmllljhhhggffffeefghjklrzq0000000000000000000000000000000000000000000xzzzzyqmmmkkknmkjjiiihfghijjjkqz00000000000000000000000' +
    '000000000000000000000szzzzxpmmllouwwwvvtpljkmsustslrz00000000000000000000000000000000000000000000uzzzzwnmllpsstuxzyyuqopuzzyxxrts00000000000000000000000' +
    '00000000000000000000psvzzzvnlknruwxywwyvspoqwyxwvtqu00000000000000000000000000000000000000000000onoszzumljlqtuswrpwupigqwwyyvwor000000000000000000000000' +
    '00000000000000000000nnmquztkjhgiknpqrsqpngaksstrpsm000000000000000000000000000000000000000000000knotqysjjhfdgjnppnllid7coqsrqlhn000000000000000000000000' +
    '00000000000000000000emonkwrkjgdbbcegfefgea58iilmkff0000000000000000000000000000000000000000000000mlljttlkgca87889cihd832dhba88e0000000000000000000000000' +
    '000000000000000000000imimpsnlheb9889dlkba7336ge765a0000000000000000000000000000000000000000000000cijhospnkifdddfloh99bbc98je99b0000000000000000000000000' +
    '0000000000000000000000edepsrpnljiijnplpttplnsopkfdf000000000000000000000000000000000000000000000000iwtssrpommloqmlrwwzzxyppqkik0000000000000000000000000' +
    '000000000000000000000000twrsqrrpooqrstvxwyzxzwtsolp00000000000000000000000000000000000000000000000000ttssssrposwwvvuutsuvuwuppq0000000000000000000000000' +
    '00000000000000000000000000utssstqpuxxvststtrswywqt0000000000000000000000000000000000000000000000000000twuttssrttpnmmkjjilpuvrv00000000000000000000000000' +
    '00000000000000000000000000pwwutttssonopqonnopmpsts0000000000000000000000000000000000000000000000000000muzxvwuttpmorwxxxvsnqux000000000000000000000000000' +
    '00000000000000000000000000lrxzyywwupkjlntxvqmlsxr00000000000000000000000000000000000000000000000000000lpuzzzyywsniffhjifioxt0000000000000000000000000000' +
    '00000000000000000000000000knrwzzzzywtpmnnmnnpvq0000000000000000000000000000000000000000000000000000000kloswyzzzzxvuuutttwy000000000000000000000000000000' +
    '0000000000000000000000000nllmnruwyzzzzzxyyyzxmsv00000000000000000000000000000000000000000000000000lrkhkklmnqsvwyzzzzzzzvoikzqf00000000000000000000000000' +
    '000000000000000000068hpechkklmnnoqtuwxyywtroljjrphgfg00000000000000000000000000000000000000079bdhhfbfikkklmnnnpstuvtrqpmkkjonjhfgfce00000000000000000000' +
    '000000000000077aceefiigdfikkkkllmoprtutsrpmlkkjnnlhgjjfcfgd000000000000000000000000000779acedeefgkjedhkkkllllmoqrsrqomlllllnmjighkkgeffecb00000000000000' +
    '0000000988acdeeeeddfhjmjdfikllmmmmmnooonmnmmmlopliihfhkjhhggfeca80000000000000000988acefefgggghhhiknjefjllllnoooooooonmnmorolhiihhijhiihggfdb98800000000' +
    '000009acdeefffeffhiiijjlokffikkkmopqqqqonnnmpspmmigiiiijijjjihhfecbbb7000000000000ddefggggffffffghikmqmfdegijlnpponmmmmqspnmnlgiiiijjjjjjhihhedfd8000000' +
    '0000000fggiihhhghhggijjklmrpjdbdfghiijijlosspnllnlghiiijkkkkliiijgfgc00000000000000hhhiiiiihhiiijjkklmmptrlheeddeglostrppnjknkhiiiijkkjkljjjkhiid0000000' +
    '00000000iihihiiihiijijjjklnmnqsutrqqruusqooooojimlhijijjjkjlmkjlljlj00000000000000000jjighhhhiijjjjjkkkmnnnopqqrqponnnnmmnkillhhjjjijkklmkjllkk000000000' +
    '0000000000kjihhghihiiijjklklmmmnmmmllmmmlllklmkillihhiiijjjlnklnmn000000000000000000000iiihghhhijjjkkkjkllkllmmlkkmlkllklmkikljhiiijjjkmnkmnm00000000000' +
    '000000000000hhhghhhijjkkkkkklkllkklljjlmlklllnkiklkhijiikjklmmmo0000000000000000000000000hhghihikjkkkkjklllkjjkkkjklkjkkkmkijllihiiikkklnmo0000000000000' +
    '00000000000000hhiihjkkjjkljjklkjjjjjljklkjkkklkhijkjhhijkklmnm00000000000000000000000000000ihhijkkkkkllkjkkkjjjjkkjlkkkkkllijjkkjiijjkmnn000000000000000' +
    '0000000000000000gijkkjjjkjkkkkkkjkjjkmjkkjjjjkljjjkkkkjjjlmn0000000000000000000000000000000000lkijjkkljjklljkkjjlmkjkjjkjkkijkkkkkjjkk000000000000000000' +
    '0000000000000000000jjjjkkkjjkkkkklkkklljkkjjijkijkklkkkjm0000000000000000000000000000000000000000jjkkjjkkkkkklllkllkkkjjiikiikkkkkl000000000000000000000' +
    '00000000000000000000000kkjjkkkkjjlllllmlkkjjjkkjhjjjk0000000000000000000000000000000000000000000000000ijkkkkkllkklmlkkkjkjklij00000000000000000000000000' +
    '000000000000000000000000000000kjjklllllkkkkkjk0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000';

  /* ---- Scenes. Each returns up to COUNT dots in a -1..1 box, y pointing down. ---- */

  function portrait(lightDots) {
    const dots = [];
    for (let i = 0; i < TONES.length; i++) {
      const tone = parseInt(TONES[i], 36) / 35;
      if (!tone) continue;
      // Dark dots draw the shadows; light dots draw the highlights
      const amount = lightDots ? Math.max(0.2, Math.min(1, Math.pow(1 - tone, 0.6) * 1.1)) : Math.max(0.36, Math.pow(tone, 0.72));
      dots.push([((i % FACE) + 0.5) / FACE * 2 - 1, (Math.floor(i / FACE) + 0.5) / FACE * 2 - 1, 0, 0, amount * 1.08 * 2 / FACE]);
    }
    return dots;
  }

  // A circle round the whole portrait with rays coming off it, drawn with the dots the portrait
  // leaves spare. k is 1 for the circle and 2 for a ray; z runs from 0 to 1 along each ray.
  // Trial styles: 1 pulse, 2 sunburst, 3 swirl, 4 equaliser.
  const MIDDLE = 0.1, RING = 1.02, STYLES = [1, 2, 3, 4];
  function halo(style) {
    const dots = [], turn = Math.PI * 2;
    const add = (angle, radius, along, k, size) =>
      dots.push([Math.cos(angle) * radius, MIDDLE + Math.sin(angle) * radius, along, k, size]);
    for (let i = 0; i < 192; i++) add(i / 192 * turn, RING, 0, 1, 0.021);
    if (style === 1) {
      for (let ray = 0; ray < 96; ray++) {
        const steps = ray % 2 ? 5 : 8;
        for (let i = 0; i < steps; i++) add(ray / 96 * turn, RING + 0.055 + i * 0.032, i / 7, 2, 0.022 - i * 0.0014);
      }
    } else if (style === 2) {
      // Beams three dots wide that narrow to a point
      for (let ray = 0; ray < 32; ray++) {
        const steps = ray % 2 ? 5 : 9;
        for (let i = 0; i < steps; i++) {
          const across = Math.max(1, Math.round(4 * (1 - i / steps)));
          for (let j = 0; j < across; j++) {
            const radius = RING + 0.06 + i * 0.029;
            add(ray / 32 * turn + (j - (across - 1) / 2) * 0.03 / radius, radius, i / 8, 2, 0.0235);
          }
        }
      }
    } else if (style === 3) {
      for (let ray = 0; ray < 60; ray++) {
        for (let i = 0; i < 12; i++) add(ray / 60 * turn + i * 0.034, RING + 0.045 + i * 0.022, i / 11, 2, 0.026 - i * 0.0016);
      }
    } else {
      for (let ray = 0; ray < 120; ray++) {
        for (let i = 0; i < 8; i++) add((ray + 0.5) / 120 * turn, RING + 0.055 + i * 0.032, i / 7, 2, 0.021);
      }
    }
    return dots;
  }

  // 100 squares of 36 dots. k is how full the gauge must be for that square to light up.
  function load() {
    const dots = [];
    for (let cell = 0; cell < 100; cell++) {
      const column = cell % 10, row = Math.floor(cell / 10);
      for (let i = 0; i < 36; i++) {
        dots.push([
          (column + 0.14 + (i % 6) * 0.144) / 5 - 1,
          1 - (row + 0.14 + Math.floor(i / 6) * 0.144) / 5,
          0, (cell + 0.5) / 100, 0.026]);
      }
    }
    return dots;
  }

  // A globe with a satellite trailing round it. k above 1 marks the trail.
  function orbit() {
    const dots = [];
    const globe = 2700;
    for (let i = 0; i < globe; i++) {
      const y = 1 - (i + 0.5) / globe * 2;
      const ring = Math.sqrt(1 - y * y), angle = i * 2.399963;
      dots.push([Math.cos(angle) * ring * 0.66, y * 0.66, Math.sin(angle) * ring * 0.66, 0, 0.013]);
    }
    for (let i = globe; i < COUNT; i++) {
      const along = Math.pow((i - globe) / (COUNT - globe), 1.6);
      const spread = (random() - 0.5) * 0.05 * (0.25 + along);
      dots.push([along * 5.2, 0.97 + spread, (random() - 0.5) * 0.03, 1 + along, along < 0.004 ? 0.07 : 0.017 * (1 - along) + 0.006]);
    }
    return dots;
  }

  // Requests streaming through a gate. k is the lane, z the speed.
  function gate() {
    const dots = [];
    const lanes = 30;
    for (let i = 0; i < COUNT; i++) {
      const lane = i % lanes;
      dots.push([random() * 2 - 1, (lane + 0.5) / lanes * 2 - 1, 0.5 + random() * 0.5, 1, 0.012 + 0.008 * random()]);
    }
    return dots;
  }

  // Two minutes: 120 ticks that fill clockwise. k is the moment each tick lights.
  function dial() {
    const dots = [];
    for (let i = 0; i < COUNT; i++) {
      const tick = Math.floor(i / 30), step = i % 30;
      const angle = tick / 120 * Math.PI * 2 - Math.PI / 2;
      const inner = tick % 10 === 0 ? 0.6 : 0.7;
      const radius = inner + (0.98 - inner) * step / 29;
      dots.push([Math.cos(angle) * radius, Math.sin(angle) * radius, 0, (tick + 0.5) / 120, 0.017]);
    }
    return dots;
  }

  // Dots filling the shape of some text
  function lettering(text) {
    const size = 200;
    const pad = document.createElement('canvas');
    pad.width = pad.height = size;
    const ink = pad.getContext('2d', { willReadFrequently: true });
    ink.font = `900 ${size}px Archivo, Arial, sans-serif`;
    ink.textAlign = 'center';
    ink.textBaseline = 'alphabetic';
    const box = ink.measureText(text);
    const width = box.actualBoundingBoxLeft + box.actualBoundingBoxRight;
    const fit = size * 0.96 / Math.max(width, box.actualBoundingBoxAscent);
    ink.setTransform(fit, 0, 0, fit, size / 2 + (box.actualBoundingBoxLeft - box.actualBoundingBoxRight) / 2 * fit, size / 2 + box.actualBoundingBoxAscent / 2 * fit);
    ink.fillText(text, 0, 0);
    const pixels = ink.getImageData(0, 0, size, size).data;
    const inside = (x, y) => pixels[(Math.floor((y + 1) / 2 * size) * size + Math.floor((x + 1) / 2 * size)) * 4 + 3] > 128;
    let best = [];
    for (let cells = 40; cells < 140; cells += 2) {
      const dots = [];
      for (let i = 0; i < cells * cells; i++) {
        const x = ((i % cells) + 0.5) / cells * 2 - 1, y = (Math.floor(i / cells) + 0.5) / cells * 2 - 1;
        if (inside(x, y)) dots.push([x, y, 0, 0, 0.8 * 2 / cells]);
      }
      if (dots.length > 1600) break; // few enough that each dot stays visible on a phone
      best = dots;
    }
    return best;
  }

  // The next two fill the window, so they are measured in half-window units
  function grid(aspect) {
    const rows = Math.floor(Math.sqrt(COUNT / 1.1 / aspect)), columns = Math.floor(rows * aspect);
    const dots = [];
    for (let i = 0; i < rows * columns; i++) {
      dots.push([((i % columns) + 0.5) / columns * 2 - 1, (Math.floor(i / columns) + 0.5) / rows * 2 - 1, 0, 0, 0]);
    }
    return dots;
  }

  function wave() {
    const dots = [];
    const columns = 90, rows = COUNT / columns;
    for (let i = 0; i < COUNT; i++) {
      dots.push([(i % columns) / (columns - 1) * 2 - 1, 0, Math.floor(i / columns) / (rows - 1), 0, 0]);
    }
    return dots;
  }

  const MODES = { portrait: 0, hello: 0, eleven: 0, load: 1, orbit: 2, gate: 3, dial: 4, grid: 5, wave: 6 };

  // Sorting every scene the same way keeps neighbours together, so changes sweep instead of scramble
  function pack(dots) {
    const order = dots.map((dot, i) => [dot[0] + dot[1] * 0.35 + (seeds[i] - 0.5) * 0.12, dot]).sort((a, b) => a[0] - b[0]);
    const data = new Float32Array(COUNT * STRIDE);
    for (let i = 0; i < COUNT; i++) {
      // Spare dots hide, at size 0, behind visible ones spread through the scene
      const spare = COUNT - order.length;
      const step = order.length / COUNT;
      const source = order[Math.min(order.length - 1, Math.floor(i * step))][1];
      const first = !spare || Math.floor(i * step) !== Math.floor((i - 1) * step);
      data.set([source[0], source[1], source[2], source[3], first ? source[4] : 0, seeds[i]], i * STRIDE);
    }
    return data;
  }

  const buffers = {};
  function store(name, dots) {
    buffers[name] = buffers[name] || gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]);
    gl.bufferData(gl.ARRAY_BUFFER, pack(dots), gl.STATIC_DRAW);
  }

  /* ---- Shaders ---- */

  const vertex = `#version 300 es
  precision highp float;
  layout(location=0) in vec4 a0; layout(location=1) in vec2 a1;
  layout(location=2) in vec4 b0; layout(location=3) in vec2 b1;
  uniform vec2 uView; uniform float uTime, uMix, uDpr, uIntro, uOpen; uniform int uRays;
  uniform vec3 uPoseA, uPoseB;      // centre x, centre y, half size, in css px
  uniform vec2 uProgress;           // how far through each scene
  uniform ivec2 uMode;
  uniform vec3 uMouse;              // x, y, strength
  uniform vec4 uWords;              // on phones: top and bottom of the words of both scenes, in css px
  uniform float uPaper;             // 1 on a white page, 0 on a black one
  uniform vec3 uInk[4];             // two colours for each of the two scenes
  out vec4 vInk;

  // Dark dots on white look thinner than light dots on black, so paper gets bigger, more solid ones
  float grow(float amount) { return 1.0 + uPaper * amount; }
  float solid(float alpha) { return pow(alpha, 1.0 - 0.45 * uPaper); }

  // Returns x, y, radius in css px, and alpha. tint runs from the first colour to the second.
  vec4 place(int mode, vec4 p, vec2 q, vec3 pose, float progress, out float tint) {
    vec2 at = p.xy; float size = q.x, alpha = 1.0;
    tint = smoothstep(-0.7, 0.9, p.y + p.x * 0.35);
    if (mode == 0 && p.w >= 1.0) {
      vec2 centre = vec2(0.0, 0.1), from = p.xy - centre;
      float radius = length(from), angle = atan(from.y, from.x);
      float glow = pow(0.5 + 0.5 * cos(angle - uTime * 0.8), 2.0);
      if (p.w < 2.0) {
        alpha = uOpen * mix(0.45, 1.0, glow); size *= mix(0.85, 1.25, glow);
      } else if (uRays == 1) {
        // Pulse: rays stretch and shrink while light travels outwards
        float reach = (0.62 + 0.24 * sin(angle * 3.0 + uTime * 0.9) + 0.2 * sin(angle * 5.0 - uTime * 0.7)) * uOpen;
        float pulse = pow(0.5 + 0.5 * cos(6.28318 * (p.z * 0.9 - uTime * 0.4)), 3.0);
        alpha = (1.0 - smoothstep(reach - 0.12, reach + 0.04, p.z)) * mix(0.3, 0.95, max(pulse, glow * 0.7));
        size *= mix(0.75, 1.25, pulse);
      } else if (uRays == 2) {
        // Sunburst: solid beams, turning slowly and breathing
        angle += uTime * 0.07 + (1.0 - uOpen) * 0.5;
        radius += 0.014 * sin(uTime * 1.3) * p.z;
        alpha = smoothstep(p.z - 0.05, p.z + 0.1, uOpen * 1.1) * mix(0.95, 0.5, p.z);
      } else if (uRays == 3) {
        // Swirl: curved arms chasing each other round
        angle += uTime * 0.16 - (1.0 - uOpen) * 1.2;
        float chase = pow(0.5 + 0.5 * cos(angle * 3.0 - uTime * 1.4), 2.0);
        alpha = uOpen * mix(0.3, 1.0, chase) * mix(1.0, 0.25, p.z);
        size *= mix(0.8, 1.2, chase);
      } else {
        // Equaliser: each ray is a bar that rises and falls
        float bar = floor((angle + 3.14159) / 6.28318 * 120.0);
        float level = 0.5 + 0.28 * sin(angle * 4.0 + uTime * 1.3) * sin(angle * 7.0 - uTime * 0.9) + 0.26 * sin(bar * 2.4 + uTime * (2.0 + 1.2 * sin(bar * 1.7)));
        level = max(level, 0.08) * uOpen;
        float lit = 1.0 - smoothstep(level - 0.03, level + 0.05, p.z);
        alpha = mix(0.1, 1.0, lit) * uOpen; size *= mix(0.6, 1.1, lit);
      }
      at = centre + vec2(cos(angle), sin(angle)) * radius;
      size *= grow(0.15);
    } else if (mode == 1) {
      float level = mix(0.82, 0.38, smoothstep(0.05, 0.75, progress));
      float lit = smoothstep(-0.02, 0.02, level - p.w);
      alpha = mix(0.45, 1.0, lit); size *= mix(0.42, 1.0, lit); tint = 1.0 - lit;
    } else if (mode == 2) {
      tint = step(1.0, p.w);
      if (p.w < 1.0) {
        float turn = uTime * 0.12 + progress * 1.6;
        float x = p.x * cos(turn) + p.z * sin(turn), z = p.z * cos(turn) - p.x * sin(turn);
        at = vec2(x, p.y * 0.94 + z * 0.34);
        float depth = (z * 0.94 - p.y * 0.34) / 0.66;
        alpha = smoothstep(-0.5, 0.9, depth) * 0.85 + 0.08; size *= (0.75 + 0.45 * smoothstep(-1.0, 1.0, depth)) * grow(0.5);
      } else {
        float turn = uTime * 0.45 + progress * 2.6 - p.x;
        vec3 o = vec3(cos(turn) * p.y, p.z, sin(turn) * p.y);
        at = vec2(o.x * 0.94 - (o.z * 0.36 + o.y) * 0.34, o.x * 0.34 + (o.z * 0.36 + o.y) * 0.94);
        float hidden = o.z < 0.0 && length(at) < 0.66 ? 0.0 : 1.0;
        alpha = hidden * (2.0 - p.w) * 0.95; size *= grow(0.25);
      }
    } else if (mode == 3) {
      float x = fract((p.x + 1.0) * 0.5 + uTime * 0.09 * p.z) * 2.0 - 1.0;
      float open = smoothstep(0.02, 0.75, abs(x));
      at = vec2(x, p.y * mix(0.34, 0.98, open));
      float through = smoothstep(-0.03, 0.03, x);
      alpha = mix(0.38, 1.0, through) * smoothstep(1.0, 0.86, abs(x));
      size *= mix(0.75, 1.25, through) * grow(0.4); tint = through;
    } else if (mode == 4) {
      float lit = smoothstep(-0.006, 0.006, mix(0.12, 0.93, smoothstep(0.0, 0.8, progress)) - p.w);
      alpha = mix(0.4, 1.0, lit); size *= mix(0.55, 1.0, lit); tint = 1.0 - lit;
    } else if (mode == 5) {
      tint = p.x * 0.5 + 0.5;
      return vec4((p.xy * 0.5 + 0.5) * uView, 1.5 * grow(0.25), solid(0.5));
    } else if (mode == 6) {
      tint = smoothstep(-0.9, 0.9, p.x);
      float near = p.z, depth = 1.0 / mix(2.6, 0.72, near);
      float lift = sin(p.x * 5.0 + uTime * 0.7 + near * 4.0) * 0.5 + sin(p.x * 2.3 - uTime * 0.45 + near * 7.0) * 0.5;
      vec2 s = vec2(0.5 + p.x * depth * 0.95, 0.66 + near * 0.26 - lift * 0.055 * depth);
      return vec4(s * uView, mix(0.9, 3.0, near) * max(uView.x / 1440.0, 0.62) * grow(0.35), solid(mix(0.2, 1.0, near)));
    }
    return vec4(pose.xy + at * pose.z, size * pose.z * 0.5, mode == 1 || mode == 4 ? alpha : solid(alpha));
  }

  // How far a height on screen lies behind some words, with soft ends
  float behind(float y, vec2 words) {
    return smoothstep(words.x - 70.0, words.x + 6.0, y) * (1.0 - smoothstep(words.y + 16.0, words.y + 90.0, y));
  }

  void main() {
    float tintA, tintB;
    vec4 a = place(uMode.x, a0, a1, uPoseA, uProgress.x, tintA);
    vec4 b = place(uMode.y, b0, b1, uPoseB, uProgress.y, tintB);
    if (a1.x == 0.0 && uMode.x < 5) a.zw = vec2(0.0);
    if (b1.x == 0.0 && uMode.y < 5) b.zw = vec2(0.0);

    float t = clamp(uMix * 1.35 - a1.y * 0.35, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec4 s = mix(a, b, t);
    // A slight arc on the way, so dots swirl past each other
    s.w *= 1.0 - 0.6 * sin(t * 3.14159);
    vec2 path = b.xy - a.xy;
    s.xy += vec2(-path.y, path.x) * sin(t * 3.14159) * 0.12 * (a1.y - 0.3);

    // First paint: gather from a loose cloud
    float g = clamp(uIntro * 1.5 - a1.y * 0.5, 0.0, 1.0); g = 1.0 - pow(1.0 - g, 3.0);
    float ang = a1.y * 251.3;
    s.xy += vec2(cos(ang), sin(ang)) * (1.0 - g) * uView.y * (0.12 + 0.3 * fract(a1.y * 17.0));
    s.w *= g;

    // The dots swell gently under the cursor, like glass. Portraits are left undistorted.
    vec2 away = s.xy - uMouse.xy;
    float swell = mix(uMode.x == 0 ? 0.0 : 0.3, uMode.y == 0 ? 0.0 : 0.3, t);
    s.xy += away * uMouse.z * swell * exp(-dot(away, away) / 9000.0);

    // The satellite's trail is hundreds of dots on top of each other, so it has to fade further
    bool trail = (uMode.x == 2 && a0.w >= 1.0) || (uMode.y == 2 && b0.w >= 1.0);
    s.w *= 1.0 - (trail ? 0.95 : mix(0.74, 0.84, uPaper)) * max(behind(s.y, uWords.xy), behind(s.y, uWords.zw));

    gl_Position = vec4(s.x / uView.x * 2.0 - 1.0, 1.0 - s.y / uView.y * 2.0, 0.0, 1.0);
    float px = s.z * 2.0 * uDpr;
    vInk = vec4(mix(mix(uInk[0], uInk[1], tintA), mix(uInk[2], uInk[3], tintB), t), s.w * min(px / 1.4, 1.0));
    gl_PointSize = s.z <= 0.01 ? 0.0 : max(px, 1.4) + 1.0;
    if (s.z <= 0.01) gl_Position = vec4(2.0);
  }`;

  const fragment = `#version 300 es
  precision highp float;
  in vec4 vInk; out vec4 colour;
  void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    float r = length(c), w = fwidth(r);
    float a = vInk.a * (1.0 - smoothstep(1.0 - 1.6 * w, 1.0, r));
    colour = vec4(vInk.rgb * a, a);
  }`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const program = gl.createProgram();
  try {
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) {
    console.warn('Dots are off:', error.message);
    return canvas.remove();
  }
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const u = new Proxy({}, { get: (cache, name) => cache[name] || (cache[name] = gl.getUniformLocation(program, name)) });
  for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);

  /* ---- Layout: measured on resize, never while scrolling ---- */

  const sections = Array.from(document.querySelectorAll('[data-scene]'), element => ({
    element, scene: element.dataset.scene, viz: element.querySelector('.viz'),
    copy: element.querySelector('.copy'), label: element.querySelector('.dial-label')
  }));
  let width = 0, height = 0, ratio = 1, docked = false;

  function readColours() {
    sections.forEach(section => {
      const style = getComputedStyle(section.element);
      section.colours = ['--dot-a', '--dot-b'].flatMap(name => {
        const hex = style.getPropertyValue(name).trim();
        return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
      });
    });
    dirty = true;
  }

  function measure() {
    const newWidth = canvas.clientWidth, newHeight = canvas.clientHeight;
    const resized = newWidth !== width || newHeight !== height;
    width = newWidth;
    height = newHeight;
    docked = matchMedia('(max-width: 800px)').matches;
    if (resized) {
      ratio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      store('grid', grid(width / height));
    }
    const scrolled = scrollY;
    sections.forEach(section => {
      const box = section.element.getBoundingClientRect();
      section.top = box.top + scrolled;
      section.height = box.height;
      if (!section.viz) return;
      const viz = section.viz.getBoundingClientRect();
      const inset = 64; // clear the navigation bar
      const isHero = section.scene === 'portrait';
      if (docked && !isHero) {
        // Phones: as wide as the window, just under the navigation bar
        const size = Math.min(width * 0.92, height * 0.46);
        section.pose = [width / 2, 76 + size / 2, size / 2];
        const copy = section.copy.getBoundingClientRect(), style = getComputedStyle(section.copy);
        section.words = [copy.top + scrolled + parseFloat(style.paddingTop), copy.bottom + scrolled - parseFloat(style.paddingBottom)];
        return;
      }
      section.words = null;
      if (section.label) section.label.style.opacity = '';
      if (isHero && HALO) {
        // Room for the rays on every side, with the lowest ones just reaching the name
        const half = Math.min(viz.height / 2.52, Math.min(viz.width, width - 8) / 2.6);
        section.pose = [viz.left + viz.width / 2, viz.top + scrolled + viz.height / 2 - half * MIDDLE, half];
        return;
      }
      const y = isHero ? viz.top + scrolled + viz.height / 2 : inset + (viz.height - inset) / 2;
      const room = Math.min(viz.width, isHero ? viz.height : viz.height - inset);
      section.pose = [viz.left + viz.width / 2, y, room / 2 * (isHero ? 1.04 : 0.84)];
    });
    dirty = true;
  }

  /* ---- Drawing ---- */

  let dirty = true, position = -1, intro = still ? 1 : 0, open = intro, rays = 1, last = 0, clock = 0;
  const mouse = { x: -999, y: -999, power: 0, target: 0 };
  const clamp01 = value => Math.min(1, Math.max(0, value));

  // 0 on the first section, 1 on the second, and in between while their border crosses the window
  function targetPosition(top) {
    let value = 0;
    for (let i = 1; i < sections.length; i++) {
      const edge = (sections[i].top - top) / height;
      const from = docked ? 0.7 : 0.88, to = docked ? 0.08 : 0.22;
      if (still) value += edge < 0.5 ? 1 : 0;
      else value += clamp01((from - edge) / (from - to));
    }
    return value;
  }

  function bind(name, location) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]);
    gl.vertexAttribPointer(location, 4, gl.FLOAT, false, STRIDE * 4, 0);
    gl.vertexAttribPointer(location + 1, 2, gl.FLOAT, false, STRIDE * 4, 16);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const passed = Math.min(0.05, (now - last) / 1000);
    last = now;
    const top = Math.max(0, scrollY);
    const target = targetPosition(top);
    if (position < 0) position = target;
    if (still) {
      if (target === position && top === frame.top && !dirty) return;
      position = target;
    } else {
      position += (target - position) * (1 - Math.exp(-passed * 10));
      if (Math.abs(target - position) < 0.0005) position = target;
      intro = Math.min(1, intro + passed / 1.7);
      if (intro > 0.6) open = Math.min(1, open + passed / 0.9);
      clock += passed;
      mouse.power += (mouse.target - mouse.power) * (1 - Math.exp(-passed * 6));
    }
    frame.top = top;
    dirty = false;

    const from = Math.min(sections.length - 2, Math.floor(position));
    const a = sections[from], b = sections[from + 1];
    const poseOf = section => {
      if (!section.pose) return [0, 0, 1];
      // The hero portrait leaves with the page; every other scene holds still
      if (section.scene === 'portrait') return [section.pose[0], section.pose[1] - top, section.pose[2]];
      if (!section.words || section.scene === 'hello') return section.pose;
      // On phones the picture settles into the middle of the screen as the words move over it
      const settle = clamp01((top - section.top) / height / 0.7), ease = settle * settle * (3 - 2 * settle);
      return [section.pose[0], section.pose[1] + (height * 0.52 - section.pose[1]) * ease, section.pose[2]];
    };
    const wordsOf = section => section.words ? section.words.map(y => y - top) : [1e5, 2e5];
    for (const section of [a, b]) {
      if (section.label && section.words) section.label.style.opacity = 1 - clamp01((top - section.top) / height / 0.16);
    }
    const progressOf = section => clamp01((top - section.top + height * 0.1) / Math.max(1, section.height - height));

    gl.clear(gl.COLOR_BUFFER_BIT);
    bind(a.buffer || a.scene, 0);
    bind(b.buffer || b.scene, 2);
    gl.uniform2f(u.uView, width, height);
    gl.uniform1f(u.uDpr, ratio);
    gl.uniform1f(u.uTime, clock);
    gl.uniform1f(u.uIntro, intro);
    gl.uniform1f(u.uOpen, open * open * (3 - 2 * open));
    gl.uniform1i(u.uRays, rays);
    gl.uniform4f(u.uWords, ...wordsOf(a), ...wordsOf(b));
    gl.uniform1f(u.uPaper, document.documentElement.classList.contains('dark') ? 0 : 1);
    gl.uniform1f(u.uMix, position - from);
    gl.uniform3fv(u.uPoseA, poseOf(a));
    gl.uniform3fv(u.uPoseB, poseOf(b));
    gl.uniform2f(u.uProgress, still ? 1 : progressOf(a), still ? 1 : progressOf(b));
    gl.uniform2i(u.uMode, MODES[a.scene], MODES[b.scene]);
    gl.uniform3fv(u['uInk[0]'], [...a.colours, ...b.colours]);
    gl.uniform3f(u.uMouse, mouse.x, mouse.y, mouse.power);

    gl.drawArrays(gl.POINTS, 0, COUNT);
  }

  /* ---- Start ---- */

  // Light dots on a dark page need the highlights, dark dots on a light page the shadows
  function choosePortrait() {
    const buffer = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    sections.forEach(section => { if (/^(portrait|hello)$/.test(section.element.dataset.scene)) section.buffer = buffer + (HALO && section.scene === 'portrait' ? '-halo' + rays : ''); });
  }
  store('dark', portrait(false));
  store('light', portrait(true));
  if (HALO) {
    STYLES.forEach(style => {
      store('dark-halo' + style, portrait(false).concat(halo(style)));
      store('light-halo' + style, portrait(true).concat(halo(style)));
    });
    addEventListener('rayschange', event => {
      rays = event.detail;
      if (!still) open = 0;
      choosePortrait();
      dirty = true;
    });
  }
  store('load', load());
  store('orbit', orbit());
  store('gate', gate());
  store('dial', dial());
  store('wave', wave());
  store('eleven', lettering('11'));
  choosePortrait();
  readColours();
  measure();

  if (document.fonts) {
    document.fonts.load('900 200px Archivo', '11').then(() => store('eleven', lettering('11'))).catch(() => { });
  }
  const resized = new ResizeObserver(measure);
  resized.observe(document.body);
  // The portrait's space changes when the name is fitted, even if the page stays the same height
  sections.forEach(section => { if (section.scene === 'portrait') resized.observe(section.viz); });
  addEventListener('resize', measure);
  addEventListener('themechange', () => { choosePortrait(); readColours(); });
  if (!still && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', event => { mouse.x = event.clientX; mouse.y = event.clientY; mouse.target = 1; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { mouse.target = 0; });
  }
  canvas.addEventListener('webglcontextlost', () => {
    document.documentElement.classList.remove('dots-on');
    canvas.remove();
  });
  document.documentElement.classList.add('dots-on');
  requestAnimationFrame(frame);
})();
