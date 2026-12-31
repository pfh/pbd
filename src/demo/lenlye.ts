
import { World, Ball, BallCollision, BallBox, Gravity, Drag, Spring, FixedSpring, FixedDistance } from '../world.ts';

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
<svg id=plot width=1000 height=500 style="border: solid black 1px;"></svg>
<div id=div></div>
`;

let plot = document.querySelector<SVGSVGElement>('#plot')!;
let div = document.querySelector<HTMLElement>('#div')!;

let world = new World(plot, div);


let e = 0.5;

let balls = [ ];

let r = 30;
let ball = new Ball(world, r*r, r);
balls.push(ball);
world.x[ball.i[0]] = 500;
world.x[ball.i[1]] = 100;

for(let i=0;i<40;i++) {
    let t = Math.PI*2*i/40;
    let r = 18; //(i+4)*1.5;
    let ball = new Ball(world, r*r, r); //!!!
    balls.push(ball);
    world.x[ball.i[0]] = Math.sin(t)*200+500;
    world.x[ball.i[1]] = Math.cos(t)*200+400;
}

for(let i=0;i<balls.length;i++) {
    if (i>0) new BallBox(world, e, balls[i], [0,0], [1000,500]);
    new Gravity(world, balls[i], 200);
    if (i>0) new Drag(world, balls[i], 0.1, i==0?0:200);// * ball.radius / ball.mass);
}

for(let i=0;i<balls.length;i++) {
    for(let j=i+1;j<balls.length;j++) {
        let neighbour = (i>=1&&j==i+1) || (i==1&&j==balls.length-1);
        new BallCollision(world, neighbour?0:e, balls[i], balls[j], 0, neighbour);
    }
}

for(let step=2;step<=5;step++)
for(let i=1;i<balls.length;i++) {
    let j = (i+step-1)%(balls.length-1)+1;
    new Spring(world, balls[i], balls[j], 100*(balls[i].mass+balls[j].mass), 18*2*step);
}

new FixedDistance(world, e, balls[0], [500,-100], 300, false);
new FixedDistance(world, 0, balls[1], [500,500-balls[1].radius], 0, true);

world.fixup();
//world.draw();
world.start();

