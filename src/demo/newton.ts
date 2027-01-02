
import { World, Ball, BallCollision, Gravity, FixedDistance } from '../world.ts';

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
<svg id=plot width=1000 height=500 style="border: solid black 1px;"></svg>
<div id=div></div>
`;

let plot = document.querySelector<SVGSVGElement>('#plot')!;
let div = document.querySelector<HTMLElement>('#div')!;

let world = new World(plot, div);


let e = 0.95;

let balls = [ ];

for(let i=0;i<8;i++) {
    let r = 30;
    let ball = new Ball(world, r*r, r);
    balls.push(ball);
    world.x[ball.i[0]] = 250 + i * r * 2.2;
    world.x[ball.i[1]] = 250;
}

for(let i=0;i<balls.length;i++) {
    new FixedDistance(world, e, balls[i], [world.x[balls[i].i[0]], 50], 200, true);
    new Gravity(world, balls[i], 1000);
}

for(let i=0;i<balls.length;i++) {
    for(let j=i+1;j<balls.length;j++) {
        new BallCollision(world, e, balls[i], balls[j]);
    }
}

world.v[0] = -300;
world.v[2] = -300;

world.fixup();
world.start();