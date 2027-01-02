
import { World, Ball, BallCollision, BallBox, Gravity, HotDrag } from '../world.ts';

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
<svg id=plot width=1000 height=500 style="border: solid black 1px;"></svg>
<div id=div></div>

<p>
    Gravity <input type=range id=gravity min=0 max=5 step=0.01 value=1 />
    &nbsp; Heat <input type=range id=heat min=0 max=5 step=0.01 value=1 />
</p>
`;

let plot = document.querySelector<SVGSVGElement>('#plot')!;
let div = document.querySelector<HTMLElement>('#div')!;
let gravityInput = document.querySelector<HTMLInputElement>('#gravity')!;
let heatInput = document.querySelector<HTMLInputElement>('#heat')!;

let world = new World(plot, div);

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

let e = 0.8;

let balls = [ ], gravities: Gravity[] = [ ], drags: HotDrag[] = [ ];
for(let i=0;i<60;i++) {
    let r = 15 * (1.5+Math.sin(Math.PI*6*i/40)); //(i+4)*1.5;
    let ball = new Ball(world, r*r, r); //!!!
    balls.push(ball);
    world.x[ball.i[0]] = (i+1)*15+20;
    world.v[ball.i[0]] = 0; //(i+1)*1;
    world.x[ball.i[1]] = (i%5)/4*300+100;
    new BallBox(world, e, ball, [0,0], [1000,500]);
    gravities.push( new Gravity(world, ball, 0) );
    drags.push(new HotDrag(world, ball, 0, 0) );// * ball.radius / ball.mass);
}

for(let i=0;i<balls.length;i++) {
    for(let j=i+1;j<balls.length;j++) {
        new BallCollision(world, e, balls[i], balls[j]);
    }
}

for(let i=0;i<balls.length;i++) {
    //new Spring(world, balls[i], balls[i+1], 10.0*(balls[i].mass+balls[i+1].mass));//, (balls[i].radius+balls[i+1].radius)*1.5);
    //let j = (i+1)%balls.length;
    //new BallCollision(world, e, balls[i], balls[j], balls[i].radius+balls[j].radius, false);
}

for(let i=0;i<balls.length;i++) {
    //let j = (i+1)%balls.length;
    //let k = (i+2)%balls.length;
     //new Spring(world, balls[i], balls[i+2], 10.0*(balls[i].mass+balls[i+2].mass), (balls[i].radius+balls[i+1].radius*2+balls[i+2].radius)*1.5);
    //new Spring(world, balls[i], balls[k], -2*(balls[i].mass+balls[k].mass));
     //new BallCollision(world, e, balls[i], balls[i+2], balls[i].radius+balls[i+1].radius*2+balls[i+2].radius);
}

function update() {
    let g = Number(gravityInput.value) * 150;
    for(let force of gravities)
        force.g = g;

    let noise = Number(heatInput.value) * 60;
    for(let force of drags)
        force.noise = noise;
}

gravityInput.addEventListener("change", update);
heatInput.addEventListener("change", update);

update();

world.fixup();

world.start();

