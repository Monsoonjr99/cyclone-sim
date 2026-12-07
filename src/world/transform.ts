// A transform is an algorithm contained in a simulation definition
// that accepts any fixed-length numerical vector as input and
// produces a fixed-length numerical vector as output.
// Transforms are akin to pure functions, except that they may fetch
// additional non-constant data internally such as from entity
// attributes or random noise. Transforms do not have any side
// effects on the simulation state.
// Transforms may include environmental factor queries, entity attribute
// step algorithms, entity spawn initializers, interaction between
// entities, version upgraders, and as part of other transforms. These
// are effectively the "meat" of any simulation.

function executeTransform(steps: object[] /* insert real transform object here */, input: number[]): number[]{
    let workingVec: number[] = [];

    for(let step of steps){
        // transform logic with switch-case to reduce need for function calls
        // ...
    }

    let resultVec = workingVec.slice(0, 1 /* exclude internal transient variables */);
    return resultVec;
}
