
import { World, Rect, RectBox, RectCollision, Gravity, Drag } from '../world.ts';

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
<svg id=plot width=1000 height=500 style="border: solid black 1px;"></svg>
`;

let plot = document.querySelector<SVGSVGElement>('#plot')!;

let world = new World(plot);

let e = 0.5;

let rect1 = new Rect(world, 1, 200, 100, 40);
world.x[rect1.i[0]] = 400;
world.x[rect1.i[1]] = 200;
new RectBox(world, e, rect1, [0,0], [1000,500]);
new Gravity(world, rect1, 200);

let rect2 = new Rect(world, 1, 200, 80, 30);
world.x[rect2.i[0]] = 560;
world.x[rect2.i[1]] = 100;
new RectBox(world, e, rect2, [0,0], [1000,500]);
new Gravity(world, rect2, 200);

new RectCollision(world, e, rect1, rect2);

world.start();
