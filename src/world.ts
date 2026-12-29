
// https://en.wikipedia.org/wiki/Box%E2%80%93Muller_transform#JavaScript
function randomNormal2D() {
    let theta  = 2 * Math.PI * Math.random();
    let R   = Math.sqrt(-2 * Math.log(1-Math.random()));
    let x   = R * Math.cos(theta);
    let y   = R * Math.sin(theta);
    return [ x, y ];
}

export function times(n: number, func: Function, ...args: any[]) {
    let result = Array(n);
    for(let i=0;i<n;i++) result[i] = func(...args);
    return result;
}

export function zeros(n: number) { 
    return Array(n).fill(0); 
}

export function vecSub(a: number[], b: number[]) {
    let result = Array(a.length);
    for(let i=0;i<result.length;i++) result[i] = a[i]-b[i];
    return result;
}

export function vecAdd(a: number[], b: number[]) {
    let result: number[] = Array(a.length);
    for(let i=0;i<result.length;i++) result[i] = a[i]+b[i];
    return result;
}

export function vecDot(a: number[], b: number[]) {
    let result = 0;
    for(let i=0;i<a.length;i++) result += a[i]*b[i];
    return result;
}

export function vecScale(a: number[], b: number) {
    let result: number[] = Array(a.length);
    for(let i=0;i<result.length;i++) result[i] = a[i]*b;
    return result;
}


export function createSVGElement(tag :string) {
    return document.createElementNS("http://www.w3.org/2000/svg", tag);
}

/* Dykstra-ish. Hopefully we can cope with a bit of non-convexity. */
export function dykstra(x :number[], cons: Constraint[], {tol=1e-4, maxIters=100, amount=0.5}={}) {
    x = x.slice();
    
    let y = cons.map((con) => zeros(con.i.length));
    
    let iters=0, updateSize=0;
    while(true) {
        updateSize = 0;
        for(let j=0;j<cons.length;j++) {
            cons[j].i.forEach( (index,innerIndex) => { x[index] -= y[j][innerIndex]; });
            let thisX = cons[j].i.map(index => x[index]);
            let newY = vecSub(cons[j].project(thisX), thisX);
            newY = vecAdd(vecScale(newY, amount), vecScale(y[j], 1-amount));
            
            let step = vecSub(newY,y[j]);
            updateSize += vecDot(step,step);
            
            y[j] = newY;
            cons[j].i.forEach( (index,innerIndex) => { x[index] += y[j][innerIndex]; });
        }
        
        iters++;
        if (iters >= maxIters || updateSize <= tol) break;
    }
    
    let bounce = zeros(x.length);
    for(let i=0;i<cons.length;i++) {
        for(let j=0;j<cons[i].i.length;j++) {
            bounce[ cons[i].i[j] ] += cons[i].e * y[i][j];
        }
    }
    
    return {x, bounce, iters, finalUpdateSize:updateSize};
}


export class World {
    x: number[] = [];
    v: number[] = [];
    bounceBuffer: number[] = [];
    objs: Object[] = [];
    cons: Constraint[] = [];
    forces: Force[] = [];
    svg: SVGSVGElement;
    
    constructor(svg: SVGSVGElement) {
        this.svg = svg;
    }
    
    mintX() {
        let i = this.x.length;
        this.x[i] = 0;
        this.v[i] = 0;
        this.bounceBuffer[i] = 0;
        return i;
    };
    
    draw() {
        this.svg.replaceChildren();
        for(let item of this.objs) {
            item.draw(this);
        }
    };
    
    fixup() {
        this.x = dykstra(this.x, this.cons, {tol:0, maxIters:1000}).x;
    };
    
    step(dt: number) {
        // Apply forces
        let imp = zeros(this.v.length);
        for(let force of this.forces) {
            let thisX = force.i.map((index) => this.x[index]);
            let thisV = force.i.map((index) => this.v[index]);
            let thisImp = force.impulse(dt, thisX, thisV);
            force.i.forEach((index, innerIndex) => { imp[index] += thisImp[innerIndex]; });
        }
        this.v = vecAdd(this.v, imp);
        
        // Unconstrained motion
        let newX = vecAdd(this.x, vecScale(this.v, dt));
        
        let {x:projX, bounce:bounce} = dykstra(newX, this.cons);
        bounce = vecScale(bounce, 1/dt);
        
        this.v = vecScale(vecSub(projX, this.x), 1/dt);
        
        //The bounce needs to be delayed a frame, or energy is lost.
        //this.v = vecAdd(this.v, bounce);
        this.v = vecAdd(this.v, this.bounceBuffer);
        this.bounceBuffer = bounce;
        
        this.x = projX;
    };
};


export class Object {
    i: number[];
    mass: number;
    
    constructor(world: World, n: number, mass: number) {
        world.objs.push(this);
        this.i = times(n, () => world.mintX());
        this.mass = mass;
    }
    
    draw(_world: World) { }
};


export class Ball extends Object {
    radius: number;
    
    constructor(world: World, mass: number, radius: number) {
        super(world, 2, mass);
        this.radius = radius;
    }
    
