// use sequential numerical entity IDs for now
// may replace with UUID generator
export type EntityID = number;
// let entityIdCounter: EntityID = 0;

// An entity represents a generic component of a simulation, or
// anything that exists in a world that updates with the
// simulation steps or influences anything that does.
// Entities may include storm systems, environmental factors,
// as well as cities.
// The nature of any given entity is determined by its type
// specification, generated from contents of a JSON file, which
// may include physical attributes, step algorithm, tracking rules,
// spawn initializer, and interaction with other entities.
// Some entities may be abstract, such as a singleton of its type
// spawned once at world creation and never removed.
export class EntitySpecification{
    constructor(data: {
        physicalAttributeCount: number,
        nonRecordablePhysicalAttributeCount: number,
        // ...
    }){
        // ...

        // immutable
        Object.freeze(this);
    }
}

// Represents the minimum information necessary for defining a
// spawned entity in the present world state.
export class PresentEntity{
    readonly id: EntityID;
    readonly type: number;

    constructor(id: EntityID, type: number){
        this.id = id;
        this.type = type;

        // immutable
        Object.freeze(this);
    }
}

// Represents the minimum information necessary for defining a
// spawned entity in the world's recorded history.
// Copies of this should be placed in all temporal chunks whose
// boundaries overlap the span between spawnTick and deathTick.
export class RecordedEntity{
    readonly id: EntityID;
    readonly spawnTick: number;
    readonly deathTick: number | false;

    constructor(id: EntityID, spawnTick: number, deathTick?: number){
        this.id = id;
        this.spawnTick = spawnTick;
        this.deathTick = deathTick || false;

        // immutable
        Object.freeze(this);
    }

    kill(deathTick: number){
        return new RecordedEntity(this.id, this.spawnTick, deathTick);
    }
}
