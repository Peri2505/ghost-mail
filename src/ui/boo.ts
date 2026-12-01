/**
 * Boo – inline SVG ghost character, original design.
 * Returns the SVG element (never inserts user data, purely structural).
 */
export function createBooSvg(): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('id', 'boo-svg');
  svg.setAttribute('viewBox', '0 0 80 100');
  svg.setAttribute('width', '80');
  svg.setAttribute('height', '100');
  svg.setAttribute('aria-label', 'Boo the ghost');
  svg.setAttribute('role', 'img');

  // Glow filter
  const defs = document.createElementNS(NS, 'defs');
  const filter = document.createElementNS(NS, 'filter');
  filter.setAttribute('id', 'glow');
  const blur = document.createElementNS(NS, 'feGaussianBlur');
  blur.setAttribute('stdDeviation', '2');
  blur.setAttribute('result', 'coloredBlur');
  const merge = document.createElementNS(NS, 'feMerge');
  const mn1 = document.createElementNS(NS, 'feMergeNode');
  mn1.setAttribute('in', 'coloredBlur');
  const mn2 = document.createElementNS(NS, 'feMergeNode');
  mn2.setAttribute('in', 'SourceGraphic');
  merge.appendChild(mn1);
  merge.appendChild(mn2);
  filter.appendChild(blur);
  filter.appendChild(merge);
  defs.appendChild(filter);
  svg.appendChild(defs);

  // Ghost body (rounded top, wavy bottom)
  const body = document.createElementNS(NS, 'path');
  body.setAttribute(
    'd',
    // Rounded top; wavy skirt at the bottom
    'M40 10 C18 10, 8 28, 8 46 L8 72 C8 72, 14 65, 20 72 C26 79, 32 65, 40 72 C48 79, 54 65, 60 72 C66 79, 72 65, 72 72 L72 46 C72 28, 62 10, 40 10 Z',
  );
  body.setAttribute('fill', '#c8a0e0');
  body.setAttribute('filter', 'url(#glow)');
  svg.appendChild(body);

  // Body shading
  const shade = document.createElementNS(NS, 'ellipse');
  shade.setAttribute('cx', '32');
  shade.setAttribute('cy', '40');
  shade.setAttribute('rx', '10');
  shade.setAttribute('ry', '14');
  shade.setAttribute('fill', 'rgba(255,255,255,0.15)');
  svg.appendChild(shade);

  // Eyes (big round, friendly)
  function eye(cx: string, cy: string): SVGCircleElement {
    const circle = document.createElementNS(NS, 'circle');
    circle.setAttribute('cx', cx);
    circle.setAttribute('cy', cy);
    circle.setAttribute('r', '8');
    circle.setAttribute('fill', '#1a0a2e');
    return circle;
  }
  function pupil(cx: string, cy: string): SVGCircleElement {
    const circle = document.createElementNS(NS, 'circle');
    circle.setAttribute('cx', cx);
    circle.setAttribute('cy', cy);
    circle.setAttribute('r', '4');
    circle.setAttribute('fill', '#7b2d8b');
    return circle;
  }
  function eyeShine(cx: string, cy: string): SVGCircleElement {
    const circle = document.createElementNS(NS, 'circle');
    circle.setAttribute('cx', cx);
    circle.setAttribute('cy', cy);
    circle.setAttribute('r', '1.5');
    circle.setAttribute('fill', 'white');
    return circle;
  }

  svg.appendChild(eye('30', '40'));
  svg.appendChild(pupil('30', '40'));
  svg.appendChild(eyeShine('32', '38'));

  svg.appendChild(eye('50', '40'));
  svg.appendChild(pupil('50', '40'));
  svg.appendChild(eyeShine('52', '38'));

  // Mouth – small O for surprised/spooky
  const mouth = document.createElementNS(NS, 'ellipse');
  mouth.setAttribute('cx', '40');
  mouth.setAttribute('cy', '55');
  mouth.setAttribute('rx', '5');
  mouth.setAttribute('ry', '4');
  mouth.setAttribute('fill', '#1a0a2e');
  svg.appendChild(mouth);

  // Tiny ghost hands/arms
  const leftArm = document.createElementNS(NS, 'ellipse');
  leftArm.setAttribute('cx', '14');
  leftArm.setAttribute('cy', '52');
  leftArm.setAttribute('rx', '7');
  leftArm.setAttribute('ry', '5');
  leftArm.setAttribute('fill', '#c8a0e0');
  leftArm.setAttribute('transform', 'rotate(-20 14 52)');
  svg.appendChild(leftArm);

  const rightArm = document.createElementNS(NS, 'ellipse');
  rightArm.setAttribute('cx', '66');
  rightArm.setAttribute('cy', '52');
  rightArm.setAttribute('rx', '7');
  rightArm.setAttribute('ry', '5');
  rightArm.setAttribute('fill', '#c8a0e0');
  rightArm.setAttribute('transform', 'rotate(20 66 52)');
  svg.appendChild(rightArm);

  // Cheek blush
  function blush(cx: string, cy: string): SVGEllipseElement {
    const el = document.createElementNS(NS, 'ellipse');
    el.setAttribute('cx', cx);
    el.setAttribute('cy', cy);
    el.setAttribute('rx', '5');
    el.setAttribute('ry', '3');
    el.setAttribute('fill', 'rgba(200,80,200,0.3)');
    return el;
  }
  svg.appendChild(blush('22', '48'));
  svg.appendChild(blush('58', '48'));

  return svg;
}
