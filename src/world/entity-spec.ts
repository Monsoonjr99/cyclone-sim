// An entity represents a generic active component of a simulation,
// or anything that exists in a world that updates with the
// simulation steps at the present moment.
// Entities may include storm systems, cities, components of
// environmental factors, etc.
// The nature of any given entity is determined by its type
// specification, generated from contents of a JSON file, which
// may include attributes, step algorithm, tracking rules,
// and spawn initializer.
// Some entities may be abstract, such as a singleton of its type
// spawned once at world creation and never removed.
export class EntitySpecification{
    constructor(data: {
        attributeCount: number,
        nonRecordableAttributeCount: number,
        // ...
    }){
        // ...

        // immutable
        Object.freeze(this);
    }
}
