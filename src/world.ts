
export type Vector = Float64Array | number[];

export function asVector(a: number[]) {
    return new Float64Array(a);
}

// https://en.wikipedia.org/wiki/Box%E2%80%93Muller_transform#JavaScript
export function randomNormal2D() {
    let theta  = 2 * Math.PI * Math.random();
    let R   = Math.sqrt(-2 * Math.log(1-Math.random()));
    let x   = R * Math.cos(theta);
    let y   = R * Math.sin(theta);
    return [ x, y ];
}

export function shuffled(array: any[]) {
    array = array.slice();
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

export function range(n: number) {
    let result = new Float64Array(n);
    for(let i=0;i<n;i++) result[i] = i;
    return result;
}

export function times(n: number, func: Function, ...args: any[]) {
    let result = Array(n);
    for(let i=0;i<n;i++) result[i] = func(...args);
    return result;
}

export function zeros(n: number) { 
    return new Float64Array(n); // MDN says contents are intialized to zero.
}

export function vecSub(a: Vector, b: Vector) {
    let result = new Float64Array(a.length);
    for(let i=0;i<result.length;i++) result[i] = a[i]-b[i];
    return result;
}

export function vecAdd(a: Vector, b: Vector) {
    let result = new Float64Array(a.length);
    for(let i=0;i<result.length;i++) result[i] = a[i]+b[i];
    return result;
}

export function vecDot(a: Vector, b: Vector) {
    let result = 0;
    for(let i=0;i<a.length;i++) result += a[i]*b[i];
    return result;
}

export function vecScale(a: Vector, b: number) {
    let result = new Float64Array(a.length);
    for(let i=0;i<result.length;i++) result[i] = a[i]*b;
    return result;
}

export function vecIndex(a: Vector, i: Vector) {
    let result = new Float64Array(i.length);
    for(let j=0;j<result.length;j++) result[j] = a[i[j]];
    return result;
}

export function createSVGElement(tag :string) {
    return document.createElementNS("http://www.w3.org/2000/svg", tag);
}

export function locateEventInElement(event: MouseEvent, el: Element) {
    let rect = el.getBoundingClientRect();
    // TODO: May need scaling correction, as in langevitour
    return asVector([
        event.x - rect.left,
        event.y - rect.top 
    ]);
}

/* Dykstra-ish. Hopefully we can cope with a bit of non-convexity, if we approach the solution slowly. 
   amount=1 similar to true projection
   amount=0 similar to just iterated projection
   More iterations for any amount>0 should also take as towards the true projection.
*/
export function dykstra(x :Vector, cons: Constraint[], {tol=0, nIters=10, amount=0.25}={}) {
    x = x.slice();
    
    //Removes a tendency to spin in "World", but adds a shimmer.
    cons = shuffled(cons); 
    
    //let y = cons.map((con) => zeros(con.i.length));
    let y = Array(cons.length);
    
    let tolSq = tol*tol;
    let iters=0, updateSize=0;
    while(true) {
        updateSize = 0;
        for(let j=0;j<cons.length;j++) {
            let haveY = y[j] !== undefined;
            let thisX = vecIndex(x, cons[j].i);
            if (haveY) thisX = vecSub(thisX, vecScale(y[j], amount));
            let proj = cons[j].project(thisX);
            if (!haveY && proj == thisX) continue; //Relies on project returning thisX if nothing to be done!
            
            if (!haveY) y[j] = zeros(cons[j].i.length);
            let newY = vecSub(proj, thisX);
            newY = vecAdd(newY, vecScale(y[j], 1-amount));
            
            if (haveY) {
                cons[j].i.forEach( (index,innerIndex) => { x[index] += newY[innerIndex] - y[j][innerIndex]; });
                let step = vecSub(newY,y[j]);
                updateSize += vecDot(step,step);
            } else {
                cons[j].i.forEach( (index,innerIndex) => { x[index] += newY[innerIndex]; });
                updateSize += vecDot(newY, newY);
            }
            
            y[j] = newY;
        }
        
        iters++;
        if (iters >= nIters || updateSize <= tolSq) break;
    }
    
    let bounce = zeros(x.length);
    for(let i=0;i<cons.length;i++) {
        if (y[i] === undefined) continue;
        for(let j=0;j<cons[i].i.length;j++) {
            bounce[ cons[i].i[j] ] += cons[i].e * y[i][j];
        }
    }
    
    return {x, bounce, iters, finalUpdateSize:updateSize};
}


export class World {
    x: Vector = zeros(0);
    v: Vector = zeros(0);
    bounceBuffer = zeros(0);
    objs: Object[] = [];
    cons: Constraint[] = [];
    forces: Force[] = [];
    svg: SVGSVGElement;
    div: HTMLElement;
    running: boolean = false;
    
    mouseDown: boolean = false;
    mousePos: Vector = zeros(2);
    selected: Object | null = null;
    selectedOffset: Vector = zeros(2);
    
    
    constructor(svg: SVGSVGElement, div: HTMLElement) {
        this.svg = svg;
        this.div = div;
        
        let doSelect = () => {
            this.selected = null;
            for(let obj of this.objs) {
                if (obj.contains(this, this.mousePos))
                    this.selected = obj;
            }
            if (this.selected !== null) {
                this.selectedOffset = vecSub(this.mousePos, [ this.x[this.selected.i[0]], this.x[this.selected.i[1]] ]);
            }
        }
        
        svg.addEventListener("mousedown", (e) => {
            if (e.buttons != 1) return;
            this.mouseDown = true;
            this.mousePos = locateEventInElement(e, this.svg);
            doSelect();
        });
        
        svg.addEventListener("mouseup", (_e) => { this.mouseDown = false; });
        svg.addEventListener("mouseleave", (_e) => { this.mouseDown = false; });
        
        svg.addEventListener("mousemove", (e) => {
            if (!this.mouseDown) return;
            this.mousePos = locateEventInElement(e, this.svg);
            if (this.selected === null) doSelect();
        });
    }
    
    mintX() {
        let i = this.x.length;
        // TODO: extremely inefficient
        let x = new Float64Array(i+1);
        let v = new Float64Array(i+1);
        let bounceBuffer = new Float64Array(i+1);
        for(let j=0;j<i;j++) {
            x[j] = this.x[j];
            v[j] = this.v[j];
            bounceBuffer[j] = this.bounceBuffer[j];
        }
        this.x = x;
        this.v = v;
        this.bounceBuffer = bounceBuffer;
        return i;
    };
    
    draw() {
        this.svg.replaceChildren();
        for(let item of this.cons) {
            item.draw(this);
        }
        for(let item of this.objs) {
            item.draw(this);
        }
    };
    
    fixup() {
        this.x = dykstra(this.x, this.cons, {nIters:2000}).x;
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
    
    stop() {
        this.running = false;
    }
    
    start() {
        if (this.running) return;
        this.running = true;
        this.draw();
        
        // Browser could be providing frames slower than simulation frame rate.
        let dt = 1/60, maxStepsPerFrame = 6;
        let next = performance.now()/1000;
        let world = this;
        
        let nSteps = 0, nDraws = 0, delays = 0, simTime = 0, drawTime = 0;
        function mainLoop() {
            if (!world.running) return;
            
            if (world.mouseDown) {
                if (world.selected !== null) {
                    let newPos = vecSub(world.mousePos, world.selectedOffset);
                    world.x[world.selected.i[0]] = newPos[0];
                    world.x[world.selected.i[1]] = newPos[1];
                    world.x = dykstra(world.x, world.cons).x;
                    world.v[world.selected.i[0]] = 0;
                    world.v[world.selected.i[1]] = 0;
                    world.draw();
                }
                
                next = performance.now()/1000;
                window.requestAnimationFrame(mainLoop);
                return;
            }
            
            let t1 = performance.now()/1000;
            let t2 = t1, t3 = t1;
            let nStepsThisFrame = 0;
            
            while(t1 >= next && nStepsThisFrame < maxStepsPerFrame) {
                world.step(dt);
                t3 = performance.now()/1000;
                nSteps += 1;
                nStepsThisFrame += 1;
                simTime += t3-t2;
                next += dt;
                t2 = t3;
            }
            
            if (nStepsThisFrame) {
                world.draw();
                nDraws += 1;
            }
            
            let t4 = performance.now()/1000;
            drawTime += t4-t3;
            
            if (next < t4) {
                delays += 1;
                next = t4;
            }
            
            world.div.innerText = `Simulation step time ${Math.round(simTime/nSteps/dt*100)}%, frame draw time ${Math.round(drawTime/nSteps/dt*100)}%, ${Math.round(nSteps/nDraws*10)/10} steps per frame, ${delays} delayed steps`;
            
            window.requestAnimationFrame(mainLoop);
            //window.setTimeout(() => window.requestAnimationFrame(mainLoop), 1000*(next-t3)/2); //TODO is this sensible?
            //window.setTimeout(mainLoop, 1000*(next-t3));
        }
        
        mainLoop();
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
    
    contains(_world: World, _point: Vector) { return false; }
};


export class Ball extends Object {
    radius: number;
    color: string;
    
    constructor(world: World, mass: number, radius: number, color="#8888ff") {
        super(world, 2, mass);
        this.radius = radius;
        this.color = color;
    }
    
    draw(world: World) {
        let el = createSVGElement("circle");
        el.setAttribute("cx", String(world.x[this.i[0]]));
        el.setAttribute("cy", String(world.x[this.i[1]]));
        el.setAttribute("r", String(this.radius));
        el.setAttribute("fill", this.color);
        //el.setAttribute("stroke", "#ffffff");
        //el.setAttribute("stroke-width", "1");
        world.svg.appendChild(el);
    }
    
    contains(world: World, point: Vector) { 
        let pos = asVector([ world.x[this.i[0]], world.x[this.i[1]] ]);
        let offset = vecSub(point, pos);
        return vecDot(offset,offset) <= this.radius*this.radius;
    }
};

export class Rect extends Object {
    width: number;
    height: number;
    radius: number;
    text: SVGElement | null;
    
    constructor(world: World, mass: number, width: number, height: number, radius: number, text:SVGElement|null=null) {
        super(world, 2, mass);
        this.width = width;
        this.height = height;
        this.radius = radius;
        this.text = text;
    }
    
    draw(world: World) {
        let el = createSVGElement("rect");
        el.setAttribute("x", String(world.x[this.i[0]] - this.width/2));
        el.setAttribute("y", String(world.x[this.i[1]] - this.height/2));
        el.setAttribute("width", String(this.width));
        el.setAttribute("height", String(this.height));
        el.setAttribute("rx", String(this.radius));
        el.setAttribute("fill", "#8888ff");
        el.setAttribute("stroke", "#ffffff");
        el.setAttribute("stroke-width", "1");
        world.svg.appendChild(el);
        
        // TODO: It is a bit weird to be just re-using this element.
        if (this.text !== null) {
            this.text.setAttribute("x", String(world.x[this.i[0]]));
            this.text.setAttribute("y", String(world.x[this.i[1]]));
            world.svg.appendChild(this.text);
        }
    }

    contains(world: World, point: Vector) { 
        let pos = asVector([ world.x[this.i[0]], world.x[this.i[1]] ]);
        let offset = vecSub(point, pos);
        let ax = Math.abs(offset[0]), ay = Math.abs(offset[1]);
        if (ax > this.width/2 || ay > this.height/2) return false;
        let cx = this.width/2 - this.radius, cy = this.height/2 - this.radius;
        if (ax <= cx || ay <= cy) return true;
        let length = Math.sqrt( (ax-cx)**2 + (ay-cy)**2 );
        return length <= this.radius;
    }
};


export class Constraint {
    i: number[] = [];
    e: number; // Coefficient of restitution
    
    constructor(world: World, e: number) {
        world.cons.push(this);
        this.e = e;
    };
    
    project(x :Vector) { return x; };
    
    draw(_world: World) { };
};


export class BallCollision extends Constraint {
    ball1: Ball;
    ball2: Ball;
    extraLength: number;
    equality: boolean;
    
    constructor(world: World, e: number, ball1: Ball, ball2: Ball, extraLength=0, equality=false) {
        super(world, e);
        this.ball1 = ball1;
        this.ball2 = ball2;
        this.extraLength = extraLength;
        this.equality = equality;
        this.i = [ ...ball1.i, ...ball2.i ];
    };
    
    project(x: Vector) {
        let offset = [ x[2]-x[0], x[3]-x[1] ];
        let length = Math.sqrt(offset[0]*offset[0]+offset[1]*offset[1]);
        let constraint = length - (this.extraLength + this.ball1.radius + this.ball2.radius);
        if (length <= 0.0) return x; // TODO: fixme
        if (!this.equality && constraint >= 0.0) return x;
        let w1 = constraint/length * (1/this.ball1.mass) / (1/this.ball1.mass + 1/this.ball2.mass);
        let w2 = constraint/length * (1/this.ball2.mass) / (1/this.ball1.mass + 1/this.ball2.mass);
        return asVector([
            x[0] + w1*offset[0],
            x[1] + w1*offset[1],
            x[2] - w2*offset[0],
            x[3] - w2*offset[1],
        ]);
    };
};

export class FixedDistance extends Constraint {
    obj: Object;
    point: Vector;
    length: number;
    equality: boolean;
    
    constructor(world: World, e: number, obj: Object, point: Vector, length: number, equality=false) {
        super(world, e);
        this.obj = obj;
        this.point = point;
        this.length = length;
        this.equality = equality;
        this.i = [ ...obj.i ];
    };
    
    project(x: Vector) {
        let offset = [ x[0]-this.point[0], x[1]-this.point[1] ];
        let length = Math.sqrt(offset[0]*offset[0]+offset[1]*offset[1]);
        let constraint = length - this.length;
        if (length <= 0.0) return x; // TODO: fixme
        if (!this.equality && constraint <= 0.0) return x;
        let w = constraint/length;
        return asVector([ x[0] - w*offset[0], x[1] - w*offset[1] ]);
    };
    
    draw(world: World) {
        let el = createSVGElement("line");
        el.setAttribute("x1", String(world.x[this.i[0]]));
        el.setAttribute("y1", String(world.x[this.i[1]]));
        el.setAttribute("x2", String(this.point[0]));
        el.setAttribute("y2", String(this.point[1]));
        el.setAttribute("stroke", "#000000");
        world.svg.appendChild(el);
    };
};


export class RectCollision extends Constraint {
    rect1: Rect;
    rect2: Rect;
    
    constructor(world: World, e: number, rect1: Rect, rect2: Rect) {
        super(world, e);
        this.rect1 = rect1;
        this.rect2 = rect2;
        this.i = [ ...rect1.i, ...rect2.i ];
    };
    
    project(x: Vector) {
        // Minkowski sum of the two rounded rectangles
        let halfWidth = (this.rect1.width + this.rect2.width)/2;
        let halfHeight = (this.rect1.height + this.rect2.height)/2;
        let radius = this.rect1.radius + this.rect2.radius;
        
        let ox = x[2]-x[0], oy = x[3]-x[1];
        let sx = ox<0?-1:1, sy = oy<0?-1:1;
        let ax = Math.abs(ox), ay = Math.abs(oy);
        
        if (ax >= halfWidth || ay >= halfHeight) return x;
        
        let fixX = halfWidth - ax;
        let fixY = halfHeight - ay;
        
        let fix=0, pushAX=0, pushAY=0;
        if (fixX < fixY) {
            fix = fixX;
            pushAX = fixX;
            pushAY = 0;
        } else {
            fix = fixY;
            pushAX = 0;
            pushAY = fixY;
        }
        
        // Rounded corner
        let cx = halfWidth - radius, cy = halfHeight - radius;
        if (ax > cx && ay > cy) {
            let length = Math.sqrt( (ax-cx)**2 + (ay-cy)**2 );
            let fixR = radius - length;
            if (fixR < 0) return x;
            if (fixR < fix && length > 0) {
                //fix = fixR;
                pushAX = (ax-cx) * (fixR/length);
                pushAY = (ay-cy) * (fixR/length);
            }
        }
        
        //This should be achieved by the earlier checks above:
        //if (fix < 0) return x;
        
        let pushX = pushAX * sx, pushY = pushAY * sy;
        let w1 = (1/this.rect1.mass) / (1/this.rect1.mass + 1/this.rect2.mass);
        let w2 = (1/this.rect2.mass) / (1/this.rect1.mass + 1/this.rect2.mass);
        return asVector([
            x[0] - w1*pushX,
            x[1] - w1*pushY,
            x[2] + w2*pushX,
            x[3] + w2*pushY,
        ]);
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
    
    project(x: Vector) {
        // TODO: should return x if no change
        x = x.slice();
        for(let i=0;i<this.i.length;i++) {
            if (x[i] < this.low[i]+this.ball.radius) x[i] = this.low[i] + this.ball.radius;
            if (x[i] > this.high[i]-this.ball.radius) x[i] = this.high[i] - this.ball.radius;
        }
        return x;
    };
};


export class RectBox extends Constraint {
    rect: Rect;
    low: number[];
    high: number[];
    
    constructor(world: World, e: number, rect: Rect, low: number[], high: number[]) {
        super(world, e);
        this.low = low;
        this.high = high;
        this.rect = rect;
        this.i = rect.i;
    };
    
    project(x: Vector) {
        // TODO: should return x if no change
        x = x.slice();
        if (x[0] < this.low[0]+this.rect.width/2) x[0] = this.low[0] + this.rect.width/2;
        if (x[0] > this.high[0]-this.rect.width/2) x[0] = this.high[0] - this.rect.width/2;
        if (x[1] < this.low[1]+this.rect.height/2) x[1] = this.low[1] + this.rect.height/2;
        if (x[1] > this.high[1]-this.rect.height/2) x[1] = this.high[1] - this.rect.height/2;
        return x;
    };
};


export class Force {
    i: number[] = [];
    
    constructor(world :World) {
        world.forces.push(this);
    };
    
    impulse(_dt: number, _x: Vector, _v: Vector) { return zeros(this.i.length); };
};

export class Gravity extends Force {
    g: number;
    
    constructor(world: World, obj: Object, g: number) {
        super(world);
        this.g = g;
        this.i = [ obj.i[1] ];
    };
    
    impulse(dt: number, _x: Vector, _v: Vector) {
        return asVector([ dt*this.g ]);
    };
};


// Introduce some Langevin Dynamics
export class HotDrag extends Force {
    drag: number;
    noise: number;
    
    constructor(world: World, obj: Object, drag: number, noise=0) {
        super(world);
        this.i = obj.i;
        this.drag = drag;
        this.noise = noise;
    }
    
    impulse(dt: number, _x: Vector, v: Vector) {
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
    
    impulse(dt: number, x: Vector, _v: Vector) {
        let offset = [ x[2]-x[0], x[3]-x[1] ];
        let length = Math.sqrt(offset[0]*offset[0]+offset[1]*offset[1]);
        let force = this.k*(this.length - length);
        let w1 = dt * force / length / this.ball1.mass;
        let w2 = dt * force / length / this.ball2.mass;
        return asVector([
            -w1*offset[0],
            -w1*offset[1],
            +w2*offset[0],
            +w2*offset[1],
        ]);
    };
};

export class FixedSpring extends Force {
    obj: Object;
    point: Vector;
    k: number;
    length: number;
    
    constructor(world: World, obj: Object, point: Vector, k: number, length: number=0) {
        super(world);
        this.obj = obj;
        this.point = point;
        this.k = k;
        this.length = length;
        this.i = [ ...obj.i ];
    };
    
    impulse(dt: number, x: Vector, _v: Vector) {
        let offset = vecSub(x, this.point);
        let length = Math.sqrt(offset[0]*offset[0]+offset[1]*offset[1]);
        let force = this.k*(this.length - length);
        if (length <= 0) return zeros(x.length);
        return vecScale(offset, dt * force / length / this.obj.mass);
    };
};