
import { World, Rect, RectCollision, HotDrag, FixedSpring, createSVGElement } from '../world.ts';

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
<svg id=plot width=1000 height=500 style="border: solid black 1px;"></svg>
<div id=div></div>

<p>
<textarea id=textarea rows=10 cols=100>
Once a jolly swagman camped by a billabong,
Under the shade of a coolibah-tree,
And he sang as he watched and waited till his billy boiled,
"Who'll come a-waltzing Matilda with me?
Waltzing Matilda, Waltzing Matilda,
Who'll come a-waltzing Matilda with me?"
And he sang as he watched and waited till his billy boiled,
"Who'll come a-waltzing Matilda with me?"

Down came a jumbuck to drink at the billabong:
Up jumped the swagman and grabbed him with glee.
And he sang as he shoved that jumbuck in his tucker-bag,
"You'll come a-waltzing Matilda with me.
Waltzing Matilda, Waltzing Matilda,
You'll come a-waltzing Matilda with me."
And he sang as he shoved that jumbuck in his tucker-bag,
"You'll come a-waltzing Matilda with me."

Up rode a squatter, mounted on his thoroughbred;
Down came the troopers, one, two, three:
"Who's that jolly jumbuck you've got in your tucker-bag?
You'll come a-waltzing Matilda with me!
Waltzing Matilda, Waltzing Matilda,
You'll come a-waltzing Matilda with me.
Who's that jolly jumbuck you've got in your tucker-bag?
You'll come a-waltzing Matilda with me!"

Up jumped the swagman and sprang into the billabong;
"You'll never catch me alive!" said he;
And his ghost may be heard as you pass by that billabong,
"You'll come a-waltzing Matilda with me!
Waltzing Matilda, Waltzing Matilda,
You'll come a-waltzing Matilda with me!"
And his ghost may be heard as you pass by that billabong,
"You'll come a-waltzing Matilda with me!"
</textarea>
</p>

<p>
    <button id=button>Make word cloud</button>
</p>
`;

let plot = document.querySelector<SVGSVGElement>('#plot')!;
let div = document.querySelector<HTMLElement>('#div')!;
let textarea = document.querySelector<HTMLTextAreaElement>('#textarea')!;
let button = document.querySelector<HTMLButtonElement>('#button')!;
let existingWorld: World | null = null;


function doit() {
    if (existingWorld !== null) existingWorld.stop();
    
    let world = new World(plot, div);
    existingWorld = world;
    
    let text = textarea.value.toLowerCase().split(/[^\w-']/);
    let counts: {[word:string]:number} = { }, total = 0;
    for(let word of text) {
        if (word.length <= 0) continue;
        counts[word] = (counts[word]??0) + 1;
        total += 1;
    }

    let e = 0.5;

    let rects = [ ];
    for(let word in counts) {
        let el = createSVGElement('text') as SVGTextElement;
        el.textContent = word;
        el.setAttribute("text-anchor", "middle");
        el.setAttribute("dominant-baseline", "middle");
        el.setAttribute("style", `font-size: ${Math.sqrt(counts[word]/total)*1000}%; pointer-events: none`);
        plot.appendChild(el);
        let bbox = el.getBBox();
        let w = bbox.width + bbox.height/2;
        let h = bbox.height*1.5;
        let r = Math.min(w,h) * 0.3333;

        //let w = Math.random() * 100 + 20;
        //let h = Math.random() * 100 + 20;
        //let r = Math.min(w,h)/2 *0.75;// * (0.5+0.5*Math.random());
        let area = w*h + Math.PI*r*r - 4*r*r;
        let rect = new Rect(world, area, w,h,r, el);
        world.x[rect.i[0]] = 500 + (Math.random()-0.5)*5000;
        world.x[rect.i[1]] = 250 + (Math.random()-0.5)*5000;
        rects.push(rect);
    }

    for(let rect of rects) {
        //new RectBox(world, e, rect, [0,0], [1000,500]);
        //new Gravity(world, rect, 10);
        new FixedSpring(world, rect, [500,250], 0.3 * rect.mass, 0);
        new HotDrag(world, rect, 0.5, 0);
    }

    //new RectCollision(world, e, rect1, rect2);
    for(let i=0;i<rects.length;i++) {
        for(let j=i+1;j<rects.length;j++) {
            new RectCollision(world, e, rects[i], rects[j]);
        }
    }

    for(let i=0;i<1;i++)
        world.fixup();

    world.start();
}

button.addEventListener("click", doit);

doit();