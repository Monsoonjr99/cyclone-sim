// A *transform* is an algorithm contained in a simulation definition
// that accepts some number of named numerical *input parameters* and
// produces a collection of named numerical *output results*.
// Transforms are akin to pure functions, except that they may fetch
// additional non-constant data internally such as from entity
// attributes or random noise. Transforms do not have any side
// effects on the simulation state.
// Transforms may include environmental factor queries, entity simulation
// step algorithms, entity spawn initializers, interaction between
// entities, version upgraders, and as part of other transforms. These
// are effectively the "meat" of any simulation.
//
// A transform is defined by the contents of a JSON file, including a
// list of input parameter names and two sets of *declarations* for
// output results and *transients*. A transient is a temporary value
// local to the transform necessary in the calculation of outputs.
// A declaration consists of the name of the output result or transient
// in question, and a *transform expression* defining its value. This
// expression may be a literal numerical value, a name reference to an
// input parameter or transient, or an *operation* object, which
// consists of an operation type and a set of inputs in accordance
// to that type.
// An operation input may be another transform expression, giving them a
// nested tree structure, or in certain cases a string name of some
// external resource (e.g. another transform, a *modifier* constant of
// the simulation definition, etc.).

type TransformIO = {[key: string]: number};

export class Transform{
    // immutable
    // readonly prop: type;...

    constructor(data: object /* transform definition data from JSON here */){
        // ...
    }

    execute(input: TransformIO): TransformIO{
        // ...
        return {};
    }
}

// To make development straightforward, parse the transform definition
// tree during execution for now.
// Positing that looping through a simple array of steps might be more
// performant than recursing through a tree on every use of a transform
// in every simulation step, transforms may later be *built* upon load,
// recursing once to flatten the tree. This may or may not provide any
// gain in a high-level language like JS; will need testing.
