
//import { setupCounter } from './counter.ts'

import { World, Ball, BallCollision, BallBox, Gravity, Drag, Spring } from '../world.ts';

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
<svg id=plot width=1000 height=500 style="border: solid black 1px;"></svg>
`;

let plot = document.querySelector<SVGSVGElement>('#plot')!;

let world = new World(plot);

/*
let ball1 = new Ball(world, 4, 80);
world.x[ball1.i[0]] = 100;
world.x[ball1.i[1]] = 100;

let ball2 = new Ball(world, 1, 40);
world.x[ball2.i[0]] = 300;
world.v[ball2.i[0]] = -1000;
world.x[ball2.i[1]] = 90;

new BallCollision(world, 1, ball1, ball2);
new BallBox(world, 0.8, ball1, [0, 0], [500, 500]);
new BallBox(world, 0.8, ball2, [0, 0], [500, 500]);
new BallGravity(world, ball1, 1000);
new BallGravity(world, ball2, 1000);
new Drag(world, ball1, 0.1);
new Drag(world, ball2, 0.1);
*/

let e = 1;

let balls = [ ];
for(let i=0;i<40;i++) {
    let r = 15 * (2+Math.sin(Math.PI*6*i/40)); //(i+4)*1.5;
    let ball = new Ball(world, r*r, r); //!!!
    balls.push(ball);
    world.x[ball.i[0]] = (i+1)*15+20;
    world.v[ball.i[0]] = 0; //(i+1)*1;
    world.x[ball.i[1]] = (i%5)/4*300+100;
    new BallBox(world, e, ball, [0,0], [1000,500]);
    new Gravity(world, ball, 200);
    new Drag(world, ball, 0.1, 20.0);// * ball.radius / ball.mass);
}

for(let i=0;i<balls.length;i++) {
    for(let j=i+1;j<balls.length;j++) {
        new BallCollision(world, e, balls[i], balls[j], balls[i].radius+balls[j].radius);
    }
}

for(let i=0;i<balls.length;i++) {
    //new Spring(world, balls[i], balls[i+1], 10.0*(balls[i].mass+balls[i+1].mass));//, (balls[i].radius+balls[i+1].radius)*1.5);
    let j = (i+1)%balls.length;
    //new BallCollision(world, e, balls[i], balls[j], balls[i].radius+balls[j].radius, false);
}

for(let i=0;i<balls.length;i++) {
    //let j = (i+1)%balls.length;
    let k = (i+2)%balls.length;
     //new Spring(world, balls[i], balls[i+2], 10.0*(balls[i].mass+balls[i+2].mass), (balls[i].radius+balls[i+1].radius*2+balls[i+2].radius)*1.5);
    //new Spring(world, balls[i], balls[k], -2*(balls[i].mass+balls[k].mass));
     //new BallCollision(world, e, balls[i], balls[i+2], balls[i].radius+balls[i+1].radius*2+balls[i+2].radius);
}

world.fixup();

let dt = 1/60;
let next = performance.now()/1000;
function mainLoop() {
    //console.log(time);
    world.step(dt);
    //world.step(dt/2);
    world.draw();
    
    let time = performance.now()/1000;
    next += dt;
    if (next < time) {
        console.log("slip");
        next = time;
    }
    
    window.setTimeout(() => window.requestAnimationFrame(mainLoop), 1000*(next-time));
}

(window as any).world = world;
(window as any).plot = plot;

window.requestAnimationFrame(mainLoop);

