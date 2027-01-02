
# Experiments with Position Based Dynamics (PBD) and Dykstra's Projection Algorithm.

[&rarr; View experiments](https://logarithmic.net/pbd/)

This code is very far from being optimized or polished!

For information about Position Based Dynamics, see [Matthias Müller's site](https://matthias-research.github.io/pages/).

My implementation of PBD may differ from others, due both to confusion on my part and some novel features. Usually PBD gives some constraints a level of softness that makes them behave like springs. I am here concerned just with hard constraints. I am also adding two novel things to PBD:

* Rather than simply iterating over all constraints, I use a modified/abused version of Dykstra's Projection Algorithm. This tries to ensure at each simulation step the world is restored not just to a valid state but the *nearest* valid state.

* In order to allow bounces, velocity lost due to application of a constraint is stored and applied as an opposite impulse after the next frame. A hard collision can take two simulation steps to bring objects to rest with respect to a constraint. The small delay is needed so that momentum is not cancelled out after the first of these steps.


# Projection functions

A physical constraint can be represented by a projection function. Given a query vector, a projection function finds the closest vector within a valid set in terms of Euclidean distance.

Some constraints implemented into this repo:

* Ensuring two balls do not overlap.
* Ensuring two balls are exactly touching.
* Ensuring two rounded rectangles do not overlap. (This was a fun one!)
* Ensuring an object is within a box.
* Ensuring an object is within a certain distance of a fixed point.

To use this in physical systems where objects have masses, one way of looking at it is to scale positions by 1/sqrt(mass). In the code this is done implicitly, in the implementation of the projection for each particular type of constraint.


### Further notes

A projection algorithm is closely related to a distance function -- you just need to calculate the gradient of the squared distance. Thus, work on signed distance functions in computer graphics may be transferable.

For rectangle non-overlap, see also [cola.js](https://marvl.infotech.monash.edu/webcola/).


## Dykstra's Projection Algorithm

Dykstra's Projection Algorithm is used to combine a collection of projection functions into a single combined projection.

Dykstra's Projection Algorithm assumes constraints are convex. I am using it with non-convex constraints, so we lose the guaranteed correctness of the algorithm. This seems to work ok (mostly). I do slow down the iterative updates in the algorithm to stabilize it a bit.

A nice thing about Dykstra's algorithm is that it tracks the portion of the correction applied in the projection due to each constraint. Thus it is easy to provide each constraint with its own coefficient of restitution (bounciness).


## Langevin Dynamics and sampling

One thing I am experimenting with here is systems with Langevin Dynamics. These are systems with a constant input of noise into the velocities plus a drag force on velocities. They're interesting because they sample from a distribution, if force is set to be the gradient of a log probability function. 

Some possibilities are:

* Just with constraints, with a coefficient of restitution of 1, uniformly exploring valid parameter sets. (I think?)
* With a force derived from a probability distribution of interest, an animated sample from that distribution.
* With a force derived from a Bayesian posterior distribution, an animated sample of possible models for a dataset.

See my [langevitour](https://logarithmic.net/langevitour/) package for an example of this in action.

