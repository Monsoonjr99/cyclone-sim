// A *transform* is an algorithm contained in a simulation definition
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
// A transform in its *built* form is a sequence of steps to be executed
// that conforms to the rules of a *transform definition*.
// The definition in its JSON form consists of name strings for each
// *input parameter* and *output result*, and a set of *declarations*
// for each output result and any *transients* necessary in the
// calculation.
// A declaration expression may be a literal numerical value, a name
// reference to an input parameter or transient, or an *operation*
// object, which consists of an operation type and any number of inputs.
// An operation input may be another expression, giving declarations a
// nested tree structure, or in certain cases a string name of some
// external resource (e.g. another transform, a *modifier* constant of
// the simulation definition, etc.).
// Operations should mostly directly correspond to steps of a built
// transform.

function executeTransform(steps: object[] /* insert real transform object here */, input: number[]): number[]{
    let workingVec: number[] = [];

    for(let step of steps){
        // transform logic with switch-case to reduce need for function calls
        // ...
    }

    let resultVec = workingVec.slice(0, 1 /* exclude transients */);
    return resultVec;
}

function buildTransform(src: object /* [insert proper type here] a transform definition object after some initial linting/pre-processing step */) /* : built transform type here */{
}