    draw(world: World) {
        let el = createSVGElement("circle");
        el.setAttribute("cx", String(world.x[this.i[0]]));
        el.setAttribute("cy", String(world.x[this.i[1]]));
        el.setAttribute("r", String(this.radius));
        el.setAttribute("fill", "#8888ff");
        //el.setAttribute("stroke", "#ffffff");
        //el.setAttribute("stroke-width", "1");
        world.svg.appendChild(el);
    }
};

export class Rect extends Object {
    width: number;
    height: number;
    radius: number;
    
    constructor(world: World, mass: number, width: number, height: number, radius: number) {
        super(world, 2, mass);
        this.width = width;
        this.height = height;
        this.radius = radius;
    }
    
    draw(world: World) {
        let el = createSVGElement("rect");
        el.setAttribute("x", String(world.x[this.i[0]] - this.width/2));
        el.setAttribute("y", String(world.x[this.i[1]] - this.height/2));
        el.setAttribute("width", String(this.width));
        el.setAttribute("height", String(this.height));
        el.setAttribute("rx", String(this.radius));
        el.setAttribute("fill", "#8888ff");
        world.svg.appendChild(el);
    }
};


export class Constraint {
    i: number[] = [];
    e: number; // Coefficient of restitution
    
    constructor(world :World, e: number) {
        world.cons.push(this);
        this.e = e;
    };
    
    project(x :number[]) { return x; };
};


export class BallCollision extends Constraint {
    ball1: Ball;
    ball2: Ball;
    separation: number;
    push: boolean;
    
    constructor(world: World, e: number, ball1: Ball, ball2: Ball, separation: number, push=true) {
        super(world, e);
        this.ball1 = ball1;
        this.ball2 = ball2;
        this.separation = separation;
        this.push = push;
        this.i = [ ...ball1.i, ...ball2.i ];
    };
    
    project(x :number[]) {
        let offset = [ x[2]-x[0], x[3]-x[1] ];
        let length = Math.sqrt(offset[0]*offset[0]+offset[1]*offset[1]);
        let constraint = length - this.separation; //this.ball1.radius - this.ball2.radius;
        if (length <= 0.0) return x; // TODO: fixme
        if (constraint*(this.push?1:-1) >= 0.0) return x;
        let w1 = constraint/length * this.ball2.mass / (this.ball1.mass + this.ball2.mass); // TODO: check this allocation
        let w2 = constraint/length * this.ball1.mass / (this.ball1.mass + this.ball2.mass);
        // TODO: if length == 0
        return [
            x[0] + w1*offset[0],
            x[1] + w1*offset[1],
            x[2] - w2*offset[0],
            x[3] - w2*offset[1],
        ];
    };
};


export class BallBox extends Constraint {
    ball: Ball;
    low: number[];
    high: number[];
    
    constructor(world: World, e: number, ball: Ball, low: number[], high: number[]) {
        super(world, e);
        this.low = low;
        this.high = high;
        this.ball = ball;
        this.i = ball.i;
    };
    
    project(x :number[]) {
        x = x.slice();
        for(let i=0;i<this.i.length;i++) {
            if (x[i] < this.low[i]+this.ball.radius) x[i] = this.low[i] + this.ball.radius;
            if (x[i] > this.high[i]-this.ball.radius) x[i] = this.high[i] - this.ball.radius;
        }
        return x;
    };
};


export class Force {
    i: number[] = [];
    
    constructor(world :World) {
        world.forces.push(this);
    };
    
    impulse(_dt: number, _x: number[], _v: number[]) { return zeros(this.i.length); };
};

export class Gravity extends Force {
    g: number;
    
    constructor(world: World, obj: Object, g: number) {
        super(world);
        this.g = g;
        this.i = [ obj.i[1] ];
    };
    
    impulse(dt: number, _x: number[], _v: number[]) {
        return [ dt*this.g ];
    };
};

export class Drag extends Force {
    drag: number;
    noise: number;
    
    constructor(world: World, obj: Object, drag: number, noise=0) {
        super(world);
        this.i = obj.i;
        this.drag = drag;
        this.noise = noise;
    }
    
    impulse(dt: number, _x: number[], v: number[]) {
        let imp = vecScale(v, -dt*this.drag);
        if (this.noise > 0) {
            let noise = vecScale(randomNormal2D(), Math.sqrt(dt) * this.noise);
            imp = vecAdd(imp, noise);
        }
        return imp;
    }
};


export class Spring extends Force {
    ball1: Ball;
    ball2: Ball;
    k: number;
    length: number;
    
    constructor(world: World, ball1: Ball, ball2: Ball, k: number, length: number=0) {
        super(world);
        this.ball1 = ball1;
        this.ball2 = ball2;
        this.k = k;
        this.length = length;
        this.i = [ ...ball1.i, ...ball2.i ];
    };
    
    impulse(dt: number, x: number[], _v: number[]) {
        let offset = [ x[2]-x[0], x[3]-x[1] ];
        let length = Math.sqrt(offset[0]*offset[0]+offset[1]*offset[1]);
        let force = this.k*(this.length - length);
        let w1 = dt * force / length / this.ball1.mass;
        let w2 = dt * force / length / this.ball2.mass;
        return [
            -w1*offset[0],
            -w1*offset[1],
            +w2*offset[0],
            +w2*offset[1],
        ];
    };
};